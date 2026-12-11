import {
  STARTER_SLIME_IDS,
  TICKET_MAX,
  createDefaultQuests,
  getDateKey,
  regenerateTickets,
} from './economy';
import { SLIME_MAP } from './slimeCatalog';
import type {
  MailItem,
  OwnedSlimeData,
  PlayerProfile,
  QuestItem,
  WithdrawalRequest,
} from './types';

export const STORAGE_KEY = 'slime_defense_save_v1';

export function getWalletStorageKey(walletAddress?: string): string {
  if (!walletAddress) return STORAGE_KEY;
  return `${STORAGE_KEY}_${walletAddress.toLowerCase()}`;
}

export function getTodayKey(nowMs: number = Date.now()): string {
  return getDateKey(nowMs);
}

export function createDefaultSettings(): PlayerProfile['settings'] {
  return {
    sfxEnabled: true,
    sfxVolume: 85,
    bgmEnabled: true,
    bgmVolume: 65,
    showDamageNumbers: true,
    showRangeRing: true,
    defaultBattleSpeed: 1,
    lowFxMode: false,
  };
}

export function createInitialProfile(nowMs: number = Date.now()): PlayerProfile {
  const today = getTodayKey(nowMs);
  const ownedSlimes: Record<string, OwnedSlimeData> = Object.fromEntries(
    STARTER_SLIME_IDS.map((id) => [id, { slimeId: id }]),
  );

  return {
    nickname: '',
    avatarSlimeId: STARTER_SLIME_IDS[0],
    accountCreatedAtMs: nowMs,
    tickets: 3,
    maxTickets: TICKET_MAX,
    lastTicketUpdateMs: nowMs,
    orichalcum: 0,
    orichalcumReady: 0,
    hasEarnerPass: false,
    usdBalance: 0,
    withdrawalRequests: [],
    operatorAtkLevel: 0,
    operatorGoldLevel: 0,
    arenaBattlesToday: 0,
    gems: 0,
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
    mail: [],
    settings: createDefaultSettings(),
  };
}

