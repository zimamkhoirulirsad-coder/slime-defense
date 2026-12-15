import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Express, NextFunction, Request, Response } from 'express';
import type {
  AdminBootstrapPayload,
  ApiMetricsSummary,
  SlimeAdminEntry,
} from '../game/adminTypes.ts';
import {
  createDefaultQuests,
  getDateKey,
  syncReadyOrichalcum,
} from '../game/economy.ts';
import { SLIME_MAP } from '../game/slimeCatalog.ts';
import {
  createDefaultConfig,
  createDefaultSlimes,
  type DatabaseService,
} from './database.ts';
import { createRateLimiter } from './security.ts';
import type { createWalletAuthService } from './walletAuth.ts';

type WalletAuthService = ReturnType<typeof createWalletAuthService>;

interface AdminRequest extends Request {
  adminActor?: string;
}

export function registerAdminRoutes(
  app: Express,
  db: DatabaseService,
  walletAuth: WalletAuthService,
  getApiMetrics: () => ApiMetricsSummary,
) {
  let adminPassword = process.env.ADMIN_PASSWORD?.trim() || 'slime-admin-2026';
  const adminTokens = new Map<string, { actor: string; expiresAt: number }>();
  const baseSecret = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
  const adminSigningKey = crypto.createHash('sha256').update(`admin:${baseSecret}`).digest();

  function signAdminToken(actor: string): string {
    const id = crypto.randomBytes(16).toString('hex');
    const exp = Date.now() + 12 * 60 * 60 * 1000;
    const payload = Buffer.from(JSON.stringify({ id, actor, exp })).toString('base64url');
    const sig = crypto
      .createHmac('sha256', adminSigningKey)
      .update(payload)
      .digest('base64url');
    adminTokens.set(id, { actor, expiresAt: exp });
    return `${payload}.${sig}`;
  }

  function verifyAdminHeader(authHeader: unknown): string | null {
    if (typeof authHeader !== 'string') return null;
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) return null;
    const raw = match[1].trim();
    const dotIdx = raw.indexOf('.');
    if (dotIdx <= 0) return null;
    const payload = raw.slice(0, dotIdx);
    const sig = raw.slice(dotIdx + 1);
    const expectedSig = crypto
      .createHmac('sha256', adminSigningKey)
      .update(payload)
      .digest('base64url');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      // Fallback: check if it's a whitelisted wallet session token
      const walletSession = walletAuth.verifyBearerHeader(authHeader);
      if (walletSession && db.isAdminWallet(walletSession.address)) {
        return `wallet:${walletSession.address}`;
      }
      return null;
    }

    try {
      const parsed = JSON.parse(
        Buffer.from(payload, 'base64url').toString('utf8'),
      ) as { id: string; actor: string; exp: number };
      if (!parsed || typeof parsed.actor !== 'string' || typeof parsed.exp !== 'number') {
        return null;
      }
      if (parsed.exp <= Date.now()) {
        adminTokens.delete(parsed.id);
        return null;
      }
      return parsed.actor;
    } catch {
      return null;
    }
  }

  const requireAdmin = (req: AdminRequest, res: Response, next: NextFunction) => {
    const actor = verifyAdminHeader(req.headers.authorization);
    if (!actor) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    req.adminActor = actor;
    next();
  };

  const adminLoginLimiter = createRateLimiter({
    windowMs: 5 * 60 * 1000,
    max: 8,
    name: 'admin-login',
  });
  const adminApiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 120,
    name: 'admin-api',
  });
  app.use('/api/admin/', adminApiLimiter);

  // Admin Login / Session / Logout
  app.post('/api/admin/login', adminLoginLimiter, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    const walletToken = typeof body.walletToken === 'string' ? body.walletToken : '';

    if (walletToken) {
      const session = walletAuth.verifyBearerHeader(`Bearer ${walletToken}`);
      if (session && db.isAdminWallet(session.address)) {
        const token = signAdminToken(`wallet:${session.address}`);
        db.appendAuditLog({
          featureId: 77,
          action: 'admin.login_wallet',
          actor: session.address,
        });
        res.json({ token, actor: session.address });
        return;
      }
    }

    const pBuf = Buffer.from(password, 'utf8');
    const eBuf = Buffer.from(adminPassword, 'utf8');
    if (pBuf.length !== eBuf.length || !crypto.timingSafeEqual(pBuf, eBuf)) {
      res.status(401).json({ error: 'Invalid admin password.' });
      return;
    }

    const token = signAdminToken('admin:console');
    db.appendAuditLog({
      featureId: 94,
      action: 'admin.login_password',
      actor: 'admin:console',
    });
    res.json({ token, actor: 'admin:console' });
  });

  app.get('/api/admin/session', requireAdmin, (req: AdminRequest, res) => {
    res.json({ authenticated: true, actor: req.adminActor });
  });

  app.post('/api/admin/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === 'string') {
      const m = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
      if (m) {
        const dotIdx = m[1].indexOf('.');
        if (dotIdx > 0) {
          try {
            const parsed = JSON.parse(
              Buffer.from(m[1].slice(0, dotIdx), 'base64url').toString('utf8'),
            ) as { id?: string };
            if (parsed.id) adminTokens.delete(parsed.id);
          } catch {
            // ignore
          }
        }
      }
    }
    res.json({ ok: true });
  });

  // Full Admin Bootstrap
  app.get('/api/admin/bootstrap', requireAdmin, async (_req, res) => {
    await db.hydrateAllPlayersFromSupabase();
    const st = db.getState();
    const supabaseStatus = await db.testSupabaseConnection();
    const tableHealth = await db.getTableHealth();
    const payload: AdminBootstrapPayload = {
      supabaseStatus,
      players: Object.values(st.players),
      slimes: st.slimes,
      withdrawals: st.withdrawals,
      battleRuns: st.battleRuns,
      arenaMatches: st.arenaMatches,
      rouletteSpins: st.rouletteSpins,
      rouletteSlices: st.rouletteSlices,
      economyTransactions: st.economyTransactions,
      announcements: st.announcements,
      questTemplates: st.questTemplates,
      promoCodes: st.promoCodes,
      promoRedemptions: st.promoRedemptions,
      referralRedemptions: st.referralRedemptions ?? [],
      mailTemplates: st.mailTemplates,
      securityAlerts: st.securityAlerts,
      walletBlacklist: st.walletBlacklist,
      adminUsers: st.adminUsers,
      auditLogs: st.auditLogs,
      clientLogs: st.clientLogs,
      activeSessions: walletAuth.listActiveSessions(),
      config: st.config,
      tableHealth,
      apiMetrics: getApiMetrics(),
    };
    res.json(payload);
  });

  // Return full SQL schema file
  app.get('/api/admin/database/schema', requireAdmin, (_req, res) => {
    const schemaPath = path.resolve(
      process.cwd(),
      'supabase/migrations/001_initial_schema.sql',
    );
    const sql = fs.existsSync(schemaPath)
      ? fs.readFileSync(schemaPath, 'utf8')
      : '-- Schema file not found';
    res.json({ sql, filename: '001_initial_schema.sql' });
  });

  // Unified, typed Admin Action Dispatcher covering all 100 features
  app.post('/api/admin/action', requireAdmin, async (req: AdminRequest, res) => {
    const actor = req.adminActor || 'admin';
    const body = (req.body ?? {}) as {
      action?: string;
      featureId?: number;
      payload?: Record<string, unknown>;
    };
    const action = body.action || '';
    const featureId = typeof body.featureId === 'number' ? body.featureId : null;
    const p = body.payload ?? {};
    const st = db.getState();

    const findPlayer = (wallet: unknown) => {
      if (typeof wallet !== 'string' || !wallet.trim()) return null;
      return st.players[wallet.trim().toLowerCase()] ?? null;
    };

    const findAndHydratePlayer = async (wallet: unknown) => {
      if (typeof wallet !== 'string' || !wallet.trim()) return null;
      const clean = wallet.trim();
      await db.ensurePlayerLoaded(clean, true);
      return st.players[clean.toLowerCase()] ?? null;
    };

    try {
      switch (action) {
        // === PLAYERS (Features 13-20) ===
        case 'player.update_identity': {
          const rec = await findAndHydratePlayer(p.walletAddress);
          if (!rec) return res.status(404).json({ error: 'Player not found' });
          if (typeof p.nickname === 'string' && p.nickname.trim()) {
            rec.profile.nickname = p.nickname.trim().slice(0, 28);
          }
          if (typeof p.avatarSlimeId === 'string' && SLIME_MAP[p.avatarSlimeId]) {
            rec.profile.avatarSlimeId = p.avatarSlimeId;
          }
          if (typeof p.adminNotes === 'string') {
            rec.adminNotes = p.adminNotes.slice(0, 500);
          }
          rec.updatedAt = new Date().toISOString();
          db.saveToDisk();
          await db.syncPlayerToSupabase(rec);
          db.appendAuditLog({ featureId: 13, action, actor, target: rec.walletAddress });
          return res.json({ ok: true, player: rec });
        }

        case 'player.adjust_currency': {
          const rec = await findAndHydratePlayer(p.walletAddress);
          if (!rec) return res.status(404).json({ error: 'Player not found' });
          const currency = p.currency as 'gems' | 'orichalcum' | 'usd' | 'tickets' | 'leaguePoints';
          const clearToZero = Boolean(p.clear);
          const rawDelta = Number(p.delta);
          const reason = String(p.reason || (clearToZero ? 'Admin cleared balance' : 'Admin adjustment')).slice(0, 160);
          if (!clearToZero && (!Number.isFinite(rawDelta) || rawDelta === 0)) {
            return res.status(400).json({ error: 'Delta must be non-zero number.' });
          }

          let delta = rawDelta;
          if (clearToZero) {
            const currentVal =
              currency === 'gems'
                ? rec.profile.gems
                : currency === 'orichalcum'
                  ? rec.profile.orichalcumReady
                  : currency === 'usd'
                    ? rec.profile.usdBalance
                    : currency === 'tickets'
                      ? rec.profile.tickets
                      : rec.profile.leaguePoints;
            delta = -Math.max(0, currentVal);
          }

          // Positive Gems, Crystal, or Tickets grants are delivered to the user's Mail for manual claim
          if (
            !clearToZero &&
            delta > 0 &&
            (currency === 'gems' || currency === 'orichalcum' || currency === 'tickets')
          ) {
            const rewardAmount = Math.max(1, Math.round(delta));
            const currencyLabel =
              currency === 'orichalcum' ? 'Crystal' : currency === 'gems' ? 'Gems' : 'Tickets';
            rec.profile.mail.unshift({
              id: db.makeId('mail'),
              title: `Admin Gift: +${rewardAmount.toLocaleString()} ${currencyLabel}`,
              sender: 'Game Master',
              body:
                reason ||
                `You received +${rewardAmount.toLocaleString()} ${currencyLabel} from Admin.`,
              date: getDateKey(),
              rewardType: currency,
              rewardAmount,
              claimed: false,
            });
            rec.updatedAt = new Date().toISOString();
            db.saveToDisk();
            await db.syncPlayerToSupabase(rec);
            db.appendAuditLog({
              featureId: featureId ?? 14,
              action,
              actor,
              target: rec.walletAddress,
              details: { currency, rewardAmount, deliveredToMail: true, reason },
            });
            return res.json({ ok: true, deliveredToMail: true, player: rec });
          }

          let balanceAfter = 0;
          if (currency === 'gems') {
            rec.profile.gems = Math.max(0, Math.round(rec.profile.gems + delta));
            balanceAfter = rec.profile.gems;
          } else if (currency === 'orichalcum') {
            const nextOri = Math.max(0, Math.round(rec.profile.orichalcumReady + delta));
            rec.profile = syncReadyOrichalcum(rec.profile, nextOri);
            balanceAfter = nextOri;
          } else if (currency === 'usd') {
            rec.profile.usdBalance = Math.max(
              0,
              Number((rec.profile.usdBalance + delta).toFixed(2)),
            );
            balanceAfter = rec.profile.usdBalance;
          } else if (currency === 'tickets') {
            rec.profile.tickets = Math.max(0, Math.round(rec.profile.tickets + delta));
            balanceAfter = rec.profile.tickets;
          } else if (currency === 'leaguePoints') {
            rec.profile.leaguePoints = Math.max(0, Math.round(rec.profile.leaguePoints + delta));
            balanceAfter = rec.profile.leaguePoints;
          } else {
            return res.status(400).json({ error: 'Invalid currency' });
          }

          rec.updatedAt = new Date().toISOString();
          if (currency !== 'leaguePoints') {
            db.recordEconomyTx({
              walletAddress: rec.walletAddress,
              currency,
              delta,
              balanceAfter,
              txType: 'admin_adjust',
              note: reason,
              actor,
            });
          }
          db.saveToDisk();
          await db.syncPlayerToSupabase(rec);
          db.appendAuditLog({
            featureId: featureId ?? 14,
            action,
            actor,
            target: rec.walletAddress,
            details: { currency, delta, balanceAfter, reason },
          });
          return res.json({ ok: true, player: rec });
        }

        case 'player.reset_daily': {
          const rec = await findAndHydratePlayer(p.walletAddress);
          if (!rec) return res.status(404).json({ error: 'Player not found' });
          rec.profile.tickets = rec.profile.maxTickets;
          rec.profile.arenaBattlesToday = 0;
          rec.profile.freeRouletteAvailable = true;
          rec.profile.lastDailyResetDate = getDateKey();
          rec.updatedAt = new Date().toISOString();
          db.saveToDisk();
          await db.syncPlayerToSupabase(rec);
          db.appendAuditLog({ featureId: 17, action, actor, target: rec.walletAddress });
          return res.json({ ok: true, player: rec });
        }

        case 'player.update_perks': {
          const rec = await findAndHydratePlayer(p.walletAddress);
          if (!rec) return res.status(404).json({ error: 'Player not found' });
          if (typeof p.hasEarnerPass === 'boolean') {
            rec.profile.hasEarnerPass = p.hasEarnerPass;
          }
          if (typeof p.operatorAtkLevel === 'number') {
            rec.profile.operatorAtkLevel = Math.max(0, Math.min(5, Math.floor(p.operatorAtkLevel)));
          }
          if (typeof p.operatorGoldLevel === 'number') {
            rec.profile.operatorGoldLevel = Math.max(0, Math.min(5, Math.floor(p.operatorGoldLevel)));
          }
          rec.updatedAt = new Date().toISOString();
          db.saveToDisk();
          await db.syncPlayerToSupabase(rec);
          db.appendAuditLog({
            featureId: 18,
            action,
            actor,
            target: rec.walletAddress,
            details: {
              hasEarnerPass: rec.profile.hasEarnerPass,
              operatorAtkLevel: rec.profile.operatorAtkLevel,
              operatorGoldLevel: rec.profile.operatorGoldLevel,
            },
          });
          return res.json({ ok: true, player: rec });
        }

        case 'player.toggle_ban': {
          const rec = await findAndHydratePlayer(p.walletAddress);
          if (!rec) return res.status(404).json({ error: 'Player not found' });
          const nextBan = Boolean(p.isBanned);
          rec.isBanned = nextBan;
          rec.banReason = nextBan ? String(p.reason || 'Suspended by administrator') : null;
          rec.bannedAt = nextBan ? new Date().toISOString() : null;
          rec.updatedAt = new Date().toISOString();
          db.saveToDisk();
          await db.syncPlayerToSupabase(rec);
          db.appendAuditLog({
            featureId: 19,
            action,
            actor,
            target: rec.walletAddress,
            details: { isBanned: nextBan, reason: rec.banReason },
          });
          return res.json({ ok: true, player: rec });
        }

        case 'player.toggle_leaderboard_hide': {
          const rec = await findAndHydratePlayer(p.walletAddress);
          if (!rec) return res.status(404).json({ error: 'Player not found' });
          const nextHide = Boolean(p.hideFromLeaderboard);
          rec.hideFromLeaderboard = nextHide;
          rec.updatedAt = new Date().toISOString();
          db.saveToDisk();
          await db.syncHiddenLeaderboardToSupabase();
          db.appendAuditLog({
            featureId: 19,
            action,
            actor,
            target: rec.walletAddress,
            details: { hideFromLeaderboard: nextHide },
          });
          return res.json({ ok: true, player: rec });
        }

        case 'liveops.set_leaderboard_cooldown': {
          const nowMs = Date.now();
          const currentUnlock = st.config.liveops.leaderboardUnlockAtMs ?? 0;
          let nextUnlock = currentUnlock;
          if (p.unlockNow === true) {
            nextUnlock = 0;
          } else if (typeof p.setDays === 'number' && Number.isFinite(p.setDays)) {
            nextUnlock = Math.max(0, nowMs + Math.round(p.setDays * 24 * 3600 * 1000));
          } else if (typeof p.deltaHours === 'number' && Number.isFinite(p.deltaHours)) {
            const base = currentUnlock > nowMs ? currentUnlock : nowMs;
            nextUnlock = Math.max(0, base + Math.round(p.deltaHours * 3600 * 1000));
          } else if (typeof p.unlockAtMs === 'number' && Number.isFinite(p.unlockAtMs)) {
            nextUnlock = Math.max(0, Math.round(p.unlockAtMs));
          }
          st.config.liveops.leaderboardUnlockAtMs = nextUnlock;
          db.saveToDisk();
          await db.syncConfigToSupabase();
          db.appendAuditLog({
            featureId: 50,
            action,
            actor,
            target: 'leaderboard_cooldown',
            details: { leaderboardUnlockAtMs: nextUnlock },
          });
          return res.json({ ok: true, leaderboardUnlockAtMs: nextUnlock });
        }

        case 'player.grant_slime':
        case 'player.revoke_slime': {
          const rec = findPlayer(p.walletAddress);
          const slimeId = String(p.slimeId || '');
          if (!rec) return res.status(404).json({ error: 'Player not found' });
          if (!st.slimes.some((s) => s.id === slimeId)) {
            return res.status(404).json({ error: 'Slime not found' });
          }
          if (action === 'player.grant_slime') {
            rec.profile.ownedSlimes[slimeId] = { slimeId };
            if (
              rec.profile.equippedDeckIds.length < 3 &&
              !rec.profile.equippedDeckIds.includes(slimeId)
            ) {
              rec.profile.equippedDeckIds.push(slimeId);
            }
          } else {
            if (Object.keys(rec.profile.ownedSlimes).length <= 1) {
              return res.status(400).json({ error: 'Player must own at least 1 slime.' });
            }
            delete rec.profile.ownedSlimes[slimeId];
            rec.profile.equippedDeckIds = rec.profile.equippedDeckIds.filter((id) => id !== slimeId);
            if (rec.profile.equippedDeckIds.length === 0) {
              rec.profile.equippedDeckIds = [Object.keys(rec.profile.ownedSlimes)[0]];
            }
          }
          rec.updatedAt = new Date().toISOString();
          db.saveToDisk();
          db.syncPlayerToSupabase(rec);
          db.appendAuditLog({
            featureId: action === 'player.grant_slime' ? 26 : 27,
            action,
            actor,
            target: rec.walletAddress,
            details: { slimeId },
          });
          return res.json({ ok: true, player: rec });
        }

        // === SLIMES (Features 22-30) ===
        case 'slime.update': {
          const id = String(p.id || '');
          const idx = st.slimes.findIndex((s) => s.id === id);
          if (idx === -1) return res.status(404).json({ error: 'Slime not found' });
          const cur = st.slimes[idx];
          const num = (k: keyof SlimeAdminEntry, fallback: number) =>
            typeof p[k] === 'number' && Number.isFinite(p[k]) ? (p[k] as number) : fallback;
          st.slimes[idx] = {
            ...cur,
            baseAtk: Math.max(1, num('baseAtk', cur.baseAtk)),
            baseSpd: Math.max(0.2, num('baseSpd', cur.baseSpd)),
            elementBonusPct: Math.max(0, num('elementBonusPct', cur.elementBonusPct)),
            rangeTiles: Math.max(1, num('rangeTiles', cur.rangeTiles)),
            critChance: Math.max(0, Math.min(100, num('critChance', cur.critChance))),
            critDamage: Math.max(100, num('critDamage', cur.critDamage)),
            projectileSpeed: Math.max(2, num('projectileSpeed', cur.projectileSpeed)),
            effectBaseChancePct: Math.max(
              0,
              Math.min(100, num('effectBaseChancePct', cur.effectBaseChancePct)),
            ),
            effectBaseDurationSec: Math.max(
              0,
              num('effectBaseDurationSec', cur.effectBaseDurationSec),
            ),
            effectBaseTargets: Math.max(
              1,
              Math.round(num('effectBaseTargets', cur.effectBaseTargets)),
            ),
            gemPrice: Math.max(1, Math.round(num('gemPrice', cur.gemPrice))),
            isActive: typeof p.isActive === 'boolean' ? p.isActive : cur.isActive,
          };
          db.saveToDisk();
          db.appendAuditLog({ featureId: featureId ?? 22, action, actor, target: id });
          return res.json({ ok: true, slimes: st.slimes });
        }

        case 'slime.bulk_scale': {
          const element = typeof p.element === 'string' ? p.element : 'ALL';
          const atkPct = Number(p.atkPct) || 0;
          const spdPct = Number(p.spdPct) || 0;
          st.slimes = st.slimes.map((s) => {
            if (element !== 'ALL' && s.element !== element) return s;
            return {
              ...s,
              baseAtk: Math.max(1, Number((s.baseAtk * (1 + atkPct / 100)).toFixed(2))),
              baseSpd: Math.max(0.2, Number((s.baseSpd * (1 + spdPct / 100)).toFixed(2))),
            };
          });
          db.saveToDisk();
          db.appendAuditLog({
            featureId: 28,
            action,
            actor,
            details: { element, atkPct, spdPct },
          });
          return res.json({ ok: true, slimes: st.slimes });
        }

        case 'slime.reset_defaults': {
          st.slimes = createDefaultSlimes();
          db.saveToDisk();
          db.appendAuditLog({ featureId: 30, action, actor });
          return res.json({ ok: true, slimes: st.slimes });
        }

        // === WITHDRAWALS & ECONOMY (Features 32-38) ===
        case 'withdrawal.update_status': {
          const id = String(p.id || '');
          const wd = st.withdrawals.find((w) => w.id === id);
          if (!wd) return res.status(404).json({ error: 'Withdrawal request not found' });
          const status = p.status as typeof wd.status;
          const prevStatus = wd.status;
          wd.status = status;
          wd.txHash = typeof p.txHash === 'string' && p.txHash.trim() ? p.txHash.trim() : wd.txHash;
          wd.reviewNote =
            typeof p.reviewNote === 'string' ? p.reviewNote.trim() : wd.reviewNote;
          wd.reviewedBy = actor;
          wd.reviewedAt = new Date().toISOString();

          if (status === 'Rejected' && prevStatus !== 'Rejected') {
            const player = findPlayer(wd.walletAddress);
            if (player) {
              const refundOri = wd.oriAmount || Math.round(wd.grossUsd * st.config.economy.oriPerUsd);
              player.profile = syncReadyOrichalcum(
                player.profile,
                player.profile.orichalcumReady + refundOri,
              );
              player.profile.usdBalance = Math.max(
                0,
                Number((player.profile.usdBalance - wd.netUsd).toFixed(2)),
              );
              db.recordEconomyTx({
                walletAddress: player.walletAddress,
                currency: 'orichalcum',
                delta: refundOri,
                balanceAfter: player.profile.orichalcumReady,
                txType: 'withdrawal_refund',
                referenceId: wd.id,
                note: wd.reviewNote || 'Withdrawal rejected & refunded',
                actor,
              });
              await db.syncPlayerToSupabase(player);
            }
          }

          db.saveToDisk();
          await db.syncWithdrawalToSupabase(wd);
          db.appendAuditLog({
            featureId: featureId ?? 32,
            action,
            actor,
            target: wd.id,
            details: { status, txHash: wd.txHash },
          });
          return res.json({ ok: true, withdrawals: st.withdrawals });
        }

        case 'withdrawal.batch_approve': {
          const nowIso = new Date().toISOString();
          let count = 0;
          const syncedWds: Promise<void>[] = [];
          for (const wd of st.withdrawals) {
            if (wd.status === 'Queued' || wd.status === 'Processing') {
              wd.status = 'Paid';
              wd.txHash = wd.txHash || `0xbatch_${Date.now().toString(16)}`;
              wd.reviewedBy = actor;
              wd.reviewNote = 'Batch approved by admin';
              wd.reviewedAt = nowIso;
              count += 1;
              syncedWds.push(db.syncWithdrawalToSupabase(wd));
            }
          }
          await Promise.all(syncedWds);
          db.saveToDisk();
          db.appendAuditLog({ featureId: 35, action, actor, details: { count } });
          return res.json({ ok: true, count, withdrawals: st.withdrawals });
        }

        // === BATTLES (Feature 43) ===
        case 'battle.toggle_flag': {
          const id = String(p.id || '');
          const run = st.battleRuns.find((r) => r.id === id);
          if (!run) return res.status(404).json({ error: 'Battle run not found' });
          run.flagged = Boolean(p.flagged);
          run.flagReason = run.flagged
            ? String(p.reason || 'Manually flagged by admin')
            : null;
          if (run.flagged && p.clawback) {
            const rec = findPlayer(run.walletAddress);
            const totalOri = run.orichalcumEarned + run.bonusOrichalcum;
            if (rec && totalOri > 0) {
              const nextOri = Math.max(0, rec.profile.orichalcumReady - totalOri);
              rec.profile = syncReadyOrichalcum(rec.profile, nextOri);
              db.recordEconomyTx({
                walletAddress: rec.walletAddress,
                currency: 'orichalcum',
                delta: -totalOri,
                balanceAfter: nextOri,
                txType: 'anti_cheat_clawback',
                referenceId: run.id,
                note: run.flagReason || 'Clawback',
                actor,
              });
              db.syncPlayerToSupabase(rec);
            }
          }
          db.saveToDisk();
          db.appendAuditLog({ featureId: 43, action, actor, target: run.id });
          return res.json({ ok: true, battleRuns: st.battleRuns });
        }

        // === QUESTS, ROULETTE & PROMO CODES (Features 51-60) ===
        case 'quest.upsert': {
          const id = String(p.id || db.makeId('q'));
          const idx = st.questTemplates.findIndex((q) => q.id === id);
          const next = {
            id,
            title: String(p.title || 'New Quest').trim(),
            description: String(p.description || 'Complete mission objective').trim(),
            type: (p.type as typeof st.questTemplates[number]['type']) || 'kills',
            target: Math.max(1, Math.floor(Number(p.target) || 10)),
            rewardType:
              (p.rewardType as typeof st.questTemplates[number]['rewardType']) || 'gems',
            rewardAmount: Math.max(1, Math.floor(Number(p.rewardAmount) || 50)),
            isActive: p.isActive !== false,
            updatedAt: new Date().toISOString(),
          };
          if (idx >= 0) st.questTemplates[idx] = next;
          else st.questTemplates.push(next);
          db.saveToDisk();
          db.appendAuditLog({ featureId: featureId ?? 51, action, actor, target: id });
          return res.json({ ok: true, questTemplates: st.questTemplates });
        }

        case 'quest.push_to_all': {
          const active = st.questTemplates.filter((q) => q.isActive);
          for (const rec of Object.values(st.players)) {
            rec.profile.quests =
              active.length > 0
                ? active.map((q) => ({
                    id: q.id,
                    title: q.title,
                    description: q.description,
                    type: q.type,
                    target: q.target,
                    progress: 0,
                    rewardType: q.rewardType,
                    rewardAmount: q.rewardAmount,
                    claimed: false,
                  }))
                : createDefaultQuests();
            db.syncPlayerToSupabase(rec);
          }
          db.saveToDisk();
          db.appendAuditLog({ featureId: 53, action, actor });
          return res.json({ ok: true, players: Object.values(st.players) });
        }

        case 'roulette.update_slices': {
          if (Array.isArray(p.slices)) {
            st.rouletteSlices = p.slices as typeof st.rouletteSlices;
            db.saveToDisk();
            db.appendAuditLog({ featureId: 54, action, actor });
          }
          return res.json({ ok: true, rouletteSlices: st.rouletteSlices });
        }

        case 'roulette.grant_free_spin': {
          const wallet = typeof p.walletAddress === 'string' ? p.walletAddress : 'ALL';
          let count = 0;
          for (const rec of Object.values(st.players)) {
            if (wallet === 'ALL' || rec.walletAddress.toLowerCase() === wallet.toLowerCase()) {
              rec.profile.freeRouletteAvailable = true;
              count += 1;
              db.syncPlayerToSupabase(rec);
            }
          }
          db.saveToDisk();
          db.appendAuditLog({ featureId: 60, action, actor, target: wallet, details: { count } });
          return res.json({ ok: true, count });
        }

        case 'promo.create': {
          const code = String(p.code || '')
            .trim()
            .toUpperCase();
          if (!code) return res.status(400).json({ error: 'Promo code is required.' });
          const next = {
            code,
            rewardType: (p.rewardType as 'gems' | 'orichalcum' | 'tickets') || 'gems',
            rewardAmount: Math.max(1, Math.floor(Number(p.rewardAmount) || 100)),
            maxUses: Math.max(1, Math.floor(Number(p.maxUses) || 100)),
            usesCount: 0,
            expiresAt: typeof p.expiresAt === 'string' && p.expiresAt ? p.expiresAt : null,
            isActive: true,
            createdBy: actor,
            createdAt: new Date().toISOString(),
          };
          st.promoCodes = [next, ...st.promoCodes.filter((c) => c.code !== code)];
          db.saveToDisk();
          db.appendAuditLog({ featureId: 56, action, actor, target: code });
          return res.json({ ok: true, promoCodes: st.promoCodes });
        }

        case 'promo.toggle': {
          const code = String(p.code || '').toUpperCase();
          const item = st.promoCodes.find((c) => c.code === code);
          if (!item) return res.status(404).json({ error: 'Promo code not found' });
          item.isActive = !item.isActive;
          db.saveToDisk();
          db.appendAuditLog({ featureId: 57, action, actor, target: code });
          return res.json({ ok: true, promoCodes: st.promoCodes });
        }

        case 'promo.delete': {
          const code = String(p.code || '').toUpperCase();
          st.promoCodes = st.promoCodes.filter((c) => c.code !== code);
          db.saveToDisk();
          db.appendAuditLog({ featureId: 57, action, actor, target: code });
          return res.json({ ok: true, promoCodes: st.promoCodes });
        }

        case 'system.global_daily_reset': {
          const today = getDateKey();
          for (const rec of Object.values(st.players)) {
            rec.profile.arenaBattlesToday = 0;
            rec.profile.freeRouletteAvailable = true;
            rec.profile.lastDailyResetDate = today;
            rec.profile.quests = createDefaultQuests();
            db.syncPlayerToSupabase(rec);
          }
          db.saveToDisk();
          db.appendAuditLog({ featureId: 59, action, actor });
          return res.json({ ok: true });
        }

        // === ANNOUNCEMENTS & MAIL (Features 61-70) ===
        case 'announcement.upsert': {
          const id = String(p.id || db.makeId('ann'));
          const idx = st.announcements.findIndex((a) => a.id === id);
          const next = {
            id,
            title: String(p.title || 'Announcement').trim(),
            tag: String(p.tag || 'Event').trim(),
            date: String(p.date || new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })),
            body: String(p.body || '').trim(),
            pinned: Boolean(p.pinned),
            isActive: p.isActive !== false,
            createdAt: idx >= 0 ? st.announcements[idx].createdAt : new Date().toISOString(),
          };
          if (idx >= 0) st.announcements[idx] = next;
          else st.announcements.unshift(next);
          db.saveToDisk();
          db.appendAuditLog({ featureId: featureId ?? 61, action, actor, target: id });
          return res.json({ ok: true, announcements: st.announcements });
        }

        case 'announcement.delete': {
          const id = String(p.id || '');
          st.announcements = st.announcements.filter((a) => a.id !== id);
          db.saveToDisk();
          db.appendAuditLog({ featureId: 62, action, actor, target: id });
          return res.json({ ok: true, announcements: st.announcements });
        }

        case 'mail.send': {
          const target = String(p.targetWallet || 'ALL');
          const title = String(p.title || 'Castle Notice').trim();
          const sender = String(p.sender || 'Game Master').trim();
          const bodyText = String(p.body || '').trim();
          const rewardType =
            p.rewardType === 'gems' || p.rewardType === 'orichalcum' || p.rewardType === 'tickets'
              ? p.rewardType
              : undefined;
          const rewardAmount = rewardType
            ? Math.max(1, Math.floor(Number(p.rewardAmount) || 0))
            : undefined;

          await db.hydrateAllPlayersFromSupabase();
          let sent = 0;
          const syncPromises: Promise<void>[] = [];
          for (const rec of Object.values(st.players)) {
            if (target === 'ALL' || rec.walletAddress.toLowerCase() === target.toLowerCase()) {
              rec.profile.mail.unshift({
                id: db.makeId('mail'),
                title,
                sender,
                body: bodyText,
                date: getDateKey(),
                rewardType,
                rewardAmount,
                claimed: false,
              });
              sent += 1;
              syncPromises.push(db.syncPlayerToSupabase(rec));
            }
          }
          await Promise.all(syncPromises);
          if (target !== 'ALL' && sent === 0) {
            return res.status(404).json({ error: `Target player (${target}) not found.` });
          }
          db.saveToDisk();
          db.appendAuditLog({
            featureId: target === 'ALL' ? 64 : 63,
            action,
            actor,
            target,
            details: { title, sent, rewardType, rewardAmount },
          });
          return res.json({ ok: true, sent, players: Object.values(st.players) });
        }

        case 'mail.save_template': {
          const tpl = {
            id: db.makeId('tpl'),
            name: String(p.name || 'Custom Template').trim(),
            title: String(p.title || 'Notice').trim(),
            sender: String(p.sender || 'Castle Council').trim(),
            body: String(p.body || '').trim(),
            rewardType:
              p.rewardType === 'gems' || p.rewardType === 'orichalcum' || p.rewardType === 'tickets'
                ? (p.rewardType as 'gems' | 'orichalcum' | 'tickets')
                : null,
            rewardAmount: Math.max(0, Math.floor(Number(p.rewardAmount) || 0)),
            createdAt: new Date().toISOString(),
          };
          st.mailTemplates.unshift(tpl);
          db.saveToDisk();
          db.appendAuditLog({ featureId: 69, action, actor, target: tpl.id });
          return res.json({ ok: true, mailTemplates: st.mailTemplates });
        }

        case 'mail.purge_claimed': {
          let purged = 0;
          for (const rec of Object.values(st.players)) {
            const before = rec.profile.mail.length;
            rec.profile.mail = rec.profile.mail.filter((m) => !m.claimed);
            const diff = before - rec.profile.mail.length;
            if (diff > 0) {
              purged += diff;
              db.syncPlayerToSupabase(rec);
            }
          }
          db.saveToDisk();
          db.appendAuditLog({ featureId: 70, action, actor, details: { purged } });
          return res.json({ ok: true, purged, players: Object.values(st.players) });
        }

        case 'mail.clear_all': {
          let cleared = 0;
          for (const rec of Object.values(st.players)) {
            if (rec.profile.mail.length > 0) {
              cleared += rec.profile.mail.length;
              rec.profile.mail = [];
              db.syncPlayerToSupabase(rec);
            }
          }
          db.saveToDisk();
          db.appendAuditLog({ featureId: 70, action, actor, details: { cleared } });
          return res.json({ ok: true, cleared, players: Object.values(st.players) });
        }

        // === SECURITY & AUTH (Features 72-79) ===
        case 'security.revoke_session': {
          const jti = String(p.jti || '');
          const ok = walletAuth.revokeSessionById(jti);
          db.appendAuditLog({ featureId: 72, action, actor, target: jti });
          return res.json({ ok, activeSessions: walletAuth.listActiveSessions() });
        }

        case 'security.revoke_all_sessions': {
          const count = walletAuth.revokeAllSessions();
          db.appendAuditLog({ featureId: 73, action, actor, details: { count } });
          return res.json({ ok: true, count, activeSessions: [] });
        }

        case 'security.resolve_alert': {
          const id = String(p.id || '');
          const alert = st.securityAlerts.find((a) => a.id === id);
          if (!alert) return res.status(404).json({ error: 'Alert not found' });
          alert.resolved = true;
          alert.resolutionNote = String(p.note || 'Resolved by admin');
          alert.resolvedBy = actor;
          alert.resolvedAt = new Date().toISOString();
          db.saveToDisk();
          db.appendAuditLog({ featureId: 75, action, actor, target: id });
          return res.json({ ok: true, securityAlerts: st.securityAlerts });
        }

        case 'security.blacklist_add': {
          const addr = String(p.walletAddress || '').trim();
          if (!addr) return res.status(400).json({ error: 'Wallet address required' });
          if (!st.walletBlacklist.some((b) => b.walletAddress.toLowerCase() === addr.toLowerCase())) {
            st.walletBlacklist.unshift({
              walletAddress: addr,
              reason: String(p.reason || 'Blacklisted by administrator'),
              addedBy: actor,
              createdAt: new Date().toISOString(),
            });
          }
          db.saveToDisk();
          db.appendAuditLog({ featureId: 76, action, actor, target: addr });
          return res.json({ ok: true, walletBlacklist: st.walletBlacklist });
        }

        case 'security.blacklist_remove': {
          const addr = String(p.walletAddress || '').toLowerCase();
          st.walletBlacklist = st.walletBlacklist.filter(
            (b) => b.walletAddress.toLowerCase() !== addr,
          );
          db.saveToDisk();
          db.appendAuditLog({ featureId: 76, action, actor, target: addr });
          return res.json({ ok: true, walletBlacklist: st.walletBlacklist });
        }

        case 'security.admin_upsert': {
          const addr = String(p.walletAddress || '').trim();
          if (!addr) return res.status(400).json({ error: 'Wallet address required' });
          const idx = st.adminUsers.findIndex(
            (u) => u.walletAddress.toLowerCase() === addr.toLowerCase(),
          );
          const next = {
            walletAddress: addr,
            label: String(p.label || 'Admin Operator'),
            role: (p.role as 'superadmin' | 'admin' | 'moderator' | 'analyst') || 'admin',
            isActive: p.isActive !== false,
            createdAt: idx >= 0 ? st.adminUsers[idx].createdAt : new Date().toISOString(),
          };
          if (idx >= 0) st.adminUsers[idx] = next;
          else st.adminUsers.unshift(next);
          db.saveToDisk();
          db.appendAuditLog({ featureId: 77, action, actor, target: addr });
          return res.json({ ok: true, adminUsers: st.adminUsers });
        }

        case 'security.admin_remove': {
          const addr = String(p.walletAddress || '').toLowerCase();
          st.adminUsers = st.adminUsers.filter((u) => u.walletAddress.toLowerCase() !== addr);
          db.saveToDisk();
          db.appendAuditLog({ featureId: 77, action, actor, target: addr });
          return res.json({ ok: true, adminUsers: st.adminUsers });
        }

        case 'security.rotate_secret': {
          const fingerprint = walletAuth.rotateSigningSecret();
          db.appendAuditLog({
            featureId: 78,
            action,
            actor,
            details: { fingerprint },
          });
          return res.json({ ok: true, fingerprint, activeSessions: [] });
        }

        // === DATABASE & SUPABASE (Features 81-90) ===
        case 'database.test_supabase': {
          const status = await db.testSupabaseConnection({
            url: typeof p.url === 'string' ? p.url : undefined,
            key: typeof p.key === 'string' ? p.key : undefined,
          });
          const tableHealth = await db.getTableHealth();
          db.appendAuditLog({
            featureId: 81,
            action,
            actor,
            details: { connected: status.connected, mode: status.mode },
          });
          return res.json({ ok: true, supabaseStatus: status, tableHealth });
        }

        case 'database.seed_demo': {
          db.seedSampleData(actor);
          return res.json({ ok: true });
        }

        case 'database.sync_supabase': {
          const result = await db.syncLocalToSupabase();
          db.appendAuditLog({
            featureId: 86,
            action,
            actor,
            details: result,
          });
          return res.json(result);
        }

        case 'database.export_backup': {
          db.appendAuditLog({ featureId: 87, action, actor });
          return res.json({ ok: true, backup: db.getState() });
        }

        case 'database.import_backup': {
          if (!p.backup || typeof p.backup !== 'object') {
            return res.status(400).json({ error: 'Invalid backup JSON.' });
          }
          const incoming = p.backup as typeof st;
          db.setState({
            ...st,
            ...incoming,
          });
          db.appendAuditLog({ featureId: 88, action, actor });
          return res.json({ ok: true });
        }

        case 'database.integrity_check': {
          const report = db.runIntegrityCheck();
          db.appendAuditLog({
            featureId: 89,
            action,
            actor,
            details: { ok: report.ok, issueCount: report.issues.length },
          });
          return res.json({ ok: true, report });
        }

        case 'database.preview_table': {
          const table = String(p.table || 'players');
          const limit = Number(p.limit) || 25;
          const rows = db.safeTablePreview(table, limit);
          return res.json({ ok: true, table, rows });
        }

        // === CONFIG, LIVEOPS, AUDIT & ADMIN SETTINGS (Features 36-38, 44-48, 66-68, 79, 93-98) ===
        case 'config.update': {
          const section = p.section as keyof typeof st.config;
          const value = p.value as Record<string, unknown>;
          if (!section || !st.config[section] || !value) {
            return res.status(400).json({ error: 'Invalid config section.' });
          }
          st.config[section] = {
            ...st.config[section],
            ...value,
          } as never;
          if (section === 'economy' && value.rarityGemPrices) {
            const prices = st.config.economy.rarityGemPrices;
            st.slimes = st.slimes.map((s) => ({
              ...s,
              gemPrice: prices[s.rarity] ?? s.gemPrice,
            }));
          }
          if (section === 'security') {
            walletAuth.setAuthConfig({
              nonceTtlMinutes: st.config.security.nonceTtlMinutes,
              sessionTtlHours: st.config.security.sessionTtlHours,
            });
          }
          db.saveToDisk();
          db.appendAuditLog({
            featureId: featureId ?? 95,
            action,
            actor,
            target: section,
            details: value,
          });
          return res.json({ ok: true, config: st.config });
        }

        case 'config.reset_defaults': {
          st.config = createDefaultConfig();
          db.saveToDisk();
          db.appendAuditLog({ featureId: 98, action, actor });
          return res.json({ ok: true, config: st.config });
        }

        case 'audit.clear_old': {
          const days = Math.max(0, Number(p.days) || 30);
          const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
          const before = st.auditLogs.length;
          st.auditLogs = st.auditLogs.filter((l) => new Date(l.createdAt).getTime() >= cutoff);
          db.saveToDisk();
          const removed = before - st.auditLogs.length;
          db.appendAuditLog({ featureId: 93, action, actor, details: { removed, days } });
          return res.json({ ok: true, removed, auditLogs: st.auditLogs });
        }

        case 'admin.update_password': {
          const nextPwd = String(p.newPassword || '').trim();
          if (nextPwd.length < 6) {
            return res.status(400).json({ error: 'Password minimal 6 karakter.' });
          }
          adminPassword = nextPwd;
          db.appendAuditLog({ featureId: 94, action, actor });
          return res.json({ ok: true });
        }

        default:
          return res.status(400).json({ error: `Unknown admin action: ${action}` });
      }
    } catch (err) {
      return res.status(500).json({
        error: err instanceof Error ? err.message : 'Admin action failed.',
      });
    }
  });
}
