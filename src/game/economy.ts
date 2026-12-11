import { RARITY_META, SLIME_CATALOG, SLIME_MAP } from './slimeCatalog';
import type {
  AnnouncementItem,
  ArenaOpponent,
  LeagueTierName,
  PlayerProfile,
  QuestItem,
  RarityTier,
  SlimeDefinition,
  WithdrawalRequest,
} from './types';

export const ORI_PER_USD = 5000;
export const MIN_EXCHANGE_USD = 1;
export const MIN_EXCHANGE_ORI = MIN_EXCHANGE_USD * ORI_PER_USD;
export const MIN_WITHDRAW_USD = 1;
export const WITHDRAW_FEE_RATE = 0.05;
export const EARNER_PASS_PRICE_USD = 0.3;
export const EARNER_PASS_PRICE_ETH = '0.00012';
export const EARNER_PASS_WEB_PRICE_USD = 0.5;
export const EARNER_PASS_WEB_PRICE_ETH = '0.0002';

export function getSlimePassPricing(isFarcaster: boolean): {
  priceUsd: number;
  priceEth: string;
} {
  return isFarcaster
    ? { priceUsd: EARNER_PASS_PRICE_USD, priceEth: EARNER_PASS_PRICE_ETH }
    : { priceUsd: EARNER_PASS_WEB_PRICE_USD, priceEth: EARNER_PASS_WEB_PRICE_ETH };
}
export const TREASURY_WALLET_ADDRESS = '0xF6Fdd7B3D779c93D0095C12a4c40f3B07bC8D867';
export const BASE_CHAIN_ID = 8453;
export const BASE_USDC_CONTRACT = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
export const BASE_USDC_DECIMALS = 6;
export type PaymentAsset = 'ETH_BASE' | 'USDC_BASE';

export interface GemTopupPackage {
  id: 'pouch' | 'chest' | 'vault' | 'sovereign';
  name: string;
  gems: number;
  bonusGems: number;
  priceUsd: number;
  priceEth: string;
  badge?: string;
}

export const GEM_TOPUP_PACKAGES: GemTopupPackage[] = [
  {
    id: 'pouch',
    name: 'Starter Pouch',
    gems: 120,
    bonusGems: 0,
    priceUsd: 1,
    priceEth: '0.0004',
  },
  {
    id: 'chest',
    name: 'Knight Chest',
    gems: 600,
    bonusGems: 50,
    priceUsd: 5,
    priceEth: '0.002',
    badge: '+50 BONUS',
  },
  {
    id: 'vault',
    name: 'Citadel Vault',
    gems: 1200,
    bonusGems: 200,
    priceUsd: 10,
    priceEth: '0.004',
    badge: 'POPULAR',
  },
  {
    id: 'sovereign',
    name: 'Royal Sovereign',
    gems: 3000,
    bonusGems: 600,
    priceUsd: 25,
    priceEth: '0.01',
    badge: 'BEST VALUE',
  },
];

export const OPERATOR_BUFF_COST_ORI = 2000;
export const OPERATOR_BUFF_MAX_LEVEL = 5;
export const OPERATOR_TICKET_COST_ORI = 1200;

export const ARENA_DAILY_LIMIT = 10;

export const TICKET_MAX = 5;
export const TICKET_REGEN_MS = 20 * 60 * 1000; // 20 minutes

export const STARTER_SLIME_IDS = ['ember_pup', 'frost_blossom', 'sunny_hero'] as const;

export function isStarterSlime(slimeId: string): boolean {
  return (STARTER_SLIME_IDS as readonly string[]).includes(slimeId);
}

export const SLIME_UPGRADE_MAX_LEVEL = 10;
export const SLIME_UPGRADE_ARENA_BONUS_PCT_PER_LV = 15;

export function getSlimeUpgradeCost(
  currentLevel: number,
  rarity: RarityTier,
): { duplicatesRequired: number; gemsCost: number } {
  const safeLv = Math.max(1, Math.floor(currentLevel));
  const gemBase =
    rarity === 'Legendary' ? 80 : rarity === 'Epic' ? 50 : rarity === 'Rare' ? 35 : 25;
  return {
    duplicatesRequired: safeLv,
    gemsCost: safeLv * gemBase,
  };
}

