import { RARITY_META, SLIME_MAP } from './slimeCatalog';
import type {
  AnnouncementItem,
  ArenaOpponent,
  LeagueTierName,
  PlayerProfile,
  QuestItem,
  RarityTier,
  VaultBatch,
  WithdrawalRequest,
} from './types';

export const ORI_PER_USD = 10000;
export const MIN_EXCHANGE_USD = 5;
export const MIN_EXCHANGE_ORI = MIN_EXCHANGE_USD * ORI_PER_USD;
export const MIN_WITHDRAW_USD = 5;
export const WITHDRAW_FEE_RATE = 0.05;
export const EARNER_PASS_PRICE_USD = 1;
export const VAULT_VESTING_DAYS = 14;

export const OPERATOR_BUFF_COST_ORI = 2000;
export const OPERATOR_BUFF_MAX_LEVEL = 5;
export const OPERATOR_TICKET_COST_ORI = 500;

export const ARENA_DAILY_LIMIT = 10;

export const TICKET_MAX = 5;
export const TICKET_REGEN_MS = 10 * 60 * 1000; // 10 minutes

export const STARTER_SLIME_IDS = ['cinder_pop', 'aqua_shell', 'sprout_hop'] as const;

export const SLIME_PRICE_BY_RARITY: Record<RarityTier, number> = {
  Common: 50,
  Rare: 120,
  Epic: 300,
  Legendary: 800,
};

export function getSlimeGemPrice(rarity: RarityTier): number {
  return SLIME_PRICE_BY_RARITY[rarity];
}

export function getDateKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseDateKeyToUtcMs(dateKey: string): number {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return NaN;
  }
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
}

export function diffDateKeysDays(earlierKey: string, laterKey: string): number {
  const t1 = parseDateKeyToUtcMs(earlierKey);
  const t2 = parseDateKeyToUtcMs(laterKey);
  if (Number.isNaN(t1) || Number.isNaN(t2)) return 0;
  return Math.max(0, Math.round((t2 - t1) / 86_400_000));
}

export function getAccountAgeDays(accountCreatedAtMs: number, nowMs: number = Date.now()): number {
  const elapsed = Math.max(0, nowMs - accountCreatedAtMs);
  return Math.max(1, Math.floor(elapsed / 86_400_000) + 1);
}

export function getDailyUnlockCap(accountAgeDays: number): number {
  if (accountAgeDays <= 7) return 150;
  if (accountAgeDays <= 30) return 300;
  if (accountAgeDays <= 60) return 500;
  return 800;
}

export function getTotalVaultOrichalcum(profile: Pick<PlayerProfile, 'orichalcumVaultBatches'>): number {
  return profile.orichalcumVaultBatches.reduce((sum, b) => sum + Math.max(0, b.remainingAmount), 0);
}

export function syncReadyOrichalcum(profile: PlayerProfile, readyAmount: number): PlayerProfile {
  const clampedReady = Math.max(0, Math.floor(readyAmount));
  return {
    ...profile,
    orichalcumReady: clampedReady,
    orichalcum: clampedReady,
  };
}

export function creditOrichalcumToVault(
  profile: PlayerProfile,
  amount: number,
  nowMs: number = Date.now(),
): PlayerProfile {
  const add = Math.max(0, Math.floor(amount));
  if (add <= 0) return profile;

  const today = getDateKey(nowMs);
  const existingIdx = profile.orichalcumVaultBatches.findIndex((b) => b.dateKey === today);
  let nextBatches: VaultBatch[];
  if (existingIdx >= 0) {
    nextBatches = profile.orichalcumVaultBatches.map((b, idx) =>
      idx === existingIdx
        ? {
            ...b,
            originalAmount: b.originalAmount + add,
            remainingAmount: b.remainingAmount + add,
            lastVestedDate: today,
          }
        : b,
    );
  } else {
    nextBatches = [
      ...profile.orichalcumVaultBatches,
      {
        dateKey: today,
        originalAmount: add,
        remainingAmount: add,
        lastVestedDate: today,
      },
    ];
  }

  return {
    ...profile,
    orichalcumVaultBatches: nextBatches,
  };
}

