import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  AdminUserRecord,
  AnnouncementRecord,
  ArenaMatchRecord,
  AuditLogRecord,
  BattleRunRecord,
  ClientLogRecord,
  EconomyTxRecord,
  GameConfigState,
  MailTemplateRecord,
  PlayerRecord,
  PromoCodeRecord,
  PromoRedemptionRecord,
  QuestTemplateRecord,
  RouletteSliceConfig,
  RouletteSpinRecord,
  SecurityAlertRecord,
  SlimeAdminEntry,
  SupabaseStatusInfo,
  TableHealthInfo,
  WalletBlacklistRecord,
  WithdrawalRecord,
} from '../game/adminTypes.ts';
import {
  EARNER_PASS_PRICE_USD,
  INITIAL_ANNOUNCEMENTS,
  MIN_WITHDRAW_USD,
  OPERATOR_BUFF_COST_ORI,
  OPERATOR_TICKET_COST_ORI,
  ORI_PER_USD,
  ROULETTE_SLICES,
  SLIME_PRICE_BY_RARITY,
  TREASURY_WALLET_ADDRESS,
  WITHDRAW_FEE_RATE,
  createDefaultQuests,
  generateReferralCodeFromWallet,
  hasLockedUsername,
  isValidReferralCodeFormat,
  normalizeReferralCode,
  REFERRAL_REFEREE_GEMS,
  REFERRAL_REFERRER_GEMS,
  validateUsername,
} from '../game/economy.ts';
import { SLIME_CATALOG } from '../game/slimeCatalog.ts';
import { createInitialProfile, migrateSavedProfile } from '../game/storage.ts';
import type { PlayerProfile } from '../game/types.ts';

export interface LocalDbSchema {
  players: Record<string, PlayerRecord>;
  slimes: SlimeAdminEntry[];
  withdrawals: WithdrawalRecord[];
  battleRuns: BattleRunRecord[];
  arenaMatches: ArenaMatchRecord[];
  rouletteSpins: RouletteSpinRecord[];
  rouletteSlices: RouletteSliceConfig[];
  economyTransactions: EconomyTxRecord[];
  announcements: AnnouncementRecord[];
  questTemplates: QuestTemplateRecord[];
  promoCodes: PromoCodeRecord[];
  promoRedemptions: PromoRedemptionRecord[];
  mailTemplates: MailTemplateRecord[];
  securityAlerts: SecurityAlertRecord[];
  walletBlacklist: WalletBlacklistRecord[];
  adminUsers: AdminUserRecord[];
  auditLogs: AuditLogRecord[];
  clientLogs: ClientLogRecord[];
  referralRedemptions?: Array<{
    id: string;
    referrerWallet: string;
    refereeWallet: string;
    referralCode: string;
    referrerRewardGems: number;
    refereeRewardGems: number;
    createdAt: string;
  }>;
  config: GameConfigState;
}

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'slime-defense-data')
  : path.resolve(process.cwd(), 'data');
const LOCAL_DB_PATH = path.join(DATA_DIR, 'local-db.json');

export const SUPABASE_TABLE_NAMES = [
  'players',
  'player_owned_slimes',
  'player_settings',
  'player_quests',
  'player_mail',
  'slime_catalog',
  'withdrawal_requests',
  'battle_runs',
  'arena_matches',
  'roulette_spins',
  'economy_transactions',
  'announcements',
  'quest_templates',
  'promo_codes',
  'promo_redemptions',
  'mail_templates',
  'game_config',
  'security_alerts',
  'wallet_blacklist',
  'admin_users',
  'admin_audit_logs',
] as const;

export function createDefaultConfig(): GameConfigState {
  return {
    economy: {
      oriPerUsd: ORI_PER_USD,
      minWithdrawUsd: MIN_WITHDRAW_USD,
      withdrawFeeRate: WITHDRAW_FEE_RATE,
      earnerPassPriceUsd: EARNER_PASS_PRICE_USD,
      operatorBuffCostOri: OPERATOR_BUFF_COST_ORI,
      operatorTicketCostOri: OPERATOR_TICKET_COST_ORI,
      rarityGemPrices: { ...SLIME_PRICE_BY_RARITY },
    },
    battle: {
      baseEnemyHp: 36,
      roundScaling: 1.18,
      bossHpMultiplier: 10,
      bossInterval: 10,
      summonCostGold: 100,
      maxUpgradeLevel: 10,
      arenaDailyLimit: 10,
      arenaWinLp: 35,
      arenaLossLp: -15,
    },
    liveops: {
      maintenanceMode: false,
      maintenanceMessage:
        'The server is currently undergoing scheduled maintenance. Please try again shortly.',
      lobbyBanner: '',
      goldMultiplier: 1,
      orichalcumMultiplier: 1,
      xpMultiplier: 1,
      leaderboardUnlockAtMs: Date.now() + 3 * 24 * 60 * 60 * 1000,
    },
    featureFlags: {
      arenaEnabled: true,
      rouletteEnabled: true,
      exchangeEnabled: true,
      shopEnabled: true,
      promoEnabled: true,
    },
    security: {
      nonceTtlMinutes: 5,
      sessionTtlHours: 24,
      maxRequestsPerMinute: 120,
    },
  };
}

export function createDefaultSlimes(): SlimeAdminEntry[] {
  return SLIME_CATALOG.map((s) => ({
    ...s,
    gemPrice: SLIME_PRICE_BY_RARITY[s.rarity],
    isActive: true,
  }));
}

function createInitialDbState(): LocalDbSchema {
  const nowIso = new Date().toISOString();
  return {
    players: {},
    slimes: createDefaultSlimes(),
    withdrawals: [],
    battleRuns: [],
    arenaMatches: [],
    rouletteSpins: [],
    rouletteSlices: ROULETTE_SLICES.map((s) => ({ ...s })),
    economyTransactions: [],
    announcements: INITIAL_ANNOUNCEMENTS.map((a, idx) => ({
      ...a,
      pinned: idx === 0,
      isActive: true,
      createdAt: nowIso,
    })),
    questTemplates: createDefaultQuests().map((q) => ({
      id: q.id,
      title: q.title,
      description: q.description,
      type: q.type,
      target: q.target,
      rewardType: q.rewardType,
      rewardAmount: q.rewardAmount,
      isActive: true,
      updatedAt: nowIso,
    })),
    promoCodes: [
      {
        code: 'SLIME2026',
        rewardType: 'gems',
        rewardAmount: 150,
        maxUses: 500,
        usesCount: 0,
        expiresAt: null,
        isActive: true,
        createdBy: 'seed',
        createdAt: nowIso,
      },
      {
        code: 'ORICHALCUM100',
        rewardType: 'orichalcum',
        rewardAmount: 100,
        maxUses: 250,
        usesCount: 0,
        expiresAt: null,
        isActive: true,
        createdBy: 'seed',
        createdAt: nowIso,
      },
    ],
    promoRedemptions: [],
    mailTemplates: [],
    securityAlerts: [],
    walletBlacklist: [],
    adminUsers: [],
    auditLogs: [],
    clientLogs: [],
    config: createDefaultConfig(),
  };
}

function isValidSupabaseUrl(url: string | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes('YOUR_PROJECT_REF')) return false;
  return /^https:\/\/[a-z0-9-]+\.supabase\.co/i.test(trimmed) || /^https?:\/\//i.test(trimmed);
}

function isValidSupabaseKey(key: string | undefined): key is string {
  if (!key) return false;
  const trimmed = key.trim();
  if (!trimmed || trimmed.includes('YOUR_SUPABASE_') || trimmed.includes('PASTE_YOUR_')) {
    return false;
  }
  return trimmed.length >= 20;
}

function maskUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return url.slice(0, 32);
  }
}