export function applyDailyResetIfNeeded(
  profile: PlayerProfile,
  nowMs: number = Date.now(),
): PlayerProfile {
  const today = getTodayKey(nowMs);
  if (profile.lastDailyResetDate !== today) {
    return {
      ...profile,
      lastDailyResetDate: today,
      freeRouletteAvailable: true,
      arenaBattlesToday: 0,
      quests: createDefaultQuests(),
    };
  }
  return profile;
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

function extractLegacyVaultOrichalcum(raw: Record<string, unknown>): {
  legacyVaultAmount: number;
  hadVaultFields: boolean;
} {
  let amount = 0;
  const hadVaultFields =
    'orichalcumVaultBatches' in raw ||
    'vaultBatches' in raw ||
    'orichalcumVault' in raw ||
    'dailyUnlockDate' in raw ||
    'dailyUnlockedToday' in raw;

  const sourceArray = Array.isArray(raw.orichalcumVaultBatches)
    ? raw.orichalcumVaultBatches
    : Array.isArray(raw.vaultBatches)
      ? raw.vaultBatches
      : null;

  if (sourceArray) {
    for (const entry of sourceArray) {
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as Record<string, unknown>;
      const remaining =
        typeof obj.remainingAmount === 'number' && Number.isFinite(obj.remainingAmount)
          ? Math.max(0, Math.floor(obj.remainingAmount))
          : typeof obj.amount === 'number' && Number.isFinite(obj.amount)
            ? Math.max(0, Math.floor(obj.amount))
            : 0;
      amount += remaining;
    }
  } else if (typeof raw.orichalcumVault === 'number' && Number.isFinite(raw.orichalcumVault)) {
    amount += Math.max(0, Math.floor(raw.orichalcumVault));
  }

  return { legacyVaultAmount: amount, hadVaultFields };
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
      status:
        obj.status === 'Processing' || obj.status === 'Paid' || obj.status === 'Rejected'
          ? obj.status
          : 'Queued',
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

  // Fold any legacy Harvest Vault amounts directly into Ready Orichalcum
  const { legacyVaultAmount, hadVaultFields } = extractLegacyVaultOrichalcum(raw);
  if (hadVaultFields) {
    didMigrate = true;
  }

  const baseReadyOrichalcum =
    typeof raw.orichalcumReady === 'number' && Number.isFinite(raw.orichalcumReady)
      ? Math.max(0, Math.floor(raw.orichalcumReady))
      : typeof raw.orichalcum === 'number' && Number.isFinite(raw.orichalcum)
        ? Math.max(0, Math.floor(raw.orichalcum))
        : base.orichalcumReady;

  const readyOrichalcum = baseReadyOrichalcum + legacyVaultAmount;

  if (!('orichalcumReady' in raw) && 'orichalcum' in raw) {
    didMigrate = true;
  }

  const baseGems =
    typeof raw.gems === 'number' && Number.isFinite(raw.gems)
      ? Math.max(0, Math.floor(raw.gems))
      : base.gems;

  // Normalize ownedSlimes while preserving Arena upgrade level & duplicate shards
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
      const obj = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : null;
      const isStarter = (STARTER_SLIME_IDS as readonly string[]).includes(key);
      const rawLv = obj && typeof obj.level === 'number' && Number.isFinite(obj.level) ? Math.floor(obj.level) : 1;
      const rawDups =
        obj && typeof obj.duplicates === 'number' && Number.isFinite(obj.duplicates)
          ? Math.max(0, Math.floor(obj.duplicates))
          : 0;
      const cleanLevel = isStarter ? 1 : Math.max(1, Math.min(10, rawLv));
      const cleanDups = isStarter ? 0 : rawDups;
      normalizedOwned[key] = {
        slimeId: key,
        ...(cleanLevel > 1 ? { level: cleanLevel } : {}),
        ...(cleanDups > 0 ? { duplicates: cleanDups } : {}),
      };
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
    const filtered = input.filter((q) => {
      const item = q as Record<string, unknown>;
      return item?.type !== 'arena' && item?.id !== 'q_arena';
    });
    if (filtered.length === 0) return base.quests;
    return filtered.map((q) => {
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

  const LEGACY_DEFAULT_MAIL_IDS = new Set(['mail_welcome', 'mail_ticket']);

  const migrateMail = (input: unknown): MailItem[] => {
    if (!Array.isArray(input) || input.length === 0) return base.mail;
    const filtered = input.filter((m) => {
      const id = (m as Record<string, unknown>)?.id;
      if (typeof id === 'string' && LEGACY_DEFAULT_MAIL_IDS.has(id)) {
        didMigrate = true;
        return false;
      }
      return true;
    });
    return filtered.map((m) => {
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

  const hasEarnerPass = typeof raw.hasEarnerPass === 'boolean' ? raw.hasEarnerPass : false;

  const migrated: PlayerProfile = {
    walletAddress:
      typeof raw.walletAddress === 'string' && raw.walletAddress.trim()
        ? raw.walletAddress.trim()
        : undefined,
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
    hasEarnerPass,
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
    guildId:
      raw.guildId === 'ember' || raw.guildId === 'glacial' || raw.guildId === 'astral'
        ? raw.guildId
        : undefined,
    lastGuildClaimDate:
      typeof raw.lastGuildClaimDate === 'string' ? raw.lastGuildClaimDate : undefined,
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
      bgmEnabled:
        typeof rawSettings.bgmEnabled === 'boolean'
          ? rawSettings.bgmEnabled
          : (base.settings.bgmEnabled ?? true),
      bgmVolume:
        typeof rawSettings.bgmVolume === 'number' && Number.isFinite(rawSettings.bgmVolume)
          ? Math.max(0, Math.min(100, Math.round(rawSettings.bgmVolume)))
          : (base.settings.bgmVolume ?? 65),
      showDamageNumbers:
        typeof rawSettings.showDamageNumbers === 'boolean'
          ? rawSettings.showDamageNumbers
          : base.settings.showDamageNumbers,
      showRangeRing:
        typeof rawSettings.showRangeRing === 'boolean'
          ? rawSettings.showRangeRing
          : base.settings.showRangeRing,
      defaultBattleSpeed:
        hasEarnerPass && rawSettings.defaultBattleSpeed === 2 ? 2 : 1,
      lowFxMode:
        typeof rawSettings.lowFxMode === 'boolean'
          ? rawSettings.lowFxMode
          : base.settings.lowFxMode,
    },
  };

  return { profile: migrated, didMigrate };
}

export function loadProfile(nowMs: number = Date.now(), walletAddress?: string): PlayerProfile {
  try {
    const key = getWalletStorageKey(walletAddress);
    const raw =
      window.localStorage.getItem(key) ??
      (walletAddress ? window.localStorage.getItem(STORAGE_KEY) : null);
    if (!raw) {
      const fresh = createInitialProfile(nowMs);
      return walletAddress ? { ...fresh, walletAddress } : fresh;
    }
    const parsed = JSON.parse(raw) as unknown;
    const { profile: migrated, didMigrate } = migrateSavedProfile(parsed, nowMs);
    const withWallet = walletAddress ? { ...migrated, walletAddress } : migrated;
    const readyProfile = regenerateTickets(applyDailyResetIfNeeded(withWallet, nowMs), nowMs);
    if (didMigrate || (walletAddress && !window.localStorage.getItem(key))) {
      saveProfile(readyProfile, walletAddress);
    }
    return readyProfile;
  } catch {
    const fresh = createInitialProfile(nowMs);
    return walletAddress ? { ...fresh, walletAddress } : fresh;
  }
}

export function saveProfile(profile: PlayerProfile, walletAddress?: string): void {
  try {
    const targetWallet = walletAddress ?? profile.walletAddress;
    const key = getWalletStorageKey(targetWallet);
    window.localStorage.setItem(key, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}