export function upgradeSlimeForArena(
  profile: PlayerProfile,
  slimeId: string,
): {
  ok: boolean;
  error?: string;
  profile: PlayerProfile;
  newLevel: number;
} {
  const slimeDef = SLIME_MAP[slimeId];
  if (!slimeDef) {
    return { ok: false, error: 'Slime not found', profile, newLevel: 1 };
  }
  if (isStarterSlime(slimeId)) {
    return {
      ok: false,
      error: 'Starter slimes cannot be upgraded — only Gacha slimes can be upgraded for Arena.',
      profile,
      newLevel: 1,
    };
  }
  const owned = profile.ownedSlimes[slimeId];
  if (!owned) {
    return { ok: false, error: 'Unlock this slime in Lucky Slime Spin first.', profile, newLevel: 1 };
  }
  const currentLevel = Math.max(1, owned.level ?? 1);
  if (currentLevel >= SLIME_UPGRADE_MAX_LEVEL) {
    return { ok: false, error: 'Slime already at Max Arena Level.', profile, newLevel: currentLevel };
  }
  const currentDups = Math.max(0, owned.duplicates ?? 0);
  const { duplicatesRequired, gemsCost } = getSlimeUpgradeCost(currentLevel, slimeDef.rarity);
  if (currentDups < duplicatesRequired) {
    return {
      ok: false,
      error: `Need ${duplicatesRequired} Duplicate${duplicatesRequired > 1 ? 's' : ''} (have ${currentDups}).`,
      profile,
      newLevel: currentLevel,
    };
  }
  if (profile.gems < gemsCost) {
    return {
      ok: false,
      error: `Need ${gemsCost} Gems (have ${profile.gems}).`,
      profile,
      newLevel: currentLevel,
    };
  }

  const nextLevel = currentLevel + 1;
  const nextDups = currentDups - duplicatesRequired;
  return {
    ok: true,
    newLevel: nextLevel,
    profile: {
      ...profile,
      gems: profile.gems - gemsCost,
      ownedSlimes: {
        ...profile.ownedSlimes,
        [slimeId]: {
          ...owned,
          level: nextLevel,
          duplicates: nextDups,
        },
      },
    },
  };
}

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

export function syncReadyOrichalcum(profile: PlayerProfile, readyAmount: number): PlayerProfile {
  const clampedReady = Math.max(0, Math.floor(readyAmount));
  return {
    ...profile,
    orichalcumReady: clampedReady,
    orichalcum: clampedReady,
  };
}

export function creditOrichalcum(profile: PlayerProfile, amount: number): PlayerProfile {
  const add = Math.max(0, Math.floor(amount));
  if (add <= 0) return profile;
  const currentReady = profile.orichalcumReady ?? profile.orichalcum ?? 0;
  return syncReadyOrichalcum(profile, currentReady + add);
}

export function buyEarnerPass(profile: PlayerProfile): {
  profile: PlayerProfile;
  purchased: boolean;
  error?: string;
} {
  if (profile.hasEarnerPass) {
    return { profile, purchased: false, error: 'SlimePass already active' };
  }
  const withCrystal = creditOrichalcum(profile, 100);
  return {
    purchased: true,
    profile: {
      ...withCrystal,
      hasEarnerPass: true,
      gems: (withCrystal.gems ?? 0) + 100,
    },
  };
}

export function getEffectiveBattleSpeed(
  profile: Pick<PlayerProfile, 'hasEarnerPass' | 'settings'>,
  requestedSpeed?: 1 | 2,
): 1 | 2 {
  if (!profile.hasEarnerPass) return 1;
  const target = requestedSpeed ?? profile.settings.defaultBattleSpeed;
  return target === 2 ? 2 : 1;
}