export function processVaultVesting(
  profile: PlayerProfile,
  nowMs: number = Date.now(),
): { profile: PlayerProfile; unlockedAmount: number; dailyCap: number } {
  const today = getDateKey(nowMs);
  const ageDays = getAccountAgeDays(profile.accountCreatedAtMs ?? nowMs, nowMs);
  const dailyCap = getDailyUnlockCap(ageDays);
  const dailyUnlockedStart = profile.dailyUnlockDate === today ? profile.dailyUnlockedToday : 0;
  let remainingCap = Math.max(0, dailyCap - dailyUnlockedStart);
  let unlockedAmount = 0;

  const nextBatches: VaultBatch[] = [];
  for (const batch of profile.orichalcumVaultBatches) {
    if (batch.remainingAmount <= 0) continue;
    const daysElapsed = diffDateKeysDays(batch.lastVestedDate, today);
    if (daysElapsed <= 0 || remainingCap <= 0) {
      nextBatches.push({
        ...batch,
        lastVestedDate: daysElapsed > 0 ? today : batch.lastVestedDate,
      });
      continue;
    }

    const dailyTranche =
      batch.originalAmount >= VAULT_VESTING_DAYS
        ? Math.floor(batch.originalAmount / VAULT_VESTING_DAYS)
        : 1;
    const dueAmount = dailyTranche * daysElapsed;
    const unlockNow = Math.min(batch.remainingAmount, dueAmount, remainingCap);
    const nextRemaining = batch.remainingAmount - unlockNow;
    unlockedAmount += unlockNow;
    remainingCap -= unlockNow;

    if (nextRemaining > 0) {
      nextBatches.push({
        ...batch,
        remainingAmount: nextRemaining,
        lastVestedDate: today,
      });
    }
  }

  const nextDailyUnlocked = dailyUnlockedStart + unlockedAmount;
  const nextReady = (profile.orichalcumReady ?? profile.orichalcum ?? 0) + unlockedAmount;

  return {
    unlockedAmount,
    dailyCap,
    profile: {
      ...syncReadyOrichalcum(profile, nextReady),
      orichalcumVaultBatches: nextBatches,
      dailyUnlockDate: today,
      dailyUnlockedToday: nextDailyUnlocked,
    },
  };
}

export function buyEarnerPass(profile: PlayerProfile): {
  profile: PlayerProfile;
  purchased: boolean;
  error?: string;
} {
  if (profile.hasEarnerPass) {
    return { profile, purchased: false, error: 'Earner Pass already active' };
  }
  return {
    purchased: true,
    profile: {
      ...profile,
      hasEarnerPass: true,
    },
  };
}

export function exchangeOrichalcumToUsd(
  profile: PlayerProfile,
  oriAmount: number,
): {
  profile: PlayerProfile;
  exchanged: boolean;
  usdGained: number;
  error?: string;
} {
  if (!profile.hasEarnerPass) {
    return {
      profile,
      exchanged: false,
      usdGained: 0,
      error: `Earner Pass ($${EARNER_PASS_PRICE_USD}) required before exchanging`,
    };
  }
  const cleanOri = Math.floor(oriAmount);
  if (!Number.isFinite(cleanOri) || cleanOri < MIN_EXCHANGE_ORI) {
    return {
      profile,
      exchanged: false,
      usdGained: 0,
      error: `Minimum exchange is $${MIN_EXCHANGE_USD} (${MIN_EXCHANGE_ORI.toLocaleString()} Ready Orichalcum)`,
    };
  }
  if (profile.orichalcumReady < cleanOri) {
    return {
      profile,
      exchanged: false,
      usdGained: 0,
      error: 'Not enough Ready Orichalcum',
    };
  }

  const usdGained = Number((cleanOri / ORI_PER_USD).toFixed(2));
  const nextReady = profile.orichalcumReady - cleanOri;
  return {
    exchanged: true,
    usdGained,
    profile: {
      ...syncReadyOrichalcum(profile, nextReady),
      usdBalance: Number((profile.usdBalance + usdGained).toFixed(2)),
    },
  };
}

