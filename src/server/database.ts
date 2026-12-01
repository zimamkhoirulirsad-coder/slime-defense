import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import fs from 'node:fs';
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
  WITHDRAW_FEE_RATE,
  createDefaultQuests,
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
  config: GameConfigState;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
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
        'Server sedang dalam pemeliharaan berkala. Silakan coba beberapa saat lagi.',
      lobbyBanner: '',
      goldMultiplier: 1,
      orichalcumMultiplier: 1,
      xpMultiplier: 1,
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
    mailTemplates: [
      {
        id: 'tpl_maintenance',
        name: 'Maintenance Compensation',
        title: 'Bastion Maintenance Gift',
        sender: 'Castle Council',
        body: 'Thank you for your patience during scheduled maintenance. Enjoy these bonus Gems & Orichalcum!',
        rewardType: 'gems',
        rewardAmount: 100,
        createdAt: nowIso,
      },
      {
        id: 'tpl_weekend',
        name: 'Weekend Patrol Ticket',
        title: 'Weekend Infinity Pass',
        sender: 'Gatekeeper',
        body: 'Special weekend patrol bonus: 2 Infinity Tickets added to your mail!',
        rewardType: 'tickets',
        rewardAmount: 2,
        createdAt: nowIso,
      },
    ],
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
    error: supabaseClient ? null : 'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di .env',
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
      return {
        ...base,
        ...parsed,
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

  function syncPlayerToSupabase(rec: PlayerRecord) {
    if (!supabaseClient) return;
    const p = rec.profile;
    void supabaseClient.from('players').upsert({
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
      is_banned: rec.isBanned,
      ban_reason: rec.banReason,
      banned_at: rec.bannedAt,
      role: rec.role,
      admin_notes: rec.adminNotes,
      last_seen_at: rec.lastSeenAt,
      created_at: rec.createdAt,
      updated_at: rec.updatedAt,
    });

    const ownedRows = Object.keys(p.ownedSlimes).map((slimeId) => ({
      wallet_address: rec.walletAddress,
      slime_id: slimeId,
    }));
    if (ownedRows.length > 0) {
      void supabaseClient.from('player_owned_slimes').upsert(ownedRows);
    }

    void supabaseClient.from('player_settings').upsert({
      wallet_address: rec.walletAddress,
      sfx_enabled: p.settings.sfxEnabled,
      sfx_volume: p.settings.sfxVolume,
      show_damage_numbers: p.settings.showDamageNumbers,
      show_range_ring: p.settings.showRangeRing,
      default_battle_speed: p.settings.defaultBattleSpeed,
      low_fx_mode: p.settings.lowFxMode,
    });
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
    const key = walletAddress.toLowerCase();
    const existing = getOrCreatePlayer(walletAddress, incomingProfile);
    if (existing.isBanned) {
      return {
        record: existing,
        blockedReason: existing.banReason || 'Account is suspended by administrator.',
      };
    }

    const { profile: migrated } = migrateSavedProfile(incomingProfile);
    const prevWithdrawals = existing.profile.withdrawalRequests;

    // Detect newly submitted withdrawal requests from client Exchange screen
    for (const wd of migrated.withdrawalRequests) {
      if (!state.withdrawals.some((w) => w.id === wd.id)) {
        const oriAmount = Math.round(wd.grossUsd * state.config.economy.oriPerUsd);
        const newWd: WithdrawalRecord = {
          id: wd.id,
          walletAddress,
          nickname: migrated.nickname,
          createdAtDate: wd.createdAtDate,
          oriAmount,
          grossUsd: wd.grossUsd,
          feeUsd: wd.feeUsd,
          netUsd: wd.netUsd,
          status: 'Queued — Friday batch',
          txHash: null,
          reviewedBy: null,
          reviewNote: null,
          reviewedAt: null,
          createdAt: new Date().toISOString(),
        };
        state.withdrawals.unshift(newWd);
        recordEconomyTx({
          walletAddress,
          currency: 'usd',
          delta: wd.netUsd,
          balanceAfter: migrated.usdBalance,
          txType: 'withdrawal_request',
          referenceId: wd.id,
          note: `Requested $${wd.netUsd} net ($${wd.grossUsd} gross)`,
          actor: walletAddress,
        });
        if (supabaseClient) {
          void supabaseClient.from('withdrawal_requests').upsert({
            id: newWd.id,
            wallet_address: newWd.walletAddress,
            created_at_date: newWd.createdAtDate,
            ori_amount: newWd.oriAmount,
            gross_usd: newWd.grossUsd,
            fee_usd: newWd.feeUsd,
            net_usd: newWd.netUsd,
            status: newWd.status,
            created_at: newWd.createdAt,
          });
        }
      }
    }

    // Preserve admin-authoritative withdrawal statuses on synced profile if present
    const syncedWithdrawals = migrated.withdrawalRequests.map((wd) => {
      const serverWd = state.withdrawals.find((s) => s.id === wd.id);
      if (serverWd && serverWd.status === 'Queued — Friday batch') {
        return wd;
      }
      const prevMatch = prevWithdrawals.find((p) => p.id === wd.id);
      return prevMatch ?? wd;
    });

    const nowIso = new Date().toISOString();
    existing.profile = {
      ...migrated,
      walletAddress,
      withdrawalRequests: syncedWithdrawals,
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
        error: 'Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY yang valid terlebih dahulu.',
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
          error: `${error.message} (pastikan SQL schema 001_initial_schema.sql sudah dijalankan di Supabase)`,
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
        error: status.error || 'Supabase belum terkoneksi.',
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
          status: 'Queued — Friday batch',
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
          reviewNote: 'Friday batch #1 settled',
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
    getOrCreatePlayer,
    upsertPlayerProfileFromClient,
    syncPlayerToSupabase,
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
    isAdminWallet: (address: string) => {
      const envWallets = (process.env.ADMIN_WALLETS ?? '')
        .split(',')
        .map((w) => w.trim().toLowerCase())
        .filter(Boolean);
      if (envWallets.includes(address.toLowerCase())) return true;
      return state.adminUsers.some(
        (u) => u.isActive && u.walletAddress.toLowerCase() === address.toLowerCase(),
      );
    },
  };
}

export type DatabaseService = ReturnType<typeof createDatabaseService>;