export function withdrawOrichalcumAsUsd(
  profile: PlayerProfile,
  oriAmount: number,
  nowMs: number = Date.now(),
): {
  profile: PlayerProfile;
  requested: boolean;
  grossUsd: number;
  feeUsd: number;
  netUsd: number;
  request?: WithdrawalRequest;
  error?: string;
} {
  if (!profile.hasEarnerPass) {
    return {
      profile,
      requested: false,
      grossUsd: 0,
      feeUsd: 0,
      netUsd: 0,
      error: `SlimePass ($${EARNER_PASS_PRICE_USD}) required before withdrawing`,
    };
  }
  const cleanOri = Math.floor(oriAmount);
  if (!Number.isFinite(cleanOri) || cleanOri < MIN_EXCHANGE_ORI) {
    return {
      profile,
      requested: false,
      grossUsd: 0,
      feeUsd: 0,
      netUsd: 0,
      error: `Minimum withdrawal is $${MIN_WITHDRAW_USD} (${MIN_EXCHANGE_ORI.toLocaleString()} Ready Orichalcum)`,
    };
  }
  if (profile.orichalcumReady < cleanOri) {
    return {
      profile,
      requested: false,
      grossUsd: 0,
      feeUsd: 0,
      netUsd: 0,
      error: 'Not enough Ready Orichalcum',
    };
  }

  const grossUsd = Number((cleanOri / ORI_PER_USD).toFixed(2));
  const feeUsd = Number((grossUsd * WITHDRAW_FEE_RATE).toFixed(2));
  const netUsd = Number((grossUsd - feeUsd).toFixed(2));
  const req: WithdrawalRequest = {
    id: `wd_${nowMs}_${profile.withdrawalRequests.length + 1}`,
    createdAtDate: getDateKey(nowMs),
    grossUsd,
    feeUsd,
    netUsd,
    status: 'Queued',
  };

  const nextReady = profile.orichalcumReady - cleanOri;
  return {
    requested: true,
    grossUsd,
    feeUsd,
    netUsd,
    request: req,
    profile: {
      ...syncReadyOrichalcum(profile, nextReady),
      usdBalance: Number((profile.usdBalance + netUsd).toFixed(2)),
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

export type GachaWheelTierId = 'standard' | 'elite' | 'mythic';

export interface GachaWheelTierConfig {
  id: GachaWheelTierId;
  name: string;
  subtitle: string;
  gemCost: number;
  allowsFreeDaily: boolean;
  accentColor: string;
  rates: Record<RarityTier, number>; // percentages summing to 100
}

export const GACHA_WHEEL_TIERS: Record<GachaWheelTierId, GachaWheelTierConfig> = {
  standard: {
    id: 'standard',
    name: 'Lucky Slime Spin',
    subtitle: 'All 20 Guardians · 1 Free Spin Daily',
    gemCost: 55,
    allowsFreeDaily: true,
    accentColor: '#38bdf8',
    rates: { Common: 55, Rare: 29, Epic: 12, Legendary: 4 },
  },
  elite: {
    id: 'elite',
    name: 'Rare+ Champion Spin',
    subtitle: 'Guaranteed Rare, Epic, or Legendary!',
    gemCost: 140,
    allowsFreeDaily: false,
    accentColor: '#a855f7',
    rates: { Common: 0, Rare: 68, Epic: 24, Legendary: 8 },
  },
  mythic: {
    id: 'mythic',
    name: 'Epic+ Mythic Spin',
    subtitle: 'High-Voltage Epic & Legendary Vault!',
    gemCost: 320,
    allowsFreeDaily: false,
    accentColor: '#facc15',
    rates: { Common: 0, Rare: 0, Epic: 78, Legendary: 22 },
  },
};

export const GACHA_DUPLICATE_BOUNTY: Record<RarityTier, { gems: number; orichalcum: number }> = {
  Common: { gems: 18, orichalcum: 25 },
  Rare: { gems: 45, orichalcum: 65 },
  Epic: { gems: 110, orichalcum: 160 },
  Legendary: { gems: 250, orichalcum: 380 },
};

export function getGachaPoolForTier(tierId: GachaWheelTierId): SlimeDefinition[] {
  const cfg = GACHA_WHEEL_TIERS[tierId];
  return SLIME_CATALOG.filter((s) => !isStarterSlime(s.id) && (cfg.rates[s.rarity] ?? 0) > 0);
}

export function rollSlimeGacha(
  tierId: GachaWheelTierId,
  rng: () => number = Math.random,
): SlimeDefinition {
  const cfg = GACHA_WHEEL_TIERS[tierId];
  const rarities: RarityTier[] = ['Common', 'Rare', 'Epic', 'Legendary'];
  const totalRate = rarities.reduce((acc, r) => acc + cfg.rates[r], 0);
  let roll = rng() * totalRate;
  let chosenRarity: RarityTier = 'Rare';
  for (const r of rarities) {
    if (cfg.rates[r] <= 0) continue;
    roll -= cfg.rates[r];
    if (roll <= 0) {
      chosenRarity = r;
      break;
    }
  }
  const bucket = SLIME_CATALOG.filter((s) => !isStarterSlime(s.id) && s.rarity === chosenRarity);
  const pool = bucket.length > 0 ? bucket : getGachaPoolForTier(tierId);
  const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[idx] ?? SLIME_CATALOG.find((s) => !isStarterSlime(s.id)) ?? SLIME_CATALOG[0];
}

export function applySlimeGachaSpin(
  profile: PlayerProfile,
  tierId: GachaWheelTierId,
  useFreeDaily: boolean,
  wonSlime: SlimeDefinition,
): {
  ok: boolean;
  error?: string;
  profile: PlayerProfile;
  isDuplicate: boolean;
  newDuplicateCount: number;
} {
  const tier = GACHA_WHEEL_TIERS[tierId];
  const isFree = useFreeDaily && tier.allowsFreeDaily;
  if (isFree && !profile.freeRouletteAvailable) {
    return {
      ok: false,
      error: 'Free Daily Spin already used today',
      profile,
      isDuplicate: false,
      newDuplicateCount: 0,
    };
  }
  if (!isFree && profile.gems < tier.gemCost) {
    return {
      ok: false,
      error: `Need ${tier.gemCost} Gems to spin`,
      profile,
      isDuplicate: false,
      newDuplicateCount: 0,
    };
  }

  const nextGemsBase = isFree ? profile.gems : profile.gems - tier.gemCost;
  const existingOwned = profile.ownedSlimes[wonSlime.id];

  if (existingOwned) {
    const nextDups = (existingOwned.duplicates ?? 0) + 1;
    return {
      ok: true,
      isDuplicate: true,
      newDuplicateCount: nextDups,
      profile: {
        ...profile,
        gems: nextGemsBase,
        ownedSlimes: {
          ...profile.ownedSlimes,
          [wonSlime.id]: {
            ...existingOwned,
            duplicates: nextDups,
          },
        },
        freeRouletteAvailable: isFree ? false : profile.freeRouletteAvailable,
      },
    };
  }

  const nextOwned = {
    ...profile.ownedSlimes,
    [wonSlime.id]: { slimeId: wonSlime.id, level: 1, duplicates: 0 },
  };
  const nextDeck = [...profile.equippedDeckIds];
  if (nextDeck.length < 3 && !nextDeck.includes(wonSlime.id)) {
    nextDeck.push(wonSlime.id);
  }

  return {
    ok: true,
    isDuplicate: false,
    newDuplicateCount: 0,
    profile: {
      ...profile,
      gems: nextGemsBase,
      ownedSlimes: nextOwned,
      equippedDeckIds: nextDeck,
      freeRouletteAvailable: isFree ? false : profile.freeRouletteAvailable,
    },
  };
}

export function applyRewardToProfile(
  profile: PlayerProfile,
  rewardType: 'orichalcum' | 'gems' | 'tickets',
  amount: number,
  _nowMs: number = Date.now(),
): PlayerProfile {
  switch (rewardType) {
    case 'orichalcum':
      return creditOrichalcum(profile, amount);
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
    const upgradeLv = isStarterSlime(id) ? 1 : Math.max(1, owned.level ?? 1);
    const arenaUpgradeMult = 1 + (upgradeLv - 1) * (SLIME_UPGRADE_ARENA_BONUS_PCT_PER_LV / 100);
    const effectiveAtk = Math.round(def.baseAtk * opAtkMult * arenaUpgradeMult * rarityWeight * 10);
    const slimeHp = Math.round((def.baseAtk * 12 + rarityWeight * 60) * arenaUpgradeMult);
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
  { id: 'opp_1', name: 'EmberGuard', slimes: ['ember_pup', 'frost_blossom'], avatar: 'ember_pup' },
  { id: 'opp_2', name: 'CobaltKing', slimes: ['frost_blossom', 'ember_pup'], avatar: 'frost_blossom' },
  { id: 'opp_3', name: 'SolarBouncer', slimes: ['sunny_hero', 'ember_pup', 'frost_blossom'], avatar: 'sunny_hero' },
  { id: 'opp_4', name: 'VoltSovereign', slimes: ['sunny_hero', 'frost_blossom', 'ember_pup'], avatar: 'sunny_hero' },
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
  _nowMs: number = Date.now(),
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
    nextProfile = creditOrichalcum(nextProfile, orichalcumReward);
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
      rewardType: 'gems',
      rewardAmount: 10,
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
      rewardAmount: 10,
      claimed: false,
    },
    {
      id: 'q_merges',
      title: 'Star Evolution',
      description: 'Merge slimes 4 times to unlock higher stars',
      type: 'merges',
      target: 4,
      progress: 0,
      rewardType: 'gems',
      rewardAmount: 15,
      claimed: false,
    },
    {
      id: 'q_round',
      title: 'Hold the Bastion',
      description: 'Reach Round 5 in Infinity Mode',
      type: 'rounds',
      target: 5,
      progress: 0,
      rewardType: 'gems',
      rewardAmount: 15,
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
    body: 'Enter Infinity Mode to defend the Bastion, merge matching slimes up to 5★, and earn Ready Crystal directly!',
  },
  {
    id: 'ann_2',
    title: '3 Animated Guardian Slimes Live',
    tag: 'Shop',
    date: 'Nov 2026',
    body: 'Command Fire Slime, Ice Slime, and Lightning Slime with full 5-star evolutions. Master the element triangle (Fire > Nature > Lightning > Ice > Fire) for ×1.2 advantage hits!',
  },
  {
    id: 'ann_3',
    title: 'Direct Crystal → USDC (Base) Withdrawal Live',
    tag: 'Exchange',
    date: 'Nov 2026',
    body: 'All earned Crystal is immediately Ready! Spend Ready Crystal on permanent ATK/Gold buffs or convert and withdraw directly to USDC (Base) with your SlimePass.',
  },
];

export function hasLockedUsername(nickname?: string | null): boolean {
  const trimmed = typeof nickname === 'string' ? nickname.trim() : '';
  return trimmed.length > 0 && trimmed.toLowerCase() !== 'slimetamer';
}

export function validateUsername(raw: string): {
  ok: boolean;
  username: string;
  error?: string;
} {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 3 || cleaned.length > 16) {
    return { ok: false, username: cleaned, error: 'Username must be 3 to 16 characters.' };
  }
  if (!/^[a-zA-Z0-9_ -]+$/.test(cleaned)) {
    return {
      ok: false,
      username: cleaned,
      error: 'Use only letters, numbers, spaces, _ or -.',
    };
  }
  if (cleaned.toLowerCase() === 'slimetamer') {
    return { ok: false, username: cleaned, error: 'Please choose a custom username.' };
  }
  return { ok: true, username: cleaned };
}

export function getCommanderLevelInfo(
  profile: Pick<PlayerProfile, 'totalKills' | 'totalBattles' | 'bestRound'>,
): {
  level: number;
  totalXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
} {
  const totalXp = Math.max(
    0,
    (profile.totalKills ?? 0) * 10 +
      (profile.totalBattles ?? 0) * 60 +
      Math.max(0, (profile.bestRound ?? 1) - 1) * 120,
  );
  let level = 1;
  let remaining = totalXp;
  while (remaining >= level * 500) {
    remaining -= level * 500;
    level += 1;
  }
  return {
    level,
    totalXp,
    xpIntoLevel: remaining,
    xpForNextLevel: level * 500,
  };
}

export const REFERRAL_REFERRER_GEMS = 150;
export const REFERRAL_REFEREE_GEMS = 100;

export function normalizeReferralCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

export function isValidReferralCodeFormat(code: string): boolean {
  return /^[A-Z0-9-]{5,16}$/.test(code);
}

export function generateReferralCodeFromWallet(walletAddress: string, salt = 0): string {
  const input = `${walletAddress.trim().toLowerCase()}:${salt}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  let combined = (BigInt(h1) << 32n) | BigInt(h2);
  for (let i = 0; i < 6; i += 1) {
    const idx = Number(combined % BigInt(alphabet.length));
    suffix += alphabet[idx];
    combined /= BigInt(alphabet.length);
  }
  return `SLM-${suffix}`;
}