export function requestUsdWithdrawal(
  profile: PlayerProfile,
  usdAmount: number,
  nowMs: number = Date.now(),
): {
  profile: PlayerProfile;
  requested: boolean;
  request?: WithdrawalRequest;
  error?: string;
} {
  if (!profile.hasEarnerPass) {
    return {
      profile,
      requested: false,
      error: 'Earner Pass required to withdraw',
    };
  }
  const cleanUsd = Number(usdAmount.toFixed(2));
  if (!Number.isFinite(cleanUsd) || cleanUsd < MIN_WITHDRAW_USD) {
    return {
      profile,
      requested: false,
      error: `Minimum withdrawal is $${MIN_WITHDRAW_USD.toFixed(2)}`,
    };
  }
  if (profile.usdBalance < cleanUsd) {
    return {
      profile,
      requested: false,
      error: 'Insufficient USD balance',
    };
  }

  const feeUsd = Number((cleanUsd * WITHDRAW_FEE_RATE).toFixed(2));
  const netUsd = Number((cleanUsd - feeUsd).toFixed(2));
  const req: WithdrawalRequest = {
    id: `wd_${nowMs}_${profile.withdrawalRequests.length + 1}`,
    createdAtDate: getDateKey(nowMs),
    grossUsd: cleanUsd,
    feeUsd,
    netUsd,
    status: 'Queued — Friday batch',
  };

  return {
    requested: true,
    request: req,
    profile: {
      ...profile,
      usdBalance: Number((profile.usdBalance - cleanUsd).toFixed(2)),
      withdrawalRequests: [req, ...profile.withdrawalRequests],
    },
  };
}

export function buyOperatorAtkBuff(profile: PlayerProfile): {
  profile: PlayerProfile;
  purchased: boolean;
  error?: string;
} {
  if (profile.operatorAtkLevel >= OPERATOR_BUFF_MAX_LEVEL) {
    return { profile, purchased: false, error: 'ATK buff already maxed (5/5)' };
  }
  if (profile.orichalcumReady < OPERATOR_BUFF_COST_ORI) {
    return { profile, purchased: false, error: 'Not enough Ready Orichalcum' };
  }
  return {
    purchased: true,
    profile: {
      ...syncReadyOrichalcum(profile, profile.orichalcumReady - OPERATOR_BUFF_COST_ORI),
      operatorAtkLevel: profile.operatorAtkLevel + 1,
    },
  };
}

export function buyOperatorGoldBuff(profile: PlayerProfile): {
  profile: PlayerProfile;
  purchased: boolean;
  error?: string;
} {
  if (profile.operatorGoldLevel >= OPERATOR_BUFF_MAX_LEVEL) {
    return { profile, purchased: false, error: 'Gold buff already maxed (5/5)' };
  }
  if (profile.orichalcumReady < OPERATOR_BUFF_COST_ORI) {
    return { profile, purchased: false, error: 'Not enough Ready Orichalcum' };
  }
  return {
    purchased: true,
    profile: {
      ...syncReadyOrichalcum(profile, profile.orichalcumReady - OPERATOR_BUFF_COST_ORI),
      operatorGoldLevel: profile.operatorGoldLevel + 1,
    },
  };
}

export function buyOperatorTicket(profile: PlayerProfile): {
  profile: PlayerProfile;
  purchased: boolean;
  error?: string;
} {
  if (profile.orichalcumReady < OPERATOR_TICKET_COST_ORI) {
    return { profile, purchased: false, error: 'Not enough Ready Orichalcum' };
  }
  return {
    purchased: true,
    profile: {
      ...syncReadyOrichalcum(profile, profile.orichalcumReady - OPERATOR_TICKET_COST_ORI),
      tickets: Math.min(profile.maxTickets + 5, profile.tickets + 1),
    },
  };
}

