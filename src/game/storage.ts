import {
  STARTER_SLIME_IDS,
  TICKET_MAX,
  createDefaultQuests,
  getDateKey,
  processVaultVesting,
  regenerateTickets,
} from './economy';
import { SLIME_MAP } from './slimeCatalog';
import type {
  MailItem,
  OwnedSlimeData,
  PlayerProfile,
  QuestItem,
  VaultBatch,
  WithdrawalRequest,
} from './types';

export const STORAGE_KEY = 'slime_defense_save_v1';

export function getTodayKey(nowMs: number = Date.now()): string {
  return getDateKey(nowMs);
}

export function createDefaultSettings(): PlayerProfile['settings'] {
  return {
    sfxEnabled: true,
    sfxVolume: 85,
    reducedMotion: false,
    showDamageNumbers: true,
    showRangeRing: true,
    defaultBattleSpeed: 1,
    autoSelectSummoned: true,
    autoPauseOnBlur: true,
    lowFxMode: false,
  };
}

export function createInitialProfile(nowMs: number = Date.now()): PlayerProfile {
  const today = getTodayKey(nowMs);
  const ownedSlimes: Record<string, OwnedSlimeData> = Object.fromEntries(
    STARTER_SLIME_IDS.map((id) => [id, { slimeId: id }]),
  );

  return {
    nickname: 'SlimeTamer',
    avatarSlimeId: STARTER_SLIME_IDS[0],
    accountCreatedAtMs: nowMs,
    tickets: 3,
    maxTickets: TICKET_MAX,
    lastTicketUpdateMs: nowMs,
    orichalcum: 120,
    orichalcumReady: 120,
    orichalcumVaultBatches: [],
    dailyUnlockDate: today,
    dailyUnlockedToday: 0,
    hasEarnerPass: false,
    usdBalance: 0,
    withdrawalRequests: [],
    operatorAtkLevel: 0,
    operatorGoldLevel: 0,
    arenaBattlesToday: 0,
    gems: 450,
    bestRound: 1,
    totalKills: 0,
    totalBattles: 0,
    totalMerges: 0,
    leaguePoints: 1050,
    ownedSlimes,
    equippedDeckIds: [...STARTER_SLIME_IDS],
    lastDailyResetDate: today,
    freeRouletteAvailable: true,
    quests: createDefaultQuests(),
    mail: [
      {
        id: 'mail_welcome',
        title: 'Founder Guardian Gift',
        sender: 'Castle Council',
        body: 'Welcome to Slime Defense! Take these bonus Gems to recruit your next Guardian Slime in the Shop.',
        date: 'Today',
        rewardType: 'gems',
        rewardAmount: 100,
        claimed: false,
      },
      {
        id: 'mail_ticket',
        title: 'Daily Patrol Pass',
        sender: 'Gatekeeper',
        body: 'An extra Infinity Ticket for defending the Stone Pen against Dark Slimes.',
        date: 'Today',
        rewardType: 'tickets',
        rewardAmount: 1,
        claimed: false,
      },
    ],
    settings: createDefaultSettings(),
  };
}

export function applyDailyResetIfNeeded(
  profile: PlayerProfile,
  nowMs: number = Date.now(),
): PlayerProfile {
  const today = getTodayKey(nowMs);
  let next = profile;
  if (profile.lastDailyResetDate !== today) {
    next = {
      ...next,
      lastDailyResetDate: today,
      freeRouletteAvailable: true,
      arenaBattlesToday: 0,
      quests: createDefaultQuests(),
    };
  }
  return processVaultVesting(next, nowMs).profile;
}