export function createDatabaseService(getSecretFingerprint: () => string) {
  let state: LocalDbSchema = loadFromDisk();
  let supabaseUrl = process.env.SUPABASE_URL?.trim() || '';
  let supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';

  let supabaseClient: SupabaseClient | null =
    isValidSupabaseUrl(supabaseUrl) && isValidSupabaseKey(supabaseKey)
      ? createClient(supabaseUrl, supabaseKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : null;

  let lastStatus: SupabaseStatusInfo = {
    configured: Boolean(supabaseClient),
    connected: false,
    mode: supabaseClient ? 'supabase' : 'local-fallback',
    urlMasked: supabaseClient ? maskUrl(supabaseUrl) : null,
    latencyMs: null,
    error: supabaseClient ? null : 'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY is not configured in .env',
    lastCheckedAt: new Date().toISOString(),
    secretFingerprint: getSecretFingerprint(),
  };

  function loadFromDisk(): LocalDbSchema {
    const base = createInitialDbState();
    try {
      if (!fs.existsSync(LOCAL_DB_PATH)) {
        return base;
      }
      const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<LocalDbSchema>;
      const existingSlimeIds = new Set((parsed.slimes ?? []).map((s) => s.id));
      const mergedSlimes = [
        ...(parsed.slimes ?? []),
        ...base.slimes.filter((s) => !existingSlimeIds.has(s.id)),
      ];
      const migratedPlayers: Record<string, PlayerRecord> = {};
      for (const [k, rec] of Object.entries(parsed.players ?? {})) {
        if (!rec || !rec.profile) continue;
        migratedPlayers[k] = {
          ...rec,
          profile: migrateSavedProfile(rec.profile).profile,
        };
      }
      return {
        ...base,
        ...parsed,
        players: migratedPlayers,
        slimes: mergedSlimes,
        config: {
          ...base.config,
          ...(parsed.config ?? {}),
          economy: { ...base.config.economy, ...(parsed.config?.economy ?? {}) },
          battle: { ...base.config.battle, ...(parsed.config?.battle ?? {}) },
          liveops: { ...base.config.liveops, ...(parsed.config?.liveops ?? {}) },
          featureFlags: { ...base.config.featureFlags, ...(parsed.config?.featureFlags ?? {}) },
          security: { ...base.config.security, ...(parsed.config?.security ?? {}) },
        },
      };
    } catch {
      return base;
    }
  }

  function saveToDisk() {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(state, null, 2), 'utf8');
    } catch {
      // Ignore disk write issues in restricted environments
    }
  }

  function makeId(prefix: string): string {
    return `${prefix}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  }

  function appendAuditLog(params: {
    featureId?: number | null;
    action: string;
    actor: string;
    target?: string | null;
    details?: Record<string, unknown>;
  }): AuditLogRecord {
    const record: AuditLogRecord = {
      id: makeId('aud'),
      featureId: params.featureId ?? null,
      action: params.action,
      actor: params.actor,
      target: params.target ?? null,
      details: params.details ?? {},
      createdAt: new Date().toISOString(),
    };
    state.auditLogs.unshift(record);
    if (state.auditLogs.length > 500) {
      state.auditLogs = state.auditLogs.slice(0, 500);
    }
    saveToDisk();
    if (supabaseClient) {
      void supabaseClient.from('admin_audit_logs').insert({
        id: record.id,
        feature_id: record.featureId,
        action: record.action,
        actor: record.actor,
        target: record.target,
        details: record.details,
        created_at: record.createdAt,
      });
    }
    return record;
  }

  function recordEconomyTx(params: {
    walletAddress: string;
    currency: EconomyTxRecord['currency'];
    delta: number;
    balanceAfter: number;
    txType: string;
    referenceId?: string | null;
    note?: string;
    actor?: string;
  }): EconomyTxRecord {
    const tx: EconomyTxRecord = {
      id: makeId('tx'),
      walletAddress: params.walletAddress,
      currency: params.currency,
      delta: params.delta,
      balanceAfter: params.balanceAfter,
      txType: params.txType,
      referenceId: params.referenceId ?? null,
      note: params.note ?? '',
      actor: params.actor ?? 'system',
      createdAt: new Date().toISOString(),
    };
    state.economyTransactions.unshift(tx);
    if (state.economyTransactions.length > 1000) {
      state.economyTransactions = state.economyTransactions.slice(0, 1000);
    }
    saveToDisk();
    if (supabaseClient) {
      void supabaseClient.from('economy_transactions').insert({
        id: tx.id,
        wallet_address: tx.walletAddress,
        currency: tx.currency,
        delta: tx.delta,
        balance_after: tx.balanceAfter,
        tx_type: tx.txType,
        reference_id: tx.referenceId,
        note: tx.note,
        actor: tx.actor,
        created_at: tx.createdAt,
      });
    }
    return tx;
  }

  function recordBattleRun(run: BattleRunRecord): void {
    state.battleRuns.unshift(run);
    if (state.battleRuns.length > 500) {
      state.battleRuns = state.battleRuns.slice(0, 500);
    }
    saveToDisk();
    if (supabaseClient) {
      void supabaseClient.from('battle_runs').insert({
        id: run.id,
        wallet_address: run.walletAddress,
        nickname: run.nickname,
        round_reached: run.roundReached,
        kills: run.kills,
        bosses_defeated: run.bossesDefeated,
        orichalcum_earned: run.orichalcumEarned,
        bonus_orichalcum: run.bonusOrichalcum,
        duration_sec: run.durationSec,
        anti_cheat_score: run.antiCheatScore,
        flagged: run.flagged,
        flag_reason: run.flagReason,
        created_at: run.createdAt,
      });
    }
  }

  function recordRouletteSpin(spin: RouletteSpinRecord): void {
    state.rouletteSpins.unshift(spin);
    if (state.rouletteSpins.length > 500) {
      state.rouletteSpins = state.rouletteSpins.slice(0, 500);
    }
    saveToDisk();
    if (supabaseClient) {
      void supabaseClient.from('roulette_spins').insert({
        id: spin.id,
        wallet_address: spin.walletAddress,
        slice_id: spin.sliceId,
        label: spin.label,
        reward_type: spin.rewardType,
        reward_amount: spin.rewardAmount,
        was_free: spin.wasFree,
        created_at: spin.createdAt,
      });
    }
  }

  const hydratedWallets = new Set<string>();

  async function syncPlayerToSupabase(rec: PlayerRecord): Promise<void> {
    if (!supabaseClient) return;
    const p = rec.profile;
    const ops: PromiseLike<unknown>[] = [
      supabaseClient.from('players').upsert({
        wallet_address: rec.walletAddress,
        nickname: p.nickname,
        avatar_slime_id: p.avatarSlimeId,
        account_created_at_ms: p.accountCreatedAtMs,
        tickets: p.tickets,
        max_tickets: p.maxTickets,
        last_ticket_update_ms: p.lastTicketUpdateMs,
        orichalcum_ready: p.orichalcumReady,
        has_earner_pass: p.hasEarnerPass,
        usd_balance: p.usdBalance,
        operator_atk_level: p.operatorAtkLevel,
        operator_gold_level: p.operatorGoldLevel,
        arena_battles_today: p.arenaBattlesToday,
        gems: p.gems,
        best_round: p.bestRound,
        total_kills: p.totalKills,
        total_battles: p.totalBattles,
        total_merges: p.totalMerges,
        league_points: p.leaguePoints,
        equipped_deck_ids: p.equippedDeckIds,
        last_daily_reset_date: p.lastDailyResetDate,
        free_roulette_available: p.freeRouletteAvailable,
        referral_code: p.referralCode ?? generateReferralCodeFromWallet(rec.walletAddress),
        referred_by_wallet: rec.referredByWallet ?? null,
        referral_count: p.referralCount ?? 0,
        referral_gems_earned: p.referralGemsEarned ?? 0,
        is_banned: rec.isBanned,
        ban_reason: rec.banReason,
        banned_at: rec.bannedAt,
        role: rec.role,
        admin_notes: rec.adminNotes,
        last_seen_at: rec.lastSeenAt,
        created_at: rec.createdAt,
        updated_at: rec.updatedAt,
      }),
      supabaseClient.from('player_settings').upsert({
        wallet_address: rec.walletAddress,
        sfx_enabled: p.settings.sfxEnabled,
        sfx_volume: p.settings.sfxVolume,
        show_damage_numbers: p.settings.showDamageNumbers,
        show_range_ring: p.settings.showRangeRing,
        default_battle_speed: p.settings.defaultBattleSpeed,
        low_fx_mode: p.settings.lowFxMode,
      }),
    ];

    const ownedRows = Object.keys(p.ownedSlimes).map((slimeId) => ({
      wallet_address: rec.walletAddress,
      slime_id: slimeId,
    }));
    if (ownedRows.length > 0) {
      ops.push(supabaseClient.from('player_owned_slimes').upsert(ownedRows));
    }

    if (p.quests.length > 0) {
      ops.push(
        supabaseClient.from('player_quests').upsert(
          p.quests.map((q) => ({
            id: q.id,
            wallet_address: rec.walletAddress,
            title: q.title,
            description: q.description,
            type: q.type,
            target: q.target,
            progress: q.progress,
            reward_type: q.rewardType,
            reward_amount: q.rewardAmount,
            claimed: q.claimed,
          })),
        ),
      );
    }

    if (p.mail.length > 0) {
      ops.push(
        supabaseClient.from('player_mail').upsert(
          p.mail.map((m) => ({
            id: m.id,
            wallet_address: rec.walletAddress,
            title: m.title,
            sender: m.sender,
            body: m.body,
            date_label: m.date,
            reward_type: m.rewardType ?? null,
            reward_amount: m.rewardAmount ?? null,
            claimed: m.claimed,
          })),
        ),
      );
    }

    try {
      await Promise.all(ops);
      lastStatus.connected = true;
    } catch {
      // Non-fatal: keep local state responsive
    }
  }

  async function syncWithdrawalToSupabase(wd: WithdrawalRecord): Promise<void> {
    if (!supabaseClient) return;
    try {
      await supabaseClient.from('withdrawal_requests').upsert({
        id: wd.id,
        wallet_address: wd.walletAddress,
        created_at_date: wd.createdAtDate,
        ori_amount: wd.oriAmount,
        gross_usd: wd.grossUsd,
        fee_usd: wd.feeUsd,
        net_usd: wd.netUsd,
        status: wd.status,
        tx_hash: wd.txHash,
        reviewed_by: wd.reviewedBy,
        review_note: wd.reviewNote,
        reviewed_at: wd.reviewedAt,
        created_at: wd.createdAt,
      });
    } catch {
      // Non-fatal: keep local state responsive
    }
  }

  async function ensurePlayerLoaded(walletAddress: string, forceRefresh = false): Promise<PlayerRecord> {
    const key = walletAddress.toLowerCase();
    const existing = state.players[key];
    if (existing && ((!forceRefresh && hydratedWallets.has(key)) || !supabaseClient)) {
      existing.lastSeenAt = new Date().toISOString();
      return existing;
    }

    if (supabaseClient) {
      try {
        const [playerRes, ownedRes, settingsRes, questsRes, mailRes, wdRes] = await Promise.all([
          supabaseClient
            .from('players')
            .select('*')
            .ilike('wallet_address', walletAddress)
            .limit(1)
            .maybeSingle(),
          supabaseClient
            .from('player_owned_slimes')
            .select('slime_id')
            .ilike('wallet_address', walletAddress),
          supabaseClient
            .from('player_settings')
            .select('*')
            .ilike('wallet_address', walletAddress)
            .limit(1)
            .maybeSingle(),
          supabaseClient
            .from('player_quests')
            .select('*')
            .ilike('wallet_address', walletAddress),
          supabaseClient
            .from('player_mail')
            .select('*')
            .ilike('wallet_address', walletAddress),
          supabaseClient
            .from('withdrawal_requests')
            .select('*')
            .ilike('wallet_address', walletAddress)
            .order('created_at', { ascending: false })
            .limit(25),
        ]);

        const row = playerRes.data as Record<string, unknown> | null;
        if (row) {
          const base = createInitialProfile();
          const ownedMap: PlayerProfile['ownedSlimes'] = { ...base.ownedSlimes };
          for (const o of (ownedRes.data ?? []) as Array<{ slime_id?: string }>) {
            if (o.slime_id) {
              ownedMap[o.slime_id] = existing?.profile.ownedSlimes[o.slime_id] ?? {
                slimeId: o.slime_id,
              };
            }
          }
          const sRow = settingsRes.data as Record<string, unknown> | null;
          const rawQuests = (questsRes.data ?? []) as Array<Record<string, unknown>>;
          const rawMails = (mailRes.data ?? []) as Array<Record<string, unknown>>;
          const rawWds = (wdRes.data ?? []) as Array<Record<string, unknown>>;

          const rawProfile = {
            walletAddress: String(row.wallet_address ?? walletAddress),
            nickname: String(row.nickname ?? base.nickname),
            avatarSlimeId: String(row.avatar_slime_id ?? base.avatarSlimeId),
            accountCreatedAtMs: Number(row.account_created_at_ms ?? base.accountCreatedAtMs),
            tickets: Number(row.tickets ?? base.tickets),
            maxTickets: Number(row.max_tickets ?? base.maxTickets),
            lastTicketUpdateMs: Number(row.last_ticket_update_ms ?? base.lastTicketUpdateMs),
            orichalcumReady: Number(row.orichalcum_ready ?? base.orichalcumReady),
            hasEarnerPass: Boolean(row.has_earner_pass),
            usdBalance: Number(row.usd_balance ?? 0),
            operatorAtkLevel: Number(row.operator_atk_level ?? 0),
            operatorGoldLevel: Number(row.operator_gold_level ?? 0),
            arenaBattlesToday: Number(row.arena_battles_today ?? 0),
            gems: Number(row.gems ?? base.gems),
            bestRound: Number(row.best_round ?? 1),
            totalKills: Number(row.total_kills ?? 0),
            totalBattles: Number(row.total_battles ?? 0),
            totalMerges: Number(row.total_merges ?? 0),
            leaguePoints: Number(row.league_points ?? base.leaguePoints),
            ownedSlimes: ownedMap,
            equippedDeckIds: Array.isArray(row.equipped_deck_ids)
              ? row.equipped_deck_ids
              : base.equippedDeckIds,
            lastDailyResetDate: String(row.last_daily_reset_date ?? base.lastDailyResetDate),
            freeRouletteAvailable:
              typeof row.free_roulette_available === 'boolean'
                ? row.free_roulette_available
                : base.freeRouletteAvailable,
            referralCode:
              typeof row.referral_code === 'string' && row.referral_code.trim()
                ? row.referral_code.trim().toUpperCase()
                : generateReferralCodeFromWallet(walletAddress),
            referralCount: Number(row.referral_count ?? 0),
            referralGemsEarned: Number(row.referral_gems_earned ?? 0),
            quests:
              rawQuests.length > 0
                ? rawQuests.map((q) => ({
                    id: String(q.id),
                    title: String(q.title),
                    description: String(q.description),
                    type: q.type,
                    target: Number(q.target ?? 1),
                    progress: Number(q.progress ?? 0),
                    rewardType: q.reward_type,
                    rewardAmount: Number(q.reward_amount ?? 1),
                    claimed: Boolean(q.claimed),
                  }))
                : base.quests,
            mail: rawMails.map((m) => ({
              id: String(m.id),
              title: String(m.title),
              sender: String(m.sender ?? 'Game Master'),
              body: String(m.body ?? ''),
              date: String(m.date_label ?? 'Today'),
              rewardType: m.reward_type ?? undefined,
              rewardAmount:
                typeof m.reward_amount === 'number' ? m.reward_amount : undefined,
              claimed: Boolean(m.claimed),
            })),
            withdrawalRequests: rawWds.map((w) => ({
              id: String(w.id),
              grossUsd: Number(w.gross_usd ?? 0),
              feeUsd: Number(w.fee_usd ?? 0),
              netUsd: Number(w.net_usd ?? 0),
              status:
                w.status === 'Processing' || w.status === 'Paid' || w.status === 'Rejected'
                  ? w.status
                  : 'Queued',
              createdAtDate: String(w.created_at_date ?? ''),
            })),
            settings: sRow
              ? {
                  sfxEnabled: Boolean(sRow.sfx_enabled ?? true),
                  sfxVolume: Number(sRow.sfx_volume ?? 85),
                  showDamageNumbers: Boolean(sRow.show_damage_numbers ?? true),
                  showRangeRing: Boolean(sRow.show_range_ring ?? true),
                  defaultBattleSpeed: Number(sRow.default_battle_speed ?? 1) === 2 ? 2 : 1,
                  lowFxMode: Boolean(sRow.low_fx_mode ?? false),
                }
              : base.settings,
          };

          const { profile: migrated } = migrateSavedProfile(rawProfile);
          const hydrated: PlayerRecord = {
            walletAddress: String(row.wallet_address ?? walletAddress),
            profile: migrated,
            referredByWallet:
              typeof row.referred_by_wallet === 'string' ? row.referred_by_wallet : null,
            isBanned: Boolean(row.is_banned),
            hideFromLeaderboard: existing?.hideFromLeaderboard ?? false,
            banReason: typeof row.ban_reason === 'string' ? row.ban_reason : null,
            bannedAt: typeof row.banned_at === 'string' ? row.banned_at : null,
            role:
              row.role === 'admin' || row.role === 'superadmin' || row.role === 'moderator'
                ? row.role
                : 'player',
            adminNotes: String(row.admin_notes ?? ''),
            lastSeenAt: new Date().toISOString(),
            createdAt: String(row.created_at ?? new Date().toISOString()),
            updatedAt: String(row.updated_at ?? new Date().toISOString()),
          };
          state.players[key] = hydrated;
          hydratedWallets.add(key);
          lastStatus.connected = true;
          saveToDisk();
          return hydrated;
        }
      } catch {
        // Fallback to local state if Supabase query transiently fails
      }
    }

    const created = getOrCreatePlayer(walletAddress);
    hydratedWallets.add(key);
    await syncPlayerToSupabase(created);
    return created;
  }

  async function hydrateAllPlayersFromSupabase(): Promise<void> {
    if (!supabaseClient) return;
    try {
      const [playersRes, hiddenRes, liveopsRes, wdRes, refRes, runsRes, spinsRes, txRes] = await Promise.all([
        supabaseClient.from('players').select('*').limit(500),
        supabaseClient
          .from('game_config')
          .select('value')
          .eq('key', 'hidden_leaderboard_wallets')
          .limit(1)
          .maybeSingle(),
        supabaseClient
          .from('game_config')
          .select('value')
          .eq('key', 'liveops')
          .limit(1)
          .maybeSingle(),
        supabaseClient
          .from('withdrawal_requests')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(200),
        supabaseClient
          .from('referral_redemptions')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(300),
        supabaseClient
          .from('battle_runs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(300),
        supabaseClient
          .from('roulette_spins')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(300),
        supabaseClient
          .from('economy_transactions')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(500),
      ]);

      if (Array.isArray(refRes.data)) {
        state.referralRedemptions = (refRes.data as Array<Record<string, unknown>>).map((r) => ({
          id: String(r.id ?? ''),
          referrerWallet: String(r.referrer_wallet ?? ''),
          refereeWallet: String(r.referee_wallet ?? ''),
          referralCode: String(r.referral_code ?? ''),
          referrerRewardGems: Number(r.referrer_reward_gems ?? REFERRAL_REFERRER_GEMS),
          refereeRewardGems: Number(r.referee_reward_gems ?? REFERRAL_REFEREE_GEMS),
          createdAt: String(r.created_at ?? new Date().toISOString()),
        }));
      }

      if (Array.isArray(runsRes.data) && runsRes.data.length > 0) {
        state.battleRuns = (runsRes.data as Array<Record<string, unknown>>).map((r) => ({
          id: String(r.id ?? ''),
          walletAddress: String(r.wallet_address ?? ''),
          nickname: String(r.nickname ?? 'Guardian'),
          roundReached: Number(r.round_reached ?? 1),
          kills: Number(r.kills ?? 0),
          bossesDefeated: Number(r.bosses_defeated ?? 0),
          orichalcumEarned: Number(r.orichalcum_earned ?? 0),
          bonusOrichalcum: Number(r.bonus_orichalcum ?? 0),
          durationSec: Number(r.duration_sec ?? 1),
          antiCheatScore: Number(r.anti_cheat_score ?? 100),
          flagged: Boolean(r.flagged),
          flagReason: typeof r.flag_reason === 'string' ? r.flag_reason : null,
          createdAt: String(r.created_at ?? new Date().toISOString()),
        }));
      }

      if (Array.isArray(spinsRes.data) && spinsRes.data.length > 0) {
        state.rouletteSpins = (spinsRes.data as Array<Record<string, unknown>>).map((s) => ({
          id: String(s.id ?? ''),
          walletAddress: String(s.wallet_address ?? ''),
          sliceId: String(s.slice_id ?? ''),
          label: String(s.label ?? ''),
          rewardType:
            s.reward_type === 'gems' || s.reward_type === 'tickets' || s.reward_type === 'orichalcum'
              ? s.reward_type
              : 'gems',
          rewardAmount: Number(s.reward_amount ?? 0),
          wasFree: Boolean(s.was_free),
          createdAt: String(s.created_at ?? new Date().toISOString()),
        }));
      }

      if (Array.isArray(txRes.data) && txRes.data.length > 0) {
        state.economyTransactions = (txRes.data as Array<Record<string, unknown>>).map((t) => ({
          id: String(t.id ?? ''),
          walletAddress: String(t.wallet_address ?? ''),
          currency:
            t.currency === 'gems' ||
            t.currency === 'tickets' ||
            t.currency === 'usd' ||
            t.currency === 'pass' ||
            t.currency === 'orichalcum'
              ? t.currency
              : 'gems',
          delta: Number(t.delta ?? 0),
          balanceAfter: Number(t.balance_after ?? 0),
          txType: String(t.tx_type ?? ''),
          referenceId: typeof t.reference_id === 'string' ? t.reference_id : null,
          note: String(t.note ?? ''),
          actor: String(t.actor ?? 'system'),
          createdAt: String(t.created_at ?? new Date().toISOString()),
        }));
      }

      if (Array.isArray(wdRes.data) && wdRes.data.length > 0) {
        state.withdrawals = (wdRes.data as Array<Record<string, unknown>>).map((w) => ({
          id: String(w.id),
          walletAddress: String(w.wallet_address ?? ''),
          createdAtDate: String(w.created_at_date ?? ''),
          oriAmount: Number(w.ori_amount ?? 0),
          grossUsd: Number(w.gross_usd ?? 0),
          feeUsd: Number(w.fee_usd ?? 0),
          netUsd: Number(w.net_usd ?? 0),
          status:
            w.status === 'Processing' || w.status === 'Paid' || w.status === 'Rejected'
              ? w.status
              : 'Queued',
          txHash: typeof w.tx_hash === 'string' ? w.tx_hash : null,
          reviewedBy: typeof w.reviewed_by === 'string' ? w.reviewed_by : null,
          reviewNote: typeof w.review_note === 'string' ? w.review_note : null,
          reviewedAt: typeof w.reviewed_at === 'string' ? w.reviewed_at : null,
          createdAt: String(w.created_at ?? new Date().toISOString()),
        }));
      }

      const hiddenSet = new Set<string>(
        Array.isArray(hiddenRes.data?.value)
          ? (hiddenRes.data.value as unknown[])
              .filter((v): v is string => typeof v === 'string')
              .map((v) => v.toLowerCase())
          : [],
      );

      if (liveopsRes.data?.value && typeof liveopsRes.data.value === 'object') {
        const remoteLiveops = liveopsRes.data.value as Record<string, unknown>;
        if (typeof remoteLiveops.leaderboardUnlockAtMs === 'number') {
          state.config.liveops.leaderboardUnlockAtMs = remoteLiveops.leaderboardUnlockAtMs;
        }
      }

      for (const row of (playersRes.data ?? []) as Array<Record<string, unknown>>) {
        const addr = typeof row.wallet_address === 'string' ? row.wallet_address : '';
        if (!addr) continue;
        const key = addr.toLowerCase();
        const existing = state.players[key];
        const base = existing?.profile ?? createInitialProfile();
        const rawProfile = {
          ...base,
          walletAddress: addr,
          nickname: String(row.nickname ?? base.nickname),
          avatarSlimeId: String(row.avatar_slime_id ?? base.avatarSlimeId),
          accountCreatedAtMs: Number(row.account_created_at_ms ?? base.accountCreatedAtMs),
          tickets: Number(row.tickets ?? base.tickets),
          maxTickets: Number(row.max_tickets ?? base.maxTickets),
          lastTicketUpdateMs: Number(row.last_ticket_update_ms ?? base.lastTicketUpdateMs),
          orichalcumReady: Number(row.orichalcum_ready ?? base.orichalcumReady),
          hasEarnerPass: Boolean(row.has_earner_pass),
          usdBalance: Number(row.usd_balance ?? base.usdBalance),
          operatorAtkLevel: Number(row.operator_atk_level ?? base.operatorAtkLevel),
          operatorGoldLevel: Number(row.operator_gold_level ?? base.operatorGoldLevel),
          arenaBattlesToday: Number(row.arena_battles_today ?? base.arenaBattlesToday),
          gems: Number(row.gems ?? base.gems),
          bestRound: Number(row.best_round ?? base.bestRound),
          totalKills: Number(row.total_kills ?? base.totalKills),
          totalBattles: Number(row.total_battles ?? base.totalBattles),
          totalMerges: Number(row.total_merges ?? base.totalMerges),
          leaguePoints: Number(row.league_points ?? base.leaguePoints),
          equippedDeckIds: Array.isArray(row.equipped_deck_ids)
            ? row.equipped_deck_ids
            : base.equippedDeckIds,
          lastDailyResetDate: String(row.last_daily_reset_date ?? base.lastDailyResetDate),
          freeRouletteAvailable:
            typeof row.free_roulette_available === 'boolean'
              ? row.free_roulette_available
              : base.freeRouletteAvailable,
          referralCode:
            typeof row.referral_code === 'string' && row.referral_code.trim()
              ? row.referral_code.trim().toUpperCase()
              : generateReferralCodeFromWallet(addr),
          referralCount: Number(row.referral_count ?? base.referralCount ?? 0),
          referralGemsEarned: Number(row.referral_gems_earned ?? base.referralGemsEarned ?? 0),
        };
        const { profile: migrated } = migrateSavedProfile(rawProfile);
        state.players[key] = {
          walletAddress: addr,
          profile: migrated,
          referredByWallet:
            typeof row.referred_by_wallet === 'string'
              ? row.referred_by_wallet
              : existing?.referredByWallet ?? null,
          isBanned: Boolean(row.is_banned),
          hideFromLeaderboard:
            hiddenSet.size > 0 ? hiddenSet.has(key) : Boolean(existing?.hideFromLeaderboard),
          banReason: typeof row.ban_reason === 'string' ? row.ban_reason : null,
          bannedAt: typeof row.banned_at === 'string' ? row.banned_at : null,
          role:
            row.role === 'admin' || row.role === 'superadmin' || row.role === 'moderator'
              ? row.role
              : 'player',
          adminNotes: String(row.admin_notes ?? existing?.adminNotes ?? ''),
          lastSeenAt: String(row.last_seen_at ?? existing?.lastSeenAt ?? new Date().toISOString()),
          createdAt: String(row.created_at ?? existing?.createdAt ?? new Date().toISOString()),
          updatedAt: String(row.updated_at ?? existing?.updatedAt ?? new Date().toISOString()),
        };
      }
      saveToDisk();
    } catch {
      // Non-fatal: keep local state
    }
  }

  async function syncConfigToSupabase(): Promise<void> {
    if (!supabaseClient) return;
    try {
      await supabaseClient.from('game_config').upsert([
        {
          key: 'liveops',
          value: state.config.liveops,
        },
        {
          key: 'economy',
          value: state.config.economy,
        },
        {
          key: 'battle',
          value: state.config.battle,
        },
      ]);
    } catch {
      // Non-fatal: keep local state responsive
    }
  }

  async function syncHiddenLeaderboardToSupabase(): Promise<void> {
    if (!supabaseClient) return;
    try {
      const hiddenList = Object.values(state.players)
        .filter((p) => p.hideFromLeaderboard)
        .map((p) => p.walletAddress.toLowerCase());
      await supabaseClient.from('game_config').upsert([
        {
          key: 'hidden_leaderboard_wallets',
          value: hiddenList,
          updated_by: 'admin',
        },
      ]);
    } catch {
      // Non-fatal
    }
  }

  function getOrCreatePlayer(walletAddress: string, initialSeed?: unknown): PlayerRecord {
    const key = walletAddress.toLowerCase();
    const existing = state.players[key];
    const nowIso = new Date().toISOString();
    if (existing) {
      existing.lastSeenAt = nowIso;
      return existing;
    }

    const base = initialSeed
      ? migrateSavedProfile(initialSeed).profile
      : createInitialProfile();
    const profile: PlayerProfile = {
      ...base,
      walletAddress,
      referralCode: base.referralCode || generateReferralCodeFromWallet(walletAddress),
      referralCount: base.referralCount ?? 0,
      referralGemsEarned: base.referralGemsEarned ?? 0,
      quests:
        state.questTemplates.filter((q) => q.isActive).length > 0
          ? state.questTemplates
              .filter((q) => q.isActive)
              .map((q) => ({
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
          : base.quests,
    };

    const record: PlayerRecord = {
      walletAddress,
      profile,
      isBanned: false,
      banReason: null,
      bannedAt: null,
      role: 'player',
      adminNotes: '',
      lastSeenAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    state.players[key] = record;
    saveToDisk();
    syncPlayerToSupabase(record);
    return record;
  }

  function upsertPlayerProfileFromClient(
    walletAddress: string,
    incomingProfile: unknown,
  ): { record: PlayerRecord; blockedReason?: string } {
    const existing = getOrCreatePlayer(walletAddress);
    if (existing.isBanned) {
      return {
        record: existing,
        blockedReason: existing.banReason || 'Account is suspended by administrator.',
      };
    }

    const { profile: migrated } = migrateSavedProfile(incomingProfile);
    const prev = existing.profile;

    // Only allow safe cosmetic & preference fields from client PUT /api/profile;
    // all economy, currency, slime ownership, and progression fields are server-authoritative.
    const safeAvatarId = prev.ownedSlimes[migrated.avatarSlimeId]
      ? migrated.avatarSlimeId
      : prev.avatarSlimeId;
    const safeDeckIds = migrated.equippedDeckIds
      .filter((id) => Boolean(prev.ownedSlimes[id]))
      .slice(0, 3);
    const finalDeck = safeDeckIds.length > 0 ? safeDeckIds : prev.equippedDeckIds;

    const nowIso = new Date().toISOString();
    existing.profile = {
      ...prev,
      walletAddress,
      nickname: prev.nickname,
      avatarSlimeId: safeAvatarId,
      equippedDeckIds: finalDeck,
      guildId: migrated.guildId ?? prev.guildId,
      settings: {
        ...migrated.settings,
        defaultBattleSpeed:
          prev.hasEarnerPass && migrated.settings.defaultBattleSpeed === 2 ? 2 : 1,
      },
    };
    existing.lastSeenAt = nowIso;
    existing.updatedAt = nowIso;
    saveToDisk();
    syncPlayerToSupabase(existing);
    return { record: existing };
  }

  async function testSupabaseConnection(override?: {
    url?: string;
    key?: string;
  }): Promise<SupabaseStatusInfo> {
    const targetUrl = override?.url?.trim() || supabaseUrl;
    const targetKey = override?.key?.trim() || supabaseKey;

    if (override?.url && override?.key && isValidSupabaseUrl(targetUrl) && isValidSupabaseKey(targetKey)) {
      supabaseUrl = targetUrl;
      supabaseKey = targetKey;
      supabaseClient = createClient(targetUrl, targetKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
    }

    if (!isValidSupabaseUrl(targetUrl) || !isValidSupabaseKey(targetKey) || !supabaseClient) {
      lastStatus = {
        configured: false,
        connected: false,
        mode: 'local-fallback',
        urlMasked: targetUrl ? maskUrl(targetUrl) : null,
        latencyMs: null,
        error: 'Please provide a valid SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.',
        lastCheckedAt: new Date().toISOString(),
        secretFingerprint: getSecretFingerprint(),
      };
      return lastStatus;
    }

    const started = Date.now();
    try {
      const { error } = await supabaseClient.from('game_config').select('key').limit(1);
      const latencyMs = Date.now() - started;
      if (error) {
        lastStatus = {
          configured: true,
          connected: false,
          mode: 'local-fallback',
          urlMasked: maskUrl(targetUrl),
          latencyMs,
          error: `${error.message} (make sure SQL schema 001_initial_schema.sql has been executed in Supabase)`,
          lastCheckedAt: new Date().toISOString(),
          secretFingerprint: getSecretFingerprint(),
        };
      } else {
        lastStatus = {
          configured: true,
          connected: true,
          mode: 'supabase',
          urlMasked: maskUrl(targetUrl),
          latencyMs,
          error: null,
          lastCheckedAt: new Date().toISOString(),
          secretFingerprint: getSecretFingerprint(),
        };
      }
    } catch (err) {
      lastStatus = {
        configured: true,
        connected: false,
        mode: 'local-fallback',
        urlMasked: maskUrl(targetUrl),
        latencyMs: Date.now() - started,
        error: err instanceof Error ? err.message : 'Failed to connect to Supabase.',
        lastCheckedAt: new Date().toISOString(),
        secretFingerprint: getSecretFingerprint(),
      };
    }

    return lastStatus;
  }

  async function getTableHealth(): Promise<TableHealthInfo[]> {
    const localCounts: Record<string, number> = {
      players: Object.keys(state.players).length,
      player_owned_slimes: Object.values(state.players).reduce(
        (sum, p) => sum + Object.keys(p.profile.ownedSlimes).length,
        0,
      ),
      player_settings: Object.keys(state.players).length,
      player_quests: Object.values(state.players).reduce(
        (sum, p) => sum + p.profile.quests.length,
        0,
      ),
      player_mail: Object.values(state.players).reduce(
        (sum, p) => sum + p.profile.mail.length,
        0,
      ),
      slime_catalog: state.slimes.length,
      withdrawal_requests: state.withdrawals.length,
      battle_runs: state.battleRuns.length,
      arena_matches: state.arenaMatches.length,
      roulette_spins: state.rouletteSpins.length,
      economy_transactions: state.economyTransactions.length,
      announcements: state.announcements.length,
      quest_templates: state.questTemplates.length,
      promo_codes: state.promoCodes.length,
      promo_redemptions: state.promoRedemptions.length,
      mail_templates: state.mailTemplates.length,
      game_config: 5,
      security_alerts: state.securityAlerts.length,
      wallet_blacklist: state.walletBlacklist.length,
      admin_users: state.adminUsers.length,
      admin_audit_logs: state.auditLogs.length,
    };

    const results: TableHealthInfo[] = [];
    for (const table of SUPABASE_TABLE_NAMES) {
      let supabaseCount: number | null = null;
      if (supabaseClient && lastStatus.connected) {
        try {
          const { count, error } = await supabaseClient
            .from(table)
            .select('*', { count: 'exact', head: true });
          if (!error && typeof count === 'number') {
            supabaseCount = count;
          }
        } catch {
          supabaseCount = null;
        }
      }
      results.push({
        table,
        localCount: localCounts[table] ?? 0,
        supabaseCount,
      });
    }
    return results;
  }

  async function syncLocalToSupabase(): Promise<{
    ok: boolean;
    syncedTables: number;
    error?: string;
  }> {
    const status = await testSupabaseConnection();
    if (!status.connected || !supabaseClient) {
      return {
        ok: false,
        syncedTables: 0,
        error: status.error || 'Supabase is not connected.',
      };
    }

    try {
      for (const rec of Object.values(state.players)) {
        syncPlayerToSupabase(rec);
      }

      if (state.slimes.length > 0) {
        await supabaseClient.from('slime_catalog').upsert(
          state.slimes.map((s) => ({
            id: s.id,
            name: s.name,
            title: s.title,
            element: s.element,
            rarity: s.rarity,
            base_atk: s.baseAtk,
            base_spd: s.baseSpd,
            element_bonus_pct: s.elementBonusPct,
            range_tiles: s.rangeTiles,
            crit_chance: s.critChance,
            crit_damage: s.critDamage,
            projectile_speed: s.projectileSpeed,
            effect_type: s.effectType,
            effect_base_chance_pct: s.effectBaseChancePct,
            effect_chance_per_level_pct: s.effectChancePerLevelPct,
            effect_base_duration_sec: s.effectBaseDurationSec,
            effect_duration_per_level_sec: s.effectDurationPerLevelSec,
            effect_base_targets: s.effectBaseTargets,
            effect_targets_per_level: s.effectTargetsPerLevel,
            gem_price: s.gemPrice,
            is_active: s.isActive,
          })),
        );
      }

      if (state.announcements.length > 0) {
        await supabaseClient.from('announcements').upsert(
          state.announcements.map((a) => ({
            id: a.id,
            title: a.title,
            tag: a.tag,
            date_label: a.date,
            body: a.body,
            pinned: a.pinned,
            is_active: a.isActive,
            created_at: a.createdAt,
          })),
        );
      }

      if (state.questTemplates.length > 0) {
        await supabaseClient.from('quest_templates').upsert(
          state.questTemplates.map((q) => ({
            id: q.id,
            title: q.title,
            description: q.description,
            type: q.type,
            target: q.target,
            reward_type: q.rewardType,
            reward_amount: q.rewardAmount,
            is_active: q.isActive,
            updated_at: q.updatedAt,
          })),
        );
      }

      if (state.promoCodes.length > 0) {
        await supabaseClient.from('promo_codes').upsert(
          state.promoCodes.map((c) => ({
            code: c.code,
            reward_type: c.rewardType,
            reward_amount: c.rewardAmount,
            max_uses: c.maxUses,
            uses_count: c.usesCount,
            expires_at: c.expiresAt,
            is_active: c.isActive,
            created_by: c.createdBy,
            created_at: c.createdAt,
          })),
        );
      }

      await supabaseClient.from('game_config').upsert([
        { key: 'economy', value: state.config.economy, updated_by: 'sync' },
        { key: 'battle', value: state.config.battle, updated_by: 'sync' },
        { key: 'liveops', value: state.config.liveops, updated_by: 'sync' },
        { key: 'feature_flags', value: state.config.featureFlags, updated_by: 'sync' },
        { key: 'security', value: state.config.security, updated_by: 'sync' },
      ]);

      return { ok: true, syncedTables: 6 };
    } catch (err) {
      return {
        ok: false,
        syncedTables: 0,
        error: err instanceof Error ? err.message : 'Sync failed',
      };
    }
  }

  function seedSampleData(actor: string) {
    const sampleWallets = [
      {
        addr: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
        name: 'AegisSlime',
        round: 24,
        kills: 1420,
        merges: 185,
        lp: 2240,
        gems: 1280,
        ori: 31500,
        pass: true,
      },
      {
        addr: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
        name: 'VoltMaster',
        round: 19,
        kills: 910,
        merges: 112,
        lp: 1860,
        gems: 620,
        ori: 14200,
        pass: true,
      },
      {
        addr: '0x90F79bf6EB2c4f870365E785982E1f101E93b906',
        name: 'FrostNova',
        round: 12,
        kills: 410,
        merges: 54,
        lp: 1320,
        gems: 340,
        ori: 4200,
        pass: false,
      },
    ];

    const nowIso = new Date().toISOString();
    const today = nowIso.slice(0, 10);

    for (const s of sampleWallets) {
      const rec = getOrCreatePlayer(s.addr);
      rec.profile = {
        ...rec.profile,
        nickname: s.name,
        bestRound: Math.max(rec.profile.bestRound, s.round),
        totalKills: Math.max(rec.profile.totalKills, s.kills),
        totalBattles: Math.max(rec.profile.totalBattles, 18),
        totalMerges: Math.max(rec.profile.totalMerges, s.merges),
        leaguePoints: s.lp,
        gems: s.gems,
        orichalcum: s.ori,
        orichalcumReady: s.ori,
        hasEarnerPass: s.pass,
        operatorAtkLevel: s.pass ? 3 : 1,
        operatorGoldLevel: s.pass ? 2 : 0,
      };
      rec.updatedAt = nowIso;
      syncPlayerToSupabase(rec);
    }

    if (state.withdrawals.length === 0) {
      state.withdrawals.push(
        {
          id: makeId('wd'),
          walletAddress: sampleWallets[0].addr,
          nickname: 'AegisSlime',
          createdAtDate: today,
          oriAmount: 25000,
          grossUsd: 5,
          feeUsd: 0.25,
          netUsd: 4.75,
          status: 'Queued',
          txHash: null,
          reviewedBy: null,
          reviewNote: null,
          reviewedAt: null,
          createdAt: nowIso,
        },
        {
          id: makeId('wd'),
          walletAddress: sampleWallets[1].addr,
          nickname: 'VoltMaster',
          createdAtDate: today,
          oriAmount: 50000,
          grossUsd: 10,
          feeUsd: 0.5,
          netUsd: 9.5,
          status: 'Paid',
          txHash: '0x9a8f12c40e12d4b8871a19ff0021c9d7e34a1109c72244a1b980e2f1098c3312',
          reviewedBy: 'seed',
          reviewNote: 'Batch #1 settled',
          reviewedAt: nowIso,
          createdAt: nowIso,
        },
      );
    }

    if (state.battleRuns.length === 0) {
      state.battleRuns.push(
        {
          id: makeId('run'),
          walletAddress: sampleWallets[0].addr,
          nickname: 'AegisSlime',
          roundReached: 24,
          kills: 340,
          bossesDefeated: 2,
          orichalcumEarned: 480,
          bonusOrichalcum: 60,
          durationSec: 640,
          antiCheatScore: 99,
          flagged: false,
          flagReason: null,
          createdAt: nowIso,
        },
        {
          id: makeId('run'),
          walletAddress: sampleWallets[2].addr,
          nickname: 'FrostNova',
          roundReached: 45,
          kills: 820,
          bossesDefeated: 4,
          orichalcumEarned: 1950,
          bonusOrichalcum: 300,
          durationSec: 42,
          antiCheatScore: 18,
          flagged: true,
          flagReason: 'Round 45 reached in 42s (impossible wave duration)',
          createdAt: nowIso,
        },
      );
    }

    if (state.securityAlerts.length === 0) {
      state.securityAlerts.push({
        id: makeId('sec'),
        walletAddress: sampleWallets[2].addr,
        severity: 'high',
        category: 'anti_cheat_speed',
        message: 'Battle run cleared 45 rounds in 42 seconds — flagged for review.',
        resolved: false,
        resolutionNote: null,
        resolvedBy: null,
        resolvedAt: null,
        createdAt: nowIso,
      });
    }

    if (state.arenaMatches.length === 0) {
      state.arenaMatches.push({
        id: makeId('arena'),
        walletAddress: sampleWallets[0].addr,
        nickname: 'AegisSlime',
        opponentId: 'opp_4',
        opponentName: 'VoltSovereign',
        won: true,
        playerScore: 1480,
        opponentScore: 1290,
        pointsDelta: 35,
        orichalcumReward: 80,
        createdAt: nowIso,
      });
    }

    if (state.adminUsers.length === 0) {
      state.adminUsers.push({
        walletAddress: sampleWallets[0].addr,
        label: 'Lead Game Master',
        role: 'superadmin',
        isActive: true,
        createdAt: nowIso,
      });
    }

    saveToDisk();
    appendAuditLog({
      featureId: 85,
      action: 'database.seed_sample_data',
      actor,
      details: { players: sampleWallets.length },
    });
  }

  function runIntegrityCheck() {
    const issues: string[] = [];
    const players = Object.values(state.players);
    for (const p of players) {
      if (p.profile.gems < 0) issues.push(`Negative gems on ${p.walletAddress}`);
      if (p.profile.orichalcumReady < 0) issues.push(`Negative Orichalcum on ${p.walletAddress}`);
      if (p.profile.usdBalance < 0) issues.push(`Negative USD on ${p.walletAddress}`);
      if (Object.keys(p.profile.ownedSlimes).length === 0) {
        issues.push(`Player ${p.walletAddress} has 0 owned slimes`);
      }
    }
    const slimeIds = new Set(state.slimes.map((s) => s.id));
    for (const p of players) {
      for (const sid of p.profile.equippedDeckIds) {
        if (!slimeIds.has(sid)) {
          issues.push(`Orphan deck slime "${sid}" on ${p.walletAddress}`);
        }
      }
    }
    return {
      ok: issues.length === 0,
      checkedPlayers: players.length,
      checkedWithdrawals: state.withdrawals.length,
      checkedRuns: state.battleRuns.length,
      issues,
      checkedAt: new Date().toISOString(),
    };
  }

  function safeTablePreview(table: string, limit = 25): unknown[] {
    const cap = Math.max(1, Math.min(100, limit));
    switch (table) {
      case 'players':
        return Object.values(state.players)
          .slice(0, cap)
          .map((p) => ({
            walletAddress: p.walletAddress,
            nickname: p.profile.nickname,
            gems: p.profile.gems,
            orichalcumReady: p.profile.orichalcumReady,
            usdBalance: p.profile.usdBalance,
            bestRound: p.profile.bestRound,
            isBanned: p.isBanned,
          }));
      case 'slime_catalog':
        return state.slimes.slice(0, cap);
      case 'withdrawal_requests':
        return state.withdrawals.slice(0, cap);
      case 'battle_runs':
        return state.battleRuns.slice(0, cap);
      case 'arena_matches':
        return state.arenaMatches.slice(0, cap);
      case 'roulette_spins':
        return state.rouletteSpins.slice(0, cap);
      case 'economy_transactions':
        return state.economyTransactions.slice(0, cap);
      case 'announcements':
        return state.announcements.slice(0, cap);
      case 'quest_templates':
        return state.questTemplates.slice(0, cap);
      case 'promo_codes':
        return state.promoCodes.slice(0, cap);
      case 'promo_redemptions':
        return state.promoRedemptions.slice(0, cap);
      case 'mail_templates':
        return state.mailTemplates.slice(0, cap);
      case 'security_alerts':
        return state.securityAlerts.slice(0, cap);
      case 'wallet_blacklist':
        return state.walletBlacklist.slice(0, cap);
      case 'admin_users':
        return state.adminUsers.slice(0, cap);
      case 'admin_audit_logs':
        return state.auditLogs.slice(0, cap);
      case 'game_config':
        return Object.entries(state.config).map(([key, value]) => ({ key, value }));
      default:
        return [];
    }
  }

  return {
    getState: () => state,
    setState: (next: LocalDbSchema) => {
      state = next;
      saveToDisk();
    },
    saveToDisk,
    makeId,
    appendAuditLog,
    recordEconomyTx,
    recordBattleRun,
    recordRouletteSpin,
    getOrCreatePlayer,
    ensurePlayerLoaded,
    hydrateAllPlayersFromSupabase,
    syncConfigToSupabase,
    syncHiddenLeaderboardToSupabase,
    upsertPlayerProfileFromClient,
    syncPlayerToSupabase,
    syncWithdrawalToSupabase,
    testSupabaseConnection,
    getLastStatus: () => ({
      ...lastStatus,
      secretFingerprint: getSecretFingerprint(),
    }),
    getTableHealth,
    syncLocalToSupabase,
    seedSampleData,
    runIntegrityCheck,
    safeTablePreview,
    isWalletBlacklisted: (address: string) =>
      state.walletBlacklist.some(
        (b) => b.walletAddress.toLowerCase() === address.toLowerCase(),
      ),
    isTxHashUsedInSupabase: async (txHash: string): Promise<boolean> => {
      if (!supabaseClient) return false;
      try {
        const { data } = await supabaseClient
          .from('economy_transactions')
          .select('id')
          .ilike('reference_id', txHash)
          .limit(1);
        return Array.isArray(data) && data.length > 0;
      } catch {
        return false;
      }
    },
    setPlayerUsernameOnce: async (
      walletAddress: string,
      desiredUsername: string,
    ): Promise<{ ok: boolean; status?: number; error?: string; profile?: PlayerProfile }> => {
      const existing = getOrCreatePlayer(walletAddress);
      if (existing.isBanned) {
        return {
          ok: false,
          status: 403,
          error: existing.banReason || 'Account is suspended by administrator.',
        };
      }
      if (hasLockedUsername(existing.profile.nickname)) {
        return {
          ok: false,
          status: 409,
          error: 'Username has already been set and cannot be changed.',
        };
      }
      const check = validateUsername(desiredUsername);
      if (!check.ok) {
        return { ok: false, status: 400, error: check.error };
      }

      const lowerDesired = check.username.toLowerCase();
      const addrLower = existing.walletAddress.toLowerCase();
      for (const p of Object.values(state.players)) {
        if (p.walletAddress.toLowerCase() === addrLower) continue;
        if ((p.profile.nickname ?? '').trim().toLowerCase() === lowerDesired) {
          return {
            ok: false,
            status: 409,
            error: 'This username is already taken. Choose another.',
          };
        }
      }

      if (supabaseClient) {
        try {
          const { data } = await supabaseClient
            .from('players')
            .select('wallet_address')
            .ilike('nickname', check.username)
            .neq('wallet_address', existing.walletAddress)
            .limit(1);
          if (Array.isArray(data) && data.length > 0) {
            return {
              ok: false,
              status: 409,
              error: 'This username is already taken. Choose another.',
            };
          }
        } catch {
          // Ignore transient Supabase lookup error and fall back to local check
        }
      }

      const nowIso = new Date().toISOString();
      existing.profile = {
        ...existing.profile,
        nickname: check.username,
      };
      existing.lastSeenAt = nowIso;
      existing.updatedAt = nowIso;
      saveToDisk();
      await syncPlayerToSupabase(existing);
      return { ok: true, profile: existing.profile };
    },
    isAdminWallet: (address: string) => {
      const treasuryWallet = (
        process.env.TREASURY_WALLET_ADDRESS?.trim() || TREASURY_WALLET_ADDRESS
      ).toLowerCase();
      if (address.toLowerCase() === treasuryWallet) return true;
      const envWallets = (process.env.ADMIN_WALLETS ?? '')
        .split(',')
        .map((w) => w.trim().toLowerCase())
        .filter(Boolean);
      if (envWallets.includes(address.toLowerCase())) return true;
      return state.adminUsers.some(
        (u) => u.isActive && u.walletAddress.toLowerCase() === address.toLowerCase(),
      );
    },
    getReferralStatus: async (walletAddress: string) => {
      const rec = await ensurePlayerLoaded(walletAddress);
      if (!rec.profile.referralCode) {
        rec.profile.referralCode = generateReferralCodeFromWallet(rec.walletAddress);
        saveToDisk();
        await syncPlayerToSupabase(rec);
      }
      const code = rec.profile.referralCode;
      let referredByCode = rec.profile.referredByCode ?? null;
      let referredByNickname = rec.profile.referredByNickname ?? null;

      if (rec.referredByWallet && (!referredByCode || !referredByNickname)) {
        const refRec = await ensurePlayerLoaded(rec.referredByWallet);
        referredByCode = refRec.profile.referralCode ?? null;
        referredByNickname = refRec.profile.nickname ?? null;
        rec.profile.referredByCode = referredByCode ?? undefined;
        rec.profile.referredByNickname = referredByNickname ?? undefined;
      }

      const localRows = (state.referralRedemptions ?? [])
        .filter((r) => r.referrerWallet.toLowerCase() === rec.walletAddress.toLowerCase())
        .map((r) => {
          const referee = state.players[r.refereeWallet.toLowerCase()];
          return {
            id: r.id,
            refereeNickname: referee?.profile.nickname ?? 'Guardian',
            refereeWallet: r.refereeWallet,
            rewardGems: r.referrerRewardGems,
            createdAt: r.createdAt,
          };
        });

      let referrals = localRows;
      if (supabaseClient) {
        try {
          const { data } = await supabaseClient
            .from('referral_redemptions')
            .select('id, referee_wallet, referrer_reward_gems, created_at')
            .ilike('referrer_wallet', rec.walletAddress)
            .order('created_at', { ascending: false })
            .limit(25);
          if (Array.isArray(data) && data.length > 0) {
            referrals = await Promise.all(
              data.map(async (row) => {
                const w = String((row as Record<string, unknown>).referee_wallet ?? '');
                const known = state.players[w.toLowerCase()];
                let nick = known?.profile.nickname;
                if (!nick && w) {
                  try {
                    const loaded = await ensurePlayerLoaded(w);
                    nick = loaded.profile.nickname;
                  } catch {
                    nick = 'Guardian';
                  }
                }
                return {
                  id: String((row as Record<string, unknown>).id ?? ''),
                  refereeNickname: nick || 'Guardian',
                  refereeWallet: w,
                  rewardGems: Number((row as Record<string, unknown>).referrer_reward_gems ?? REFERRAL_REFERRER_GEMS),
                  createdAt: String((row as Record<string, unknown>).created_at ?? new Date().toISOString()),
                };
              }),
            );
          }
        } catch {
          // Keep local list on transient error
        }
      }

      return {
        referralCode: code,
        hasEarnerPass: rec.profile.hasEarnerPass,
        referredByCode,
        referredByNickname,
        referralCount: rec.profile.referralCount ?? referrals.length,
        referralGemsEarned: rec.profile.referralGemsEarned ?? 0,
        referrerRewardGems: REFERRAL_REFERRER_GEMS,
        refereeRewardGems: REFERRAL_REFEREE_GEMS,
        referrals,
      };
    },
    activateReferralCode: async (
      walletAddress: string,
      rawCode: string,
    ): Promise<{
      ok: boolean;
      status?: number;
      error?: string;
      profile?: PlayerProfile;
      referrerNickname?: string;
      referredByCode?: string;
    }> => {
      const player = await ensurePlayerLoaded(walletAddress, true);
      if (player.isBanned) {
        return {
          ok: false,
          status: 403,
          error: player.banReason || 'Account is suspended by administrator.',
        };
      }
      if (!player.profile.hasEarnerPass) {
        return {
          ok: false,
          status: 403,
          error: 'Active SlimePass is required to activate a referral code.',
        };
      }
      if (player.referredByWallet || player.profile.referredByCode) {
        return {
          ok: false,
          status: 409,
          error: 'You have already activated a referral code.',
        };
      }

      const code = normalizeReferralCode(rawCode);
      if (!isValidReferralCodeFormat(code)) {
        return {
          ok: false,
          status: 400,
          error: 'Invalid referral code format.',
        };
      }

      let referrer: PlayerRecord | undefined = Object.values(state.players).find(
        (p) => (p.profile.referralCode ?? '').toUpperCase() === code,
      );

      if (!referrer && supabaseClient) {
        try {
          const { data } = await supabaseClient
            .from('players')
            .select('wallet_address')
            .ilike('referral_code', code)
            .limit(1)
            .maybeSingle();
          const refAddr = (data as Record<string, unknown> | null)?.wallet_address;
          if (typeof refAddr === 'string' && refAddr) {
            referrer = await ensurePlayerLoaded(refAddr, true);
          }
        } catch {
          // Ignore transient lookup error
        }
      }

      if (!referrer) {
        return {
          ok: false,
          status: 404,
          error: 'Referral code not found.',
        };
      }

      if (referrer.walletAddress.toLowerCase() === player.walletAddress.toLowerCase()) {
        return {
          ok: false,
          status: 400,
          error: 'You cannot use your own referral code.',
        };
      }

      if (
        referrer.isBanned ||
        state.walletBlacklist.some(
          (b) => b.walletAddress.toLowerCase() === referrer.walletAddress.toLowerCase(),
        )
      ) {
        return {
          ok: false,
          status: 403,
          error: 'This referral code is currently unavailable.',
        };
      }

      if (!referrer.profile.hasEarnerPass) {
        return {
          ok: false,
          status: 403,
          error: 'Referrer must have an active SlimePass for their code to be used.',
        };
      }

      const nowIso = new Date().toISOString();
      const dateLabel = nowIso.slice(0, 10);
      const redemptionId = makeId('ref');
      const refCode = referrer.profile.referralCode || code;

      player.referredByWallet = referrer.walletAddress;
      player.profile = {
        ...player.profile,
        referredByCode: refCode,
        referredByNickname: referrer.profile.nickname,
        mail: [
          {
            id: makeId('mail'),
            title: 'Referral Welcome Bonus',
            sender: 'Castle Council',
            body: `You activated referral code ${refCode} (${referrer.profile.nickname}). Claim your ${REFERRAL_REFEREE_GEMS} Gems welcome gift!`,
            date: dateLabel,
            rewardType: 'gems',
            rewardAmount: REFERRAL_REFEREE_GEMS,
            claimed: false,
          },
          ...player.profile.mail,
        ],
      };
      player.updatedAt = nowIso;

      referrer.profile = {
        ...referrer.profile,
        referralCount: (referrer.profile.referralCount ?? 0) + 1,
        referralGemsEarned: (referrer.profile.referralGemsEarned ?? 0) + REFERRAL_REFERRER_GEMS,
        mail: [
          {
            id: makeId('mail'),
            title: 'Referral Bonus Earned!',
            sender: 'Castle Council',
            body: `${player.profile.nickname} activated your referral code (${refCode}). Claim your ${REFERRAL_REFERRER_GEMS} Gems reward!`,
            date: dateLabel,
            rewardType: 'gems',
            rewardAmount: REFERRAL_REFERRER_GEMS,
            claimed: false,
          },
          ...referrer.profile.mail,
        ],
      };
      referrer.updatedAt = nowIso;

      state.referralRedemptions = [
        {
          id: redemptionId,
          referrerWallet: referrer.walletAddress,
          refereeWallet: player.walletAddress,
          referralCode: refCode,
          referrerRewardGems: REFERRAL_REFERRER_GEMS,
          refereeRewardGems: REFERRAL_REFEREE_GEMS,
          createdAt: nowIso,
        },
        ...(state.referralRedemptions ?? []),
      ].slice(0, 1000);

      saveToDisk();

      if (supabaseClient) {
        try {
          await supabaseClient.from('referral_redemptions').insert({
            id: redemptionId,
            referrer_wallet: referrer.walletAddress,
            referee_wallet: player.walletAddress,
            referral_code: refCode,
            referrer_reward_gems: REFERRAL_REFERRER_GEMS,
            referee_reward_gems: REFERRAL_REFEREE_GEMS,
            created_at: nowIso,
          });
        } catch {
          // Non-fatal; local state still has redemption
        }
      }

      await Promise.all([
        syncPlayerToSupabase(player),
        syncPlayerToSupabase(referrer),
      ]);

      recordEconomyTx({
        walletAddress: player.walletAddress,
        currency: 'gems',
        delta: REFERRAL_REFEREE_GEMS,
        balanceAfter: player.profile.gems,
        txType: 'referral_welcome_mail',
        referenceId: redemptionId,
        note: `Activated code ${refCode} from ${referrer.profile.nickname} (+${REFERRAL_REFEREE_GEMS} Gems sent to Mail)`,
        actor: player.walletAddress,
      });
      recordEconomyTx({
        walletAddress: referrer.walletAddress,
        currency: 'gems',
        delta: REFERRAL_REFERRER_GEMS,
        balanceAfter: referrer.profile.gems,
        txType: 'referral_bonus_mail',
        referenceId: redemptionId,
        note: `${player.profile.nickname} used code ${refCode} (+${REFERRAL_REFERRER_GEMS} Gems sent to Mail)`,
        actor: player.walletAddress,
      });

      return {
        ok: true,
        profile: player.profile,
        referrerNickname: referrer.profile.nickname,
        referredByCode: refCode,
      };
    },
  };
}

export type DatabaseService = ReturnType<typeof createDatabaseService>;