export function regenerateTickets(profile: PlayerProfile, nowMs: number): PlayerProfile {
  if (profile.tickets >= profile.maxTickets) {
    return { ...profile, lastTicketUpdateMs: nowMs };
  }
  const elapsed = Math.max(0, nowMs - profile.lastTicketUpdateMs);
  const gained = Math.floor(elapsed / TICKET_REGEN_MS);
  if (gained <= 0) return profile;

  const nextTickets = Math.min(profile.maxTickets, profile.tickets + gained);
  const remainderMs = nextTickets >= profile.maxTickets ? 0 : elapsed % TICKET_REGEN_MS;
  return {
    ...profile,
    tickets: nextTickets,
    lastTicketUpdateMs: nowMs - remainderMs,
  };
}

export function getNextTicketCountdownSeconds(profile: PlayerProfile, nowMs: number): number {
  if (profile.tickets >= profile.maxTickets) return 0;
  const elapsed = Math.max(0, nowMs - profile.lastTicketUpdateMs);
  const remaining = Math.max(0, TICKET_REGEN_MS - (elapsed % TICKET_REGEN_MS));
  return Math.ceil(remaining / 1000);
}

export function buySlimeFromShop(
  profile: PlayerProfile,
  slimeId: string,
): {
  profile: PlayerProfile;
  purchased: boolean;
  price: number;
  error?: string;
} {
  const slimeDef = SLIME_MAP[slimeId];
  if (!slimeDef) {
    return { profile, purchased: false, price: 0, error: 'Slime not found' };
  }
  if (profile.ownedSlimes[slimeId]) {
    return { profile, purchased: false, price: 0, error: 'Already owned' };
  }

  const price = getSlimeGemPrice(slimeDef.rarity);
  if (profile.gems < price) {
    return { profile, purchased: false, price, error: 'Not enough Gems' };
  }

  const nextOwned = {
    ...profile.ownedSlimes,
    [slimeId]: { slimeId },
  };

  const nextDeck = [...profile.equippedDeckIds];
  if (nextDeck.length < 3 && !nextDeck.includes(slimeId)) {
    nextDeck.push(slimeId);
  }

  return {
    purchased: true,
    price,
    profile: {
      ...profile,
      gems: profile.gems - price,
      ownedSlimes: nextOwned,
      equippedDeckIds: nextDeck,
    },
  };
}

export interface RouletteSlice {
  id: string;
  label: string;
  rewardType: 'orichalcum' | 'gems' | 'tickets';
  amount: number;
  color: string;
  weight: number;
}

export const ROULETTE_SLICES: RouletteSlice[] = [
  { id: 'r1', label: '30 Orichalcum', rewardType: 'orichalcum', amount: 30, color: '#9333ea', weight: 25 },
  { id: 'r2', label: '15 Orichalcum', rewardType: 'orichalcum', amount: 15, color: '#a855f7', weight: 20 },
  { id: 'r3', label: '40 Gems', rewardType: 'gems', amount: 40, color: '#38bdf8', weight: 16 },
  { id: 'r4', label: '80 Orichalcum', rewardType: 'orichalcum', amount: 80, color: '#c084fc', weight: 14 },
  { id: 'r5', label: '40 Orichalcum', rewardType: 'orichalcum', amount: 40, color: '#7e22ce', weight: 10 },
  { id: 'r6', label: '2 Tickets', rewardType: 'tickets', amount: 2, color: '#4ade80', weight: 8 },
  { id: 'r7', label: '150 Gems', rewardType: 'gems', amount: 150, color: '#2563eb', weight: 5 },
  { id: 'r8', label: '120 Orichalcum', rewardType: 'orichalcum', amount: 120, color: '#ec4899', weight: 2 },
];

export function spinRouletteSlice(rng: () => number = Math.random): number {
  const totalWeight = ROULETTE_SLICES.reduce((acc, s) => acc + s.weight, 0);
  let roll = rng() * totalWeight;
  for (let i = 0; i < ROULETTE_SLICES.length; i++) {
    roll -= ROULETTE_SLICES[i].weight;
    if (roll <= 0) return i;
  }
  return 0;
}