function countLegacyUnhatchedEggs(raw: Record<string, unknown>): number {
  let count = 0;

  const addEggField = (val: unknown) => {
    if (typeof val === 'number' && Number.isFinite(val)) {
      count += Math.max(0, Math.floor(val));
    } else if (Array.isArray(val)) {
      count += val.length;
    } else if (val && typeof val === 'object') {
      for (const v of Object.values(val as Record<string, unknown>)) {
        if (typeof v === 'number' && Number.isFinite(v)) {
          count += Math.max(0, Math.floor(v));
        }
      }
    }
  };

  addEggField(raw.eggs);
  addEggField(raw.unhatchedEggs);
  addEggField(raw.eggInventory);
  return count;
}

function normalizeVaultBatches(
  raw: Record<string, unknown>,
  today: string,
): { batches: VaultBatch[]; migratedFromLegacyVault: boolean } {
  const sourceArray = Array.isArray(raw.orichalcumVaultBatches)
    ? raw.orichalcumVaultBatches
    : Array.isArray(raw.vaultBatches)
      ? raw.vaultBatches
      : null;

  if (sourceArray) {
    const batches: VaultBatch[] = [];
    for (const entry of sourceArray) {
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as Record<string, unknown>;
      const remaining =
        typeof obj.remainingAmount === 'number' && Number.isFinite(obj.remainingAmount)
          ? Math.max(0, Math.floor(obj.remainingAmount))
          : typeof obj.amount === 'number' && Number.isFinite(obj.amount)
            ? Math.max(0, Math.floor(obj.amount))
            : 0;
      if (remaining <= 0) continue;
      const original =
        typeof obj.originalAmount === 'number' && Number.isFinite(obj.originalAmount)
          ? Math.max(remaining, Math.floor(obj.originalAmount))
          : remaining;
      const dateKey = typeof obj.dateKey === 'string' ? obj.dateKey : today;
      const lastVestedDate =
        typeof obj.lastVestedDate === 'string'
          ? obj.lastVestedDate
          : typeof raw.lastVaultVestingDate === 'string'
            ? raw.lastVaultVestingDate
            : dateKey;
      batches.push({
        dateKey,
        originalAmount: original,
        remainingAmount: remaining,
        lastVestedDate,
      });
    }
    return { batches, migratedFromLegacyVault: Array.isArray(raw.vaultBatches) };
  }

  if (typeof raw.orichalcumVault === 'number' && Number.isFinite(raw.orichalcumVault)) {
    const amt = Math.max(0, Math.floor(raw.orichalcumVault));
    if (amt > 0) {
      const dateKey =
        typeof raw.lastVaultVestingDate === 'string' ? raw.lastVaultVestingDate : today;
      return {
        batches: [
          {
            dateKey,
            originalAmount: amt,
            remainingAmount: amt,
            lastVestedDate: dateKey,
          },
        ],
        migratedFromLegacyVault: true,
      };
    }
  }

  return { batches: [], migratedFromLegacyVault: false };
}

function normalizeWithdrawals(input: unknown, fallbackDate: string): WithdrawalRequest[] {
  if (!Array.isArray(input)) return [];
  const results: WithdrawalRequest[] = [];
  for (let i = 0; i < input.length; i++) {
    const entry = input[i];
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const gross =
      typeof obj.grossUsd === 'number' && Number.isFinite(obj.grossUsd)
        ? obj.grossUsd
        : typeof obj.amountUsd === 'number' && Number.isFinite(obj.amountUsd)
          ? obj.amountUsd
          : 0;
    if (gross <= 0) continue;
    const fee =
      typeof obj.feeUsd === 'number' && Number.isFinite(obj.feeUsd)
        ? obj.feeUsd
        : Number((gross * 0.05).toFixed(2));
    const net =
      typeof obj.netUsd === 'number' && Number.isFinite(obj.netUsd)
        ? obj.netUsd
        : Number((gross - fee).toFixed(2));
    results.push({
      id: typeof obj.id === 'string' ? obj.id : `wd_migrated_${i + 1}`,
      createdAtDate:
        typeof obj.createdAtDate === 'string'
          ? obj.createdAtDate
          : typeof obj.date === 'string'
            ? obj.date
            : fallbackDate,
      grossUsd: gross,
      feeUsd: fee,
      netUsd: net,
      status: 'Queued — Friday batch',
    });
  }
  return results;
}

