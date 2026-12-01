import type { Express, Request } from 'express';
import { applyRewardToProfile } from '../game/economy.ts';
import type { DatabaseService } from './database.ts';
import type { createWalletAuthService } from './walletAuth.ts';

type WalletAuthService = ReturnType<typeof createWalletAuthService>;

export function registerPlayerRoutes(
  app: Express,
  db: DatabaseService,
  walletAuth: WalletAuthService,
) {
  const requirePlayerSession = (req: Request) =>
    walletAuth.verifyBearerHeader(req.headers.authorization);

  // Public live config (announcements, maintenance mode, slime catalog overrides, feature flags)
  app.get('/api/config/public', (_req, res) => {
    const st = db.getState();
    res.json({
      liveops: st.config.liveops,
      featureFlags: st.config.featureFlags,
      economy: st.config.economy,
      battle: st.config.battle,
      announcements: st.announcements.filter((a) => a.isActive),
      slimes: st.slimes.filter((s) => s.isActive),
      rouletteSlices: st.rouletteSlices,
    });
  });

  // Fetch synced player profile
  app.get('/api/profile', (req, res) => {
    const session = requirePlayerSession(req);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    if (db.isWalletBlacklisted(session.address)) {
      res.status(403).json({ error: 'Wallet address is blacklisted.' });
      return;
    }
    const rec = db.getOrCreatePlayer(session.address);
    if (rec.isBanned) {
      res.status(403).json({ error: rec.banReason || 'Account suspended.' });
      return;
    }
    res.json({ profile: rec.profile });
  });

  // Sync player profile to server / Supabase
  app.put('/api/profile', (req, res) => {
    const session = requirePlayerSession(req);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    if (db.isWalletBlacklisted(session.address)) {
      res.status(403).json({ error: 'Wallet address is blacklisted.' });
      return;
    }
    const body = (req.body ?? {}) as { profile?: unknown };
    const { record, blockedReason } = db.upsertPlayerProfileFromClient(
      session.address,
      body.profile,
    );
    if (blockedReason) {
      res.status(403).json({ error: blockedReason });
      return;
    }
    res.json({ profile: record.profile });
  });

  // Record battle run + anti-cheat validation
  app.post('/api/battle/report', (req, res) => {
    const session = requirePlayerSession(req);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const roundReached = Math.max(1, Math.floor(Number(body.roundReached) || 1));
    const kills = Math.max(0, Math.floor(Number(body.kills) || 0));
    const bossesDefeated = Math.max(0, Math.floor(Number(body.bossesDefeated) || 0));
    const orichalcumEarned = Math.max(0, Math.floor(Number(body.orichalcumEarned) || 0));
    const bonusOrichalcum = Math.max(0, Math.floor(Number(body.bonusOrichalcum) || 0));
    const durationSec = Math.max(1, Math.floor(Number(body.durationSec) || 1));

    const minExpectedSec = Math.max(5, (roundReached - 1) * 4);
    const flagged = roundReached >= 10 && durationSec < minExpectedSec;
    const antiCheatScore = flagged
      ? Math.max(5, Math.round((durationSec / minExpectedSec) * 60))
      : 100;

    const st = db.getState();
    const player = db.getOrCreatePlayer(session.address);
    const runId = db.makeId('run');
    const nowIso = new Date().toISOString();

    st.battleRuns.unshift({
      id: runId,
      walletAddress: session.address,
      nickname: player.profile.nickname,
      roundReached,
      kills,
      bossesDefeated,
      orichalcumEarned,
      bonusOrichalcum,
      durationSec,
      antiCheatScore,
      flagged,
      flagReason: flagged
        ? `Round ${roundReached} completed in ${durationSec}s (<${minExpectedSec}s threshold)`
        : null,
      createdAt: nowIso,
    });
    if (st.battleRuns.length > 500) st.battleRuns = st.battleRuns.slice(0, 500);

    if (flagged) {
      st.securityAlerts.unshift({
        id: db.makeId('sec'),
        walletAddress: session.address,
        severity: 'high',
        category: 'anti_cheat_speed',
        message: `Suspicious battle run ${runId}: Round ${roundReached} in ${durationSec}s`,
        resolved: false,
        resolutionNote: null,
        resolvedBy: null,
        resolvedAt: null,
        createdAt: nowIso,
      });
    }

    if (orichalcumEarned + bonusOrichalcum > 0) {
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: 'orichalcum',
        delta: orichalcumEarned + bonusOrichalcum,
        balanceAfter: player.profile.orichalcumReady,
        txType: 'battle_reward',
        referenceId: runId,
        note: `Round ${roundReached}, ${kills} kills`,
        actor: session.address,
      });
    }

    db.saveToDisk();
    res.json({ ok: true, runId, flagged, antiCheatScore });
  });

  // Record PvP arena match
  app.post('/api/arena/report', (req, res) => {
    const session = requirePlayerSession(req);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const st = db.getState();
    const player = db.getOrCreatePlayer(session.address);
    const id = db.makeId('arena');
    st.arenaMatches.unshift({
      id,
      walletAddress: session.address,
      nickname: player.profile.nickname,
      opponentId: String(body.opponentId || 'opp_1'),
      opponentName: String(body.opponentName || 'Arena Bot'),
      won: Boolean(body.won),
      playerScore: Math.max(0, Math.round(Number(body.playerScore) || 0)),
      opponentScore: Math.max(0, Math.round(Number(body.opponentScore) || 0)),
      pointsDelta: Math.round(Number(body.pointsDelta) || 0),
      orichalcumReward: Math.max(0, Math.round(Number(body.orichalcumReward) || 0)),
      createdAt: new Date().toISOString(),
    });
    if (st.arenaMatches.length > 500) st.arenaMatches = st.arenaMatches.slice(0, 500);
    db.saveToDisk();
    res.json({ ok: true, id });
  });

  // Record Roulette Spin
  app.post('/api/roulette/report', (req, res) => {
    const session = requirePlayerSession(req);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const st = db.getState();
    const id = db.makeId('spin');
    const rewardType =
      body.rewardType === 'gems' || body.rewardType === 'tickets' ? body.rewardType : 'orichalcum';
    st.rouletteSpins.unshift({
      id,
      walletAddress: session.address,
      sliceId: String(body.sliceId || 'r1'),
      label: String(body.label || 'Reward'),
      rewardType,
      rewardAmount: Math.max(0, Math.floor(Number(body.rewardAmount) || 0)),
      wasFree: body.wasFree !== false,
      createdAt: new Date().toISOString(),
    });
    if (st.rouletteSpins.length > 500) st.rouletteSpins = st.rouletteSpins.slice(0, 500);
    db.saveToDisk();
    res.json({ ok: true, id });
  });

  // Redeem Promo Code
  app.post('/api/promo/redeem', (req, res) => {
    const session = requirePlayerSession(req);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    const st = db.getState();
    if (!st.config.featureFlags.promoEnabled) {
      res.status(403).json({ error: 'Promo code redemption is temporarily disabled.' });
      return;
    }

    const code = String((req.body as Record<string, unknown>)?.code ?? '')
      .trim()
      .toUpperCase();
    if (!code) {
      res.status(400).json({ error: 'Enter a promo code.' });
      return;
    }

    const promo = st.promoCodes.find((p) => p.code.toUpperCase() === code);
    if (!promo || !promo.isActive) {
      res.status(404).json({ error: 'Promo code not found or inactive.' });
      return;
    }
    if (promo.expiresAt && new Date(promo.expiresAt).getTime() < Date.now()) {
      res.status(400).json({ error: 'Promo code has expired.' });
      return;
    }
    if (promo.usesCount >= promo.maxUses) {
      res.status(400).json({ error: 'Promo code redemption limit reached.' });
      return;
    }
    const already = st.promoRedemptions.some(
      (r) =>
        r.code.toUpperCase() === code &&
        r.walletAddress.toLowerCase() === session.address.toLowerCase(),
    );
    if (already) {
      res.status(409).json({ error: 'You already redeemed this promo code.' });
      return;
    }

    const player = db.getOrCreatePlayer(session.address);
    player.profile = applyRewardToProfile(player.profile, promo.rewardType, promo.rewardAmount);
    player.updatedAt = new Date().toISOString();
    promo.usesCount += 1;
    st.promoRedemptions.unshift({
      id: db.makeId('prd'),
      code: promo.code,
      walletAddress: session.address,
      redeemedAt: new Date().toISOString(),
    });
    db.recordEconomyTx({
      walletAddress: session.address,
      currency: promo.rewardType,
      delta: promo.rewardAmount,
      balanceAfter:
        promo.rewardType === 'gems'
          ? player.profile.gems
          : promo.rewardType === 'orichalcum'
            ? player.profile.orichalcumReady
            : player.profile.tickets,
      txType: 'promo_redeem',
      referenceId: promo.code,
      note: `Redeemed promo ${promo.code}`,
      actor: session.address,
    });
    db.saveToDisk();
    db.syncPlayerToSupabase(player);
    res.json({
      ok: true,
      rewardType: promo.rewardType,
      rewardAmount: promo.rewardAmount,
      profile: player.profile,
    });
  });

  // Collect client error/diagnostic logs
  app.post('/api/client-log', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const st = db.getState();
    const level =
      body.level === 'warn' || body.level === 'error' ? body.level : 'info';
    st.clientLogs.unshift({
      id: db.makeId('clog'),
      level,
      source: String(body.source || 'client').slice(0, 80),
      message: String(body.message || '').slice(0, 500),
      walletAddress: typeof body.walletAddress === 'string' ? body.walletAddress : null,
      createdAt: new Date().toISOString(),
    });
    if (st.clientLogs.length > 300) st.clientLogs = st.clientLogs.slice(0, 300);
    db.saveToDisk();
    res.json({ ok: true });
  });
}