export function applyRewardToProfile(
  profile: PlayerProfile,
  rewardType: 'orichalcum' | 'gems' | 'tickets',
  amount: number,
  nowMs: number = Date.now(),
): PlayerProfile {
  switch (rewardType) {
    case 'orichalcum':
      return creditOrichalcumToVault(profile, amount, nowMs);
    case 'gems':
      return { ...profile, gems: profile.gems + amount };
    case 'tickets':
      return { ...profile, tickets: Math.min(profile.maxTickets + 5, profile.tickets + amount) };
  }
}

export function getPlayerSquadPower(profile: PlayerProfile): number {
  const opAtkMult = 1 + (profile.operatorAtkLevel ?? 0) * 0.05;
  return profile.equippedDeckIds.reduce((sum, id) => {
    const def = SLIME_MAP[id];
    const owned = profile.ownedSlimes[id];
    if (!def || !owned) return sum;
    const rarityWeight = RARITY_META[def.rarity].powerWeight;
    const effectiveAtk = Math.round(def.baseAtk * opAtkMult * rarityWeight * 10);
    const slimeHp = Math.round(def.baseAtk * 12 + rarityWeight * 60);
    return sum + effectiveAtk + slimeHp;
  }, 0);
}

export const ARENA_ORICHALCUM_BY_TIER: Record<LeagueTierName, number> = {
  Bronze: 10,
  Silver: 20,
  Gold: 35,
  Platinum: 55,
  Diamond: 80,
  Master: 120,
};

export function getLeagueTier(leaguePoints: number): LeagueTierName {
  if (leaguePoints >= 2500) return 'Master';
  if (leaguePoints >= 2100) return 'Diamond';
  if (leaguePoints >= 1800) return 'Platinum';
  if (leaguePoints >= 1500) return 'Gold';
  if (leaguePoints >= 1150) return 'Silver';
  return 'Bronze';
}

export function getArenaOrichalcumReward(leaguePoints: number): number {
  return ARENA_ORICHALCUM_BY_TIER[getLeagueTier(leaguePoints)];
}

const BOT_PROFILES = [
  { id: 'opp_1', name: 'MochiGuard', slimes: ['cinder_pop', 'sprout_hop'], avatar: 'cinder_pop' },
  { id: 'opp_2', name: 'CobaltKing', slimes: ['frost_blossom', 'ember_pup', 'aqua_shell'], avatar: 'frost_blossom' },
  { id: 'opp_3', name: 'SolarBouncer', slimes: ['sunny_hero', 'clover_bloom', 'storm_lynx'], avatar: 'sunny_hero' },
  { id: 'opp_4', name: 'AstralSovereign', slimes: ['crimson_king', 'nebula_wish', 'glacial_archon'], avatar: 'crimson_king' },
] as const;

export function generateArenaOpponents(
  playerPower: number,
  playerLeaguePoints: number,
  rng: () => number = Math.random,
): ArenaOpponent[] {
  const safePower = Math.max(50, playerPower);
  const spreadFactors = [-0.15, -0.05, 0.06, 0.16];

  return BOT_PROFILES.map((bot, idx) => {
    const jitter = (rng() - 0.5) * 0.08; // ±4% on top of base spread, stays inside ±20%
    const factor = Math.max(0.8, Math.min(1.2, 1 + spreadFactors[idx] + jitter));
    const powerScore = Math.round(safePower * factor);
    const botLp = Math.max(800, playerLeaguePoints + (idx - 1) * 90);
    const tier = getLeagueTier(botLp);

    return {
      id: bot.id,
      name: bot.name,
      rankTitle: tier,
      leaguePoints: botLp,
      powerScore,
      slimeIds: [...bot.slimes],
      avatarSlimeId: bot.avatar,
    };
  });
}