export function migrateSavedProfile(
  rawInput: unknown,
  nowMs: number = Date.now(),
): { profile: PlayerProfile; didMigrate: boolean } {
  const base = createInitialProfile(nowMs);
  if (!rawInput || typeof rawInput !== 'object') {
    return { profile: base, didMigrate: false };
  }

  const raw = rawInput as Record<string, unknown>;
  const today = getTodayKey(nowMs);
  let didMigrate = false;

  // Legacy Coins -> Gems (100 Coins = 1 Gem)
  let bonusGems = 0;
  if ('coins' in raw) {
    didMigrate = true;
    const rawCoins = typeof raw.coins === 'number' && Number.isFinite(raw.coins) ? raw.coins : 0;
    if (rawCoins > 0) {
      bonusGems += Math.floor(rawCoins / 100);
    }
  }

  // Legacy unhatched eggs -> Gems (100 Gems per egg)
  const legacyEggKeys = ['eggs', 'unhatchedEggs', 'eggInventory'] as const;
  if (legacyEggKeys.some((k) => k in raw)) {
    didMigrate = true;
    const eggCount = countLegacyUnhatchedEggs(raw);
    if (eggCount > 0) {
      bonusGems += eggCount * 100;
    }
  }

  const removedLegacyKeys = ['coins', 'eggs', 'unhatchedEggs', 'eggInventory'];
  if (removedLegacyKeys.some((k) => k in raw)) {
    didMigrate = true;
  }

  // Preserve Vault batches & legacy orichalcumVault; migrate legacy plain `orichalcum` into `orichalcumReady`
  const { batches: vaultBatches, migratedFromLegacyVault } = normalizeVaultBatches(raw, today);
  if (migratedFromLegacyVault || 'orichalcumVault' in raw || 'vaultBatches' in raw) {
    didMigrate = true;
  }

  const readyOrichalcum =
    typeof raw.orichalcumReady === 'number' && Number.isFinite(raw.orichalcumReady)
      ? Math.max(0, Math.floor(raw.orichalcumReady))
      : typeof raw.orichalcum === 'number' && Number.isFinite(raw.orichalcum)
        ? Math.max(0, Math.floor(raw.orichalcum))
        : base.orichalcumReady;

  if (!('orichalcumReady' in raw) && 'orichalcum' in raw) {
    didMigrate = true;
  }

  const baseGems =
    typeof raw.gems === 'number' && Number.isFinite(raw.gems)
      ? Math.max(0, Math.floor(raw.gems))
      : base.gems;

  // Normalize ownedSlimes (drop legacy level/cards)
  const rawOwned =
    raw.ownedSlimes && typeof raw.ownedSlimes === 'object'
      ? (raw.ownedSlimes as Record<string, unknown>)
      : null;
  const normalizedOwned: Record<string, OwnedSlimeData> = {};
  if (rawOwned) {
    for (const [key, entry] of Object.entries(rawOwned)) {
      if (!SLIME_MAP[key]) {
        didMigrate = true;
        continue;
      }
      if (entry && typeof entry === 'object' && ('level' in entry || 'cards' in entry)) {
        didMigrate = true;
      }
      normalizedOwned[key] = { slimeId: key };
    }
  }
  const finalOwned =
    Object.keys(normalizedOwned).length > 0 ? normalizedOwned : base.ownedSlimes;

  const rawDeckInput = Array.isArray(raw.equippedDeckIds) ? raw.equippedDeckIds : [];
  const rawDeck = rawDeckInput.filter(
    (id): id is string => typeof id === 'string' && Boolean(finalOwned[id]),
  );
  if (rawDeck.length !== rawDeckInput.length || rawDeckInput.length > 3) {
    didMigrate = true;
  }
  const finalDeck =
    rawDeck.length > 0 ? rawDeck.slice(0, 3) : Object.keys(finalOwned).slice(0, 3);

  const avatarSlimeId =
    typeof raw.avatarSlimeId === 'string' && SLIME_MAP[raw.avatarSlimeId] && finalOwned[raw.avatarSlimeId]
      ? raw.avatarSlimeId
      : finalDeck[0] ?? base.avatarSlimeId;

  const migrateQuests = (input: unknown): QuestItem[] => {
    if (!Array.isArray(input) || input.length === 0) return base.quests;
    return input.map((q) => {
      const item = q as Record<string, unknown>;
      const isCoins = item.rewardType === 'coins';
      if (isCoins) didMigrate = true;
      const rawReward = typeof item.rewardAmount === 'number' ? item.rewardAmount : 10;
      return {
        ...(item as unknown as QuestItem),
        rewardType: isCoins ? 'orichalcum' : (item.rewardType as QuestItem['rewardType']),
        rewardAmount: isCoins ? Math.max(1, Math.floor(rawReward / 10)) : rawReward,
      };
    });
  };

  const migrateMail = (input: unknown): MailItem[] => {
    if (!Array.isArray(input) || input.length === 0) return base.mail;
    return input.map((m) => {
      const item = m as Record<string, unknown>;
      const isCoins = item.rewardType === 'coins';
      if (isCoins) didMigrate = true;
      const rawReward = typeof item.rewardAmount === 'number' ? item.rewardAmount : undefined;
      return {
        ...(item as unknown as MailItem),
        rewardType: isCoins ? 'orichalcum' : (item.rewardType as MailItem['rewardType']),
        rewardAmount:
          isCoins && typeof rawReward === 'number'
            ? Math.max(1, Math.floor(rawReward / 10))
            : rawReward,
      };
    });
  };

  const rawSettings =
    raw.settings && typeof raw.settings === 'object'
      ? (raw.settings as Partial<PlayerProfile['settings']>)
      : {};

  const migrated: PlayerProfile = {
    nickname: typeof raw.nickname === 'string' && raw.nickname.trim() ? raw.nickname : base.nickname,
    avatarSlimeId,
    accountCreatedAtMs:
      typeof raw.accountCreatedAtMs === 'number' && Number.isFinite(raw.accountCreatedAtMs)
        ? raw.accountCreatedAtMs
        : base.accountCreatedAtMs,
    tickets: typeof raw.tickets === 'number' ? raw.tickets : base.tickets,
    maxTickets: typeof raw.maxTickets === 'number' ? raw.maxTickets : base.maxTickets,
    lastTicketUpdateMs:
      typeof raw.lastTicketUpdateMs === 'number' ? raw.lastTicketUpdateMs : base.lastTicketUpdateMs,
    orichalcum: readyOrichalcum,
    orichalcumReady: readyOrichalcum,
    orichalcumVaultBatches: vaultBatches,
    dailyUnlockDate:
      typeof raw.dailyUnlockDate === 'string' ? raw.dailyUnlockDate : today,
    dailyUnlockedToday:
      typeof raw.dailyUnlockedToday === 'number' && Number.isFinite(raw.dailyUnlockedToday)
        ? Math.max(0, Math.floor(raw.dailyUnlockedToday))
        : 0,
    hasEarnerPass: typeof raw.hasEarnerPass === 'boolean' ? raw.hasEarnerPass : false,
    usdBalance:
      typeof raw.usdBalance === 'number' && Number.isFinite(raw.usdBalance)
        ? Math.max(0, Number(raw.usdBalance.toFixed(2)))
        : 0,
    withdrawalRequests: normalizeWithdrawals(raw.withdrawalRequests, today),
    operatorAtkLevel:
      typeof raw.operatorAtkLevel === 'number' && Number.isFinite(raw.operatorAtkLevel)
        ? Math.max(0, Math.min(5, Math.floor(raw.operatorAtkLevel)))
        : 0,
    operatorGoldLevel:
      typeof raw.operatorGoldLevel === 'number' && Number.isFinite(raw.operatorGoldLevel)
        ? Math.max(0, Math.min(5, Math.floor(raw.operatorGoldLevel)))
        : 0,
    arenaBattlesToday:
      typeof raw.arenaBattlesToday === 'number' && Number.isFinite(raw.arenaBattlesToday)
        ? Math.max(0, Math.floor(raw.arenaBattlesToday))
        : 0,
    gems: baseGems + bonusGems,
    bestRound: typeof raw.bestRound === 'number' ? raw.bestRound : base.bestRound,
    totalKills: typeof raw.totalKills === 'number' ? raw.totalKills : base.totalKills,
    totalBattles: typeof raw.totalBattles === 'number' ? raw.totalBattles : base.totalBattles,
    totalMerges: typeof raw.totalMerges === 'number' ? raw.totalMerges : base.totalMerges,
    leaguePoints: typeof raw.leaguePoints === 'number' ? raw.leaguePoints : base.leaguePoints,
    ownedSlimes: finalOwned,
    equippedDeckIds: finalDeck,
    lastDailyResetDate:
      typeof raw.lastDailyResetDate === 'string' ? raw.lastDailyResetDate : base.lastDailyResetDate,
    freeRouletteAvailable:
      typeof raw.freeRouletteAvailable === 'boolean'
        ? raw.freeRouletteAvailable
        : base.freeRouletteAvailable,
    quests: migrateQuests(raw.quests),
    mail: migrateMail(raw.mail),
    settings: {
      sfxEnabled:
        typeof rawSettings.sfxEnabled === 'boolean'
          ? rawSettings.sfxEnabled
          : base.settings.sfxEnabled,
      sfxVolume:
        typeof rawSettings.sfxVolume === 'number' && Number.isFinite(rawSettings.sfxVolume)
          ? Math.max(0, Math.min(100, Math.round(rawSettings.sfxVolume)))
          : base.settings.sfxVolume,
      reducedMotion:
        typeof rawSettings.reducedMotion === 'boolean'
          ? rawSettings.reducedMotion
          : base.settings.reducedMotion,
      showDamageNumbers:
        typeof rawSettings.showDamageNumbers === 'boolean'
          ? rawSettings.showDamageNumbers
          : base.settings.showDamageNumbers,
      showRangeRing:
        typeof rawSettings.showRangeRing === 'boolean'
          ? rawSettings.showRangeRing
          : base.settings.showRangeRing,
      defaultBattleSpeed: rawSettings.defaultBattleSpeed === 2 ? 2 : 1,
      autoSelectSummoned:
        typeof rawSettings.autoSelectSummoned === 'boolean'
          ? rawSettings.autoSelectSummoned
          : base.settings.autoSelectSummoned,
      autoPauseOnBlur:
        typeof rawSettings.autoPauseOnBlur === 'boolean'
          ? rawSettings.autoPauseOnBlur
          : base.settings.autoPauseOnBlur,
      lowFxMode:
        typeof rawSettings.lowFxMode === 'boolean'
          ? rawSettings.lowFxMode
          : base.settings.lowFxMode,
    },
  };

  return { profile: migrated, didMigrate };
}

export function loadProfile(nowMs: number = Date.now()): PlayerProfile {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProfile(nowMs);
    const parsed = JSON.parse(raw) as unknown;
    const { profile: migrated, didMigrate } = migrateSavedProfile(parsed, nowMs);
    const readyProfile = regenerateTickets(applyDailyResetIfNeeded(migrated, nowMs), nowMs);
    if (didMigrate) {
      saveProfile(readyProfile);
    }
    return readyProfile;
  } catch {
    return createInitialProfile(nowMs);
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}