export function resolveArenaMatch(
  profile: PlayerProfile,
  opponent: ArenaOpponent,
  rng: () => number = Math.random,
  nowMs: number = Date.now(),
): {
  profile: PlayerProfile;
  won: boolean;
  limitReached?: boolean;
  playerScore: number;
  opponentScore: number;
  pointsDelta: number;
  orichalcumReward: number;
} {
  if ((profile.arenaBattlesToday ?? 0) >= ARENA_DAILY_LIMIT) {
    return {
      profile,
      won: false,
      limitReached: true,
      playerScore: 0,
      opponentScore: 0,
      pointsDelta: 0,
      orichalcumReward: 0,
    };
  }

  const playerPower = getPlayerSquadPower(profile);
  const playerVariance = 0.9 + rng() * 0.25;
  const oppVariance = 0.9 + rng() * 0.25;
  const playerScore = Math.round(playerPower * playerVariance);
  const opponentScore = Math.round(opponent.powerScore * oppVariance);
  const won = playerScore >= opponentScore;
  const pointsDelta = won ? 35 : -15;
  const orichalcumReward = won ? getArenaOrichalcumReward(profile.leaguePoints) : 0;

  let nextProfile: PlayerProfile = {
    ...profile,
    leaguePoints: Math.max(0, profile.leaguePoints + pointsDelta),
    arenaBattlesToday: (profile.arenaBattlesToday ?? 0) + 1,
  };
  if (orichalcumReward > 0) {
    nextProfile = creditOrichalcumToVault(nextProfile, orichalcumReward, nowMs);
  }

  return {
    won,
    playerScore,
    opponentScore,
    pointsDelta,
    orichalcumReward,
    profile: nextProfile,
  };
}

export function incrementQuestProgress(
  quests: QuestItem[],
  type: QuestItem['type'],
  delta: number,
): QuestItem[] {
  return quests.map((q) =>
    q.type === type ? { ...q, progress: Math.min(q.target, q.progress + delta) } : q,
  );
}

export function createDefaultQuests(): QuestItem[] {
  return [
    {
      id: 'q_kills',
      title: 'Dark Slime Sweeper',
      description: 'Defeat 25 Dark Slimes in Infinity Mode',
      type: 'kills',
      target: 25,
      progress: 0,
      rewardType: 'orichalcum',
      rewardAmount: 30,
      claimed: false,
    },
    {
      id: 'q_summons',
      title: 'Call the Squad',
      description: 'Summon 10 Guardian Slimes during battle',
      type: 'summons',
      target: 10,
      progress: 0,
      rewardType: 'gems',
      rewardAmount: 50,
      claimed: false,
    },
    {
      id: 'q_merges',
      title: 'Star Evolution',
      description: 'Merge slimes 4 times to unlock higher stars',
      type: 'merges',
      target: 4,
      progress: 0,
      rewardType: 'orichalcum',
      rewardAmount: 40,
      claimed: false,
    },
    {
      id: 'q_round',
      title: 'Hold the Bastion',
      description: 'Reach Round 5 in Infinity Mode',
      type: 'rounds',
      target: 5,
      progress: 0,
      rewardType: 'orichalcum',
      rewardAmount: 45,
      claimed: false,
    },
    {
      id: 'q_arena',
      title: 'Colosseum Challenger',
      description: 'Complete 2 Ranked Arena battles',
      type: 'arena',
      target: 2,
      progress: 0,
      rewardType: 'tickets',
      rewardAmount: 1,
      claimed: false,
    },
  ];
}

export const INITIAL_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: 'ann_1',
    title: 'Welcome to Slime Defense Season 1!',
    tag: 'Event',
    date: 'Nov 2026',
    body: 'Enter Infinity Mode to defend the Bastion, merge matching slimes up to 5★, and harvest Orichalcum into your Vault!',
  },
  {
    id: 'ann_2',
    title: '13 Guardian Slimes Across 4 Elements',
    tag: 'Shop',
    date: 'Nov 2026',
    body: 'Recruit Fire, Ice, Lightning, and Nature Guardians in the Shop. Master the element triangle (Fire > Nature > Lightning > Ice > Fire) for ×1.2 advantage hits!',
  },
  {
    id: 'ann_3',
    title: 'Operator Exchange & Buffs Live',
    tag: 'Exchange',
    date: 'Nov 2026',
    body: 'Vault Orichalcum unlocks daily at 1/14 per batch into Ready balance. Spend Ready Ori on permanent ATK/Gold buffs or exchange with your Earner Pass!',
  },
];
