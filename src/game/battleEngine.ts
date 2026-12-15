import { ELEMENT_META, SLIME_MAP, getEffectiveSlimeEffect } from './slimeCatalog';
import type {
  BattleState,
  BossEnemyVariant,
  DarkSlimeEnemy,
  ElementType,
  EnemyVariant,
  GridSlimeInstance,
  LightningArc,
  MineSlot,
  OwnedSlimeData,
  RarityTier,
  SlimeDefinition,
  SlimeStarLevel,
} from './types';

export const GRID_COLS = 8;
export const GRID_ROWS = 4;
export const TRACK_MARGIN = 0.62; // distance outside the 8x4 pen centerlines
export const TRACK_MIN_X = -TRACK_MARGIN;
export const TRACK_MAX_X = GRID_COLS + TRACK_MARGIN;
export const TRACK_MIN_Y = -TRACK_MARGIN;
export const TRACK_MAX_Y = GRID_ROWS + TRACK_MARGIN;
export const TRACK_WIDTH = TRACK_MAX_X - TRACK_MIN_X; // 9.24
export const TRACK_HEIGHT = TRACK_MAX_Y - TRACK_MIN_Y; // 5.24
export const PERIMETER_LENGTH = 2 * (TRACK_WIDTH + TRACK_HEIGHT); // 28.96

export const SUMMON_COST = 100;
export const BATTLE_UPGRADE_BASE_COST = 100;
export const BATTLE_UPGRADE_STEP_COST = 50;
export const BATTLE_UPGRADE_MAX_LEVEL = 10;
export const UPGRADE_ATK_PCT_PER_LV = 15;
export const UPGRADE_SPD_PCT_PER_LV = 12;
export const UPGRADE_GOLD_PCT_PER_LV = 10;

export const INITIAL_GOLD = 260;
export const INITIAL_HEARTS = 10;
export const MAX_SLIMES_CAP = 10;
export const ROUND_DURATION_SECONDS = 40;
export const MAX_SLIME_STAR_LEVEL: SlimeStarLevel = 5;
export const MERGE_STACK_REQUIRED = 3;

export const STAR_ATK_MULT: Record<SlimeStarLevel, number> = {
  1: 1,
  2: 3.3,
  3: 10.5,
  4: 32,
  5: 96,
};

export const MINE_UNLOCK_COSTS = [0, 150, 300, 520, 850];
export const MINE_STATS_BY_STAR: Record<SlimeStarLevel, { cycleSeconds: number; payoutAmount: number }> = {
  1: { cycleSeconds: 7.5, payoutAmount: 18 },
  2: { cycleSeconds: 6.2, payoutAmount: 48 },
  3: { cycleSeconds: 5.2, payoutAmount: 115 },
  4: { cycleSeconds: 4.4, payoutAmount: 270 },
  5: { cycleSeconds: 3.6, payoutAmount: 600 },
};
export const ORI_EARN_MULTIPLIER = 1.05;

export const MINE_BONUS_ORICHALCUM_CHANCE_BY_STAR: Record<SlimeStarLevel, number> = {
  1: 0.05 * ORI_EARN_MULTIPLIER,
  2: 0.08 * ORI_EARN_MULTIPLIER,
  3: 0.11 * ORI_EARN_MULTIPLIER,
  4: 0.14 * ORI_EARN_MULTIPLIER,
  5: 0.18 * ORI_EARN_MULTIPLIER,
};
export const MINE_BONUS_ORICHALCUM_AMOUNT_BY_STAR: Record<SlimeStarLevel, number> = {
  1: 1,
  2: 2,
  3: 3,
  4: 5,
  5: 8,
};

/**
 * Internal upgrade levels start at 1 (0 upgrades bought).
 * Level 1 purchase costs 100G, level 2 costs 150G, ..., level 10 costs 550G.
 */
export function getBattleUpgradePurchasedLevel(internalLevel: number): number {
  return Math.max(0, internalLevel - 1);
}

export function isBattleUpgradeMaxed(internalLevel: number): boolean {
  return getBattleUpgradePurchasedLevel(internalLevel) >= BATTLE_UPGRADE_MAX_LEVEL;
}

export function getBattleUpgradeCost(currentInternalLevel = 1): number {
  const stepIndex = Math.max(0, currentInternalLevel - 1);
  return BATTLE_UPGRADE_BASE_COST + stepIndex * BATTLE_UPGRADE_STEP_COST;
}

export function getSummonRarityWeights(round: number): Record<RarityTier, number> {
  const highRound = round >= 8;
  return {
    Common: 100,
    Rare: 60,
    Epic: highRound ? 35 : 25,
    Legendary: highRound ? 18 : 10,
  };
}

export function pickSummonSlimeId(
  round: number,
  candidateSlimeIds: string[],
  rng: () => number = Math.random,
): string | null {
  const validDefs = candidateSlimeIds
    .map((id) => SLIME_MAP[id])
    .filter((def): def is SlimeDefinition => Boolean(def));
  if (validDefs.length === 0) return null;

  const byRarity: Record<RarityTier, SlimeDefinition[]> = {
    Common: [],
    Rare: [],
    Epic: [],
    Legendary: [],
  };
  for (const def of validDefs) {
    byRarity[def.rarity].push(def);
  }

  const weights = getSummonRarityWeights(round);
  const activeRarities = (['Common', 'Rare', 'Epic', 'Legendary'] as const).filter(
    (tier) => byRarity[tier].length > 0,
  );
  const totalWeight = activeRarities.reduce((sum, tier) => sum + weights[tier], 0);
  if (totalWeight <= 0) return validDefs[0].id;

  let roll = rng() * totalWeight;
  let chosenTier: RarityTier = activeRarities[0];
  for (const tier of activeRarities) {
    roll -= weights[tier];
    if (roll <= 0) {
      chosenTier = tier;
      break;
    }
  }

  const pool = byRarity[chosenTier];
  const pickIdx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[pickIdx].id;
}

/**
 * Element advantage rules:
 * Fire > Nature > Lightning > Ice > Fire
 * Earth > Fire, Arcane > Earth
 */
export function getElementAdvantageMultiplier(
  attacker: ElementType,
  defender: ElementType,
): number {
  if (attacker === 'Fire' && defender === 'Nature') return 1.2;
  if (attacker === 'Nature' && defender === 'Lightning') return 1.2;
  if (attacker === 'Lightning' && defender === 'Ice') return 1.2;
  if (attacker === 'Ice' && defender === 'Fire') return 1.2;
  if (attacker === 'Earth' && defender === 'Fire') return 1.2;
  if (attacker === 'Arcane' && defender === 'Earth') return 1.2;

  if (defender === 'Fire' && attacker === 'Nature') return 0.85;
  if (defender === 'Nature' && attacker === 'Lightning') return 0.85;
  if (defender === 'Lightning' && attacker === 'Ice') return 0.85;
  if (defender === 'Ice' && attacker === 'Fire') return 0.85;
  if (defender === 'Earth' && attacker === 'Fire') return 0.85;
  if (defender === 'Arcane' && attacker === 'Earth') return 0.85;

  return 1.0;
}

export function computeHitDamage(params: {
  baseAtk: number;
  starLevel: SlimeStarLevel;
  upgradeAtkLevel?: number;
  operatorAtkBonusPct?: number;
  armor: number;
  attackerElement: ElementType;
  defenderElement: ElementType;
  critChance: number;
  critDamage: number;
  rng?: () => number;
}): {
  damage: number;
  isCrit: boolean;
  elementMultiplier: number;
  hasAdvantage: boolean;
} {
  const starMult = STAR_ATK_MULT[params.starLevel] ?? 1;
  const upgradeMult = 1 + Math.max(0, (params.upgradeAtkLevel ?? 1) - 1) * (UPGRADE_ATK_PCT_PER_LV / 100);
  const opMult = 1 + Math.max(0, params.operatorAtkBonusPct ?? 0) / 100;
  const effectiveAtk = params.baseAtk * upgradeMult * opMult;

  const elementMultiplier = getElementAdvantageMultiplier(
    params.attackerElement,
    params.defenderElement,
  );
  const hasAdvantage = elementMultiplier > 1;
  const roll = (params.rng ?? Math.random)() * 100;
  const isCrit = roll < params.critChance;
  const critMult = isCrit ? params.critDamage / 100 : 1;

  const raw =
    effectiveAtk *
    starMult *
    Math.max(0.1, 1 - params.armor) *
    elementMultiplier *
    critMult;

  return {
    damage: Math.max(1, Math.round(raw)),
    isCrit,
    elementMultiplier,
    hasAdvantage,
  };
}

/**
 * Maps a linear distance along the perimeter loop into logical (x, y) coordinates.
 * Loop order (counter-clockwise around the stone pen, starting bottom-left):
 * 1) Bottom edge: (-0.62, 4.62) -> (8.62, 4.62)
 * 2) Right edge:  (8.62, 4.62)  -> (8.62, -0.62)
 * 3) Top edge:    (8.62, -0.62) -> (-0.62, -0.62)
 * 4) Left edge:   (-0.62, -0.62)-> (-0.62, 4.62)
 */
export function getPerimeterPosition(rawDist: number): { x: number; y: number } {
  if (rawDist < 0) {
    return { x: TRACK_MIN_X + rawDist, y: TRACK_MAX_Y };
  }
  const d = ((rawDist % PERIMETER_LENGTH) + PERIMETER_LENGTH) % PERIMETER_LENGTH;
  if (d < TRACK_WIDTH) {
    return { x: TRACK_MIN_X + d, y: TRACK_MAX_Y };
  }
  const d2 = d - TRACK_WIDTH;
  if (d2 < TRACK_HEIGHT) {
    return { x: TRACK_MAX_X, y: TRACK_MAX_Y - d2 };
  }
  const d3 = d2 - TRACK_HEIGHT;
  if (d3 < TRACK_WIDTH) {
    return { x: TRACK_MAX_X - d3, y: TRACK_MIN_Y };
  }
  const d4 = d3 - TRACK_WIDTH;
  return { x: TRACK_MIN_X, y: TRACK_MIN_Y + d4 };
}

export function createInitialMineSlots(): MineSlot[] {
  const baseMine = MINE_STATS_BY_STAR[1];
  return MINE_UNLOCK_COSTS.map((cost, idx) => ({
    slotIndex: idx,
    unlocked: idx === 0,
    unlockCost: cost,
    assignedSlimeId: null,
    assignedStarLevel: 1,
    progress: 0,
    cycleSeconds: baseMine.cycleSeconds,
    payoutAmount: baseMine.payoutAmount,
  }));
}

export function getWaveEnemyCount(round: number): number {
  const r = Math.max(1, round);
  return Math.min(36, 8 + Math.floor(r * 1.4));
}

export function getRoundBaseEnemyHp(round: number): number {
  const r = Math.max(1, round);
  return Math.round(36 * Math.pow(1.18, r - 1));
}

export function getRoundGoldScale(round: number): number {
  const r = Math.min(20, Math.max(1, round));
  return 1 + Math.min(r - 1, 14) * 0.035 + Math.max(0, r - 15) * 0.015;
}

export function getRoundClearBonusGold(
  clearedRound: number,
  goldLevel = 1,
  operatorGoldBonusPct = 0,
): number {
  const r = Math.max(1, clearedRound);
  const bossBonus = r % 10 === 0 ? 35 : 0;
  const goldMult =
    (1 + Math.max(0, goldLevel - 1) * (UPGRADE_GOLD_PCT_PER_LV / 100)) *
    (1 + Math.max(0, operatorGoldBonusPct) / 100);
  return Math.round((15 + Math.min(r, 20) * 3 + bossBonus) * goldMult);
}

export interface EnemyArchetypeMeta {
  variant: EnemyVariant;
  name: string;
  role: string;
  isBoss: boolean;
  unlockRound: number;
  unlockLabel: string;
  hpMult: number;
  baseSpeed: number;
  maxSpeedBonus: number;
  speedPerRound: number;
  baseArmor: number;
  maxArmor: number;
  baseGold: number;
  oriDropLabel: string;
  accentColor: string;
  description: string;
}

export const BOSS_VARIANTS_CYCLE: BossEnemyVariant[] = [
  'boss',
  'boss_titan',
  'boss_phantom',
  'boss_overlord',
];

export function isBossEnemyVariant(variant: EnemyVariant): boolean {
  return (
    variant === 'boss' ||
    variant === 'boss_titan' ||
    variant === 'boss_phantom' ||
    variant === 'boss_overlord'
  );
}

export function getBossVariantForRound(round: number): BossEnemyVariant {
  const bossCycleIdx = Math.max(0, Math.floor(Math.max(10, round) / 10) - 1) % BOSS_VARIANTS_CYCLE.length;
  return BOSS_VARIANTS_CYCLE[bossCycleIdx];
}

export const ENEMY_ARCHETYPES: EnemyArchetypeMeta[] = [
  {
    variant: 'standard',
    name: 'Shadow Slime',
    role: 'Balanced',
    isBoss: false,
    unlockRound: 1,
    unlockLabel: 'Rd 1+',
    hpMult: 1.0,
    baseSpeed: 1.95,
    speedPerRound: 0.03,
    maxSpeedBonus: 0.75,
    baseArmor: 0,
    maxArmor: 0,
    baseGold: 6,
    oriDropLabel: '14% +1 Ori (Rd 5+)',
    accentColor: '#c084fc',
    description: 'Balanced dark ooze with steady speed and no armor.',
  },
  {
    variant: 'fast',
    name: 'Dash Imp',
    role: 'Sprinter',
    isBoss: false,
    unlockRound: 2,
    unlockLabel: 'Rd 2+',
    hpMult: 0.8,
    baseSpeed: 2.55,
    speedPerRound: 0.04,
    maxSpeedBonus: 0.9,
    baseArmor: 0,
    maxArmor: 0,
    baseGold: 7,
    oriDropLabel: '28% +1 Ori (Rd 3+)',
    accentColor: '#e879f9',
    description: 'Winged speedster that rushes the perimeter track.',
  },
  {
    variant: 'swarm',
    name: 'Void Mite',
    role: 'Swarm',
    isBoss: false,
    unlockRound: 3,
    unlockLabel: 'Rd 3+',
    hpMult: 0.58,
    baseSpeed: 2.95,
    speedPerRound: 0.045,
    maxSpeedBonus: 0.95,
    baseArmor: 0,
    maxArmor: 0,
    baseGold: 5,
    oriDropLabel: '18% +1 Ori (Rd 5+)',
    accentColor: '#f472b6',
    description: 'Tiny hyper-fast invader; fragile against chain lightning.',
  },
  {
    variant: 'armored',
    name: 'Iron Golem Slime',
    role: 'Tank',
    isBoss: false,
    unlockRound: 4,
    unlockLabel: 'Rd 4+',
    hpMult: 1.95,
    baseSpeed: 1.55,
    speedPerRound: 0.018,
    maxSpeedBonus: 0.35,
    baseArmor: 0.22,
    maxArmor: 0.32,
    baseGold: 12,
    oriDropLabel: '65% +1~2 Ori',
    accentColor: '#94a3b8',
    description: 'Steel-helmed juggernaut reducing incoming damage.',
  },
  {
    variant: 'specter',
    name: 'Astral Wraith',
    role: 'Mystic',
    isBoss: false,
    unlockRound: 6,
    unlockLabel: 'Rd 6+',
    hpMult: 1.25,
    baseSpeed: 2.35,
    speedPerRound: 0.032,
    maxSpeedBonus: 0.7,
    baseArmor: 0.12,
    maxArmor: 0.18,
    baseGold: 10,
    oriDropLabel: '42% +1~2 Ori',
    accentColor: '#22d3ee',
    description: 'Ghostly phantom combining brisk pace with arcane Ward.',
  },
  {
    variant: 'berserker',
    name: 'Crimson Brute',
    role: 'Bruiser',
    isBoss: false,
    unlockRound: 8,
    unlockLabel: 'Rd 8+',
    hpMult: 2.35,
    baseSpeed: 1.85,
    speedPerRound: 0.025,
    maxSpeedBonus: 0.5,
    baseArmor: 0.1,
    maxArmor: 0.16,
    baseGold: 15,
    oriDropLabel: '70% +1~2 Ori',
    accentColor: '#fb7185',
    description: 'Horned heavy vanguard with the highest non-boss HP pool.',
  },
  {
    variant: 'boss',
    name: 'Dark Slime King',
    role: 'Boss · Classic',
    isBoss: true,
    unlockRound: 10,
    unlockLabel: 'Rd 10, 50...',
    hpMult: 10,
    baseSpeed: 1.35,
    speedPerRound: 0.005,
    maxSpeedBonus: 0.3,
    baseArmor: 0.22,
    maxArmor: 0.32,
    baseGold: 65,
    oriDropLabel: '12 + 6/tier Ori',
    accentColor: '#facc15',
    description: 'Golden-horned monarch commanding dark slime legions.',
  },
  {
    variant: 'boss_titan',
    name: 'Iron Fortress Titan',
    role: 'Boss · Fortress',
    isBoss: true,
    unlockRound: 20,
    unlockLabel: 'Rd 20, 60...',
    hpMult: 14,
    baseSpeed: 1.12,
    speedPerRound: 0.004,
    maxSpeedBonus: 0.25,
    baseArmor: 0.35,
    maxArmor: 0.42,
    baseGold: 85,
    oriDropLabel: '16 + 7/tier Ori',
    accentColor: '#fbbf24',
    description: 'Colossal bronze-plated bastion with extreme armor & HP.',
  },
  {
    variant: 'boss_phantom',
    name: 'Abyssal Phantom Wyrm',
    role: 'Boss · Swift',
    isBoss: true,
    unlockRound: 30,
    unlockLabel: 'Rd 30, 70...',
    hpMult: 9.5,
    baseSpeed: 1.78,
    speedPerRound: 0.005,
    maxSpeedBonus: 0.35,
    baseArmor: 0.18,
    maxArmor: 0.28,
    baseGold: 80,
    oriDropLabel: '15 + 7/tier Ori',
    accentColor: '#38bdf8',
    description: 'Winged astral boss that circles the arena rapidly.',
  },
  {
    variant: 'boss_overlord',
    name: 'Void Overlord',
    role: 'Boss · Apex',
    isBoss: true,
    unlockRound: 40,
    unlockLabel: 'Rd 40, 80...',
    hpMult: 15.5,
    baseSpeed: 1.45,
    speedPerRound: 0.005,
    maxSpeedBonus: 0.35,
    baseArmor: 0.3,
    maxArmor: 0.4,
    baseGold: 110,
    oriDropLabel: '20 + 8/tier Ori',
    accentColor: '#f43f5e',
    description: 'Apex crowned warlord with devastating endurance & rich rewards.',
  },
];

export const ENEMY_ARCHETYPE_MAP: Record<EnemyVariant, EnemyArchetypeMeta> =
  ENEMY_ARCHETYPES.reduce(
    (acc, item) => {
      acc[item.variant] = item;
      return acc;
    },
    {} as Record<EnemyVariant, EnemyArchetypeMeta>,
  );

export function getRoundStatsSummary(
  round: number,
  goldLevel = 1,
  operatorGoldBonusPct = 0,
) {
  const r = Math.max(1, round);
  const baseHp = getRoundBaseEnemyHp(r);
  const goldScale = getRoundGoldScale(r);
  const goldMult =
    (1 + Math.max(0, goldLevel - 1) * (UPGRADE_GOLD_PCT_PER_LV / 100)) *
    (1 + Math.max(0, operatorGoldBonusPct) / 100);
  const activeBossVariant = getBossVariantForRound(r);
  const activeBossMeta = ENEMY_ARCHETYPE_MAP[activeBossVariant];
  const tier = Math.max(1, Math.floor(r / 10));
  const activeBossOrichalcum =
    activeBossVariant === 'boss_overlord'
      ? 20 + tier * 8
      : activeBossVariant === 'boss_titan'
        ? 16 + tier * 7
        : activeBossVariant === 'boss_phantom'
          ? 15 + tier * 7
          : 12 + tier * 6;

  return {
    round: r,
    durationSec: ROUND_DURATION_SECONDS,
    enemyCount: getWaveEnemyCount(r),
    isBossRound: r % 10 === 0,
    standardHp: baseHp,
    fastHp: Math.round(baseHp * 0.8),
    swarmHp: Math.round(baseHp * 0.58),
    armoredHp: Math.round(baseHp * 1.95),
    specterHp: Math.round(baseHp * 1.25),
    berserkerHp: Math.round(baseHp * 2.35),
    bossHp: Math.round(baseHp * 10),
    activeBossVariant,
    activeBossName: activeBossMeta.name,
    activeBossHp: Math.round(baseHp * activeBossMeta.hpMult),
    activeBossGold: Math.round(activeBossMeta.baseGold * goldScale * goldMult),
    activeBossOrichalcum,
    standardGold: Math.round(6 * goldScale * goldMult),
    fastGold: Math.round(7 * goldScale * goldMult),
    swarmGold: Math.round(5 * goldScale * goldMult),
    armoredGold: Math.round(12 * goldScale * goldMult),
    specterGold: Math.round(10 * goldScale * goldMult),
    berserkerGold: Math.round(15 * goldScale * goldMult),
    bossGold: Math.round(65 * goldScale * goldMult),
    bossOrichalcum: 12 + Math.floor(r / 10) * 6,
    clearBonusGold: getRoundClearBonusGold(r, goldLevel, operatorGoldBonusPct),
  };
}

export function createInitialBattleState(
  initialGold = INITIAL_GOLD,
  options?: { operatorAtkLevel?: number; operatorGoldLevel?: number },
): BattleState {
  const operatorAtkBonusPct = Math.max(0, options?.operatorAtkLevel ?? 0) * 5;
  const operatorGoldBonusPct = Math.max(0, options?.operatorGoldLevel ?? 0) * 5;

  return {
    round: 1,
    roundTimer: ROUND_DURATION_SECONDS,
    roundDuration: ROUND_DURATION_SECONDS,
    hearts: INITIAL_HEARTS,
    maxHearts: INITIAL_HEARTS,
    gold: initialGold,
    orichalcumEarned: 0,
    bonusOrichalcumEarned: 0,
    goldSpent: 0,
    kills: 0,
    summonedCount: 0,
    combinedCount: 0,
    bossesDefeated: 0,
    maxSlimes: MAX_SLIMES_CAP,
    speedMultiplier: 1,
    paused: false,
    isGameOver: false,
    gridSlimes: [],
    enemies: [],
    projectiles: [],
    lightningArcs: [],
    floatingBubbles: [],
    upgrades: {
      atkLevel: 1,
      spdLevel: 1,
      goldLevel: 1,
    },
    operatorAtkBonusPct,
    operatorGoldBonusPct,
    mineSlots: createInitialMineSlots(),
    selectedSlimeId: null,
    spawnTimer: 0.7,
    enemiesRemainingInWave: getWaveEnemyCount(1),
    bossSpawnedThisRound: false,
    elapsedSeconds: 0,
    nextEntitySeq: 1,
  };
}

export function getBattleBonusOrichalcum(
  state: Pick<BattleState, 'bonusOrichalcumEarned'>,
): number {
  return state.bonusOrichalcumEarned;
}

export function getEffectiveSlimeRange(
  slimeDef: SlimeDefinition,
  _starLevel: SlimeStarLevel,
): number {
  return slimeDef.rangeTiles;
}

export function getEffectiveSlimeStats(
  slimeDef: SlimeDefinition,
  starLevel: SlimeStarLevel,
  _ownedData: OwnedSlimeData | undefined,
  upgrades: BattleState['upgrades'],
  stackCount = 1,
  operatorAtkBonusPct = 0,
) {
  const starAtkMult = STAR_ATK_MULT[starLevel] ?? 1;
  const stackMult = Math.max(1, stackCount);
  const upgradeAtkMult = 1 + Math.max(0, upgrades.atkLevel - 1) * (UPGRADE_ATK_PCT_PER_LV / 100);
  const upgradeSpdMult = 1 + Math.max(0, upgrades.spdLevel - 1) * (UPGRADE_SPD_PCT_PER_LV / 100);
  const opAtkMult = 1 + Math.max(0, operatorAtkBonusPct) / 100;

  const atk = Math.round(slimeDef.baseAtk * starAtkMult * stackMult * upgradeAtkMult * opAtkMult);
  const spd = Number((slimeDef.baseSpd * upgradeSpdMult).toFixed(2));
  const range = getEffectiveSlimeRange(slimeDef, starLevel);
  return {
    atk,
    spd,
    range,
    critChance: slimeDef.critChance,
    critDamage: slimeDef.critDamage,
  };
}

export function getEmptyTiles(state: BattleState): Array<{ row: number; col: number }> {
  const occupied = new Set(state.gridSlimes.map((s) => `${s.row},${s.col}`));
  const empty: Array<{ row: number; col: number }> = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (!occupied.has(`${r},${c}`)) {
        empty.push({ row: r, col: c });
      }
    }
  }
  return empty;
}

export function summonRandomSlime(
  state: BattleState,
  ownedOrCandidateSlimeIds: string[],
  rng: () => number = Math.random,
): { state: BattleState; summoned: GridSlimeInstance | null; reason?: string } {
  if (state.isGameOver) {
    return { state, summoned: null, reason: 'Battle has ended' };
  }
  if (state.gold < SUMMON_COST) {
    return { state, summoned: null, reason: 'Not enough Gold' };
  }
  if (state.gridSlimes.length >= state.maxSlimes) {
    return { state, summoned: null, reason: 'Slime capacity full' };
  }
  const emptyTiles = getEmptyTiles(state);
  if (emptyTiles.length === 0) {
    return { state, summoned: null, reason: 'No empty tiles' };
  }
  const chosenSlimeId = pickSummonSlimeId(state.round, ownedOrCandidateSlimeIds, rng);
  if (!chosenSlimeId) {
    return { state, summoned: null, reason: 'No slimes owned' };
  }

  const tileIdx = Math.min(emptyTiles.length - 1, Math.floor(rng() * emptyTiles.length));
  const chosenTile = emptyTiles[tileIdx];

  const seq = state.nextEntitySeq;
  const newSlime: GridSlimeInstance = {
    id: `slime_${seq}`,
    slimeId: chosenSlimeId,
    starLevel: 1,
    stackCount: 1,
    row: chosenTile.row,
    col: chosenTile.col,
    cooldown: 0.15,
    kills: 0,
    attackAnimTimer: 0,
    spawnPopTimer: 0.35,
  };

  return {
    summoned: newSlime,
    state: {
      ...state,
      gold: state.gold - SUMMON_COST,
      goldSpent: state.goldSpent + SUMMON_COST,
      summonedCount: state.summonedCount + 1,
      gridSlimes: [...state.gridSlimes, newSlime],
      selectedSlimeId: null,
      nextEntitySeq: seq + 1,
    },
  };
}

export function canMergeSlimes(a: GridSlimeInstance, b: GridSlimeInstance): boolean {
  return (
    a.id !== b.id &&
    a.slimeId === b.slimeId &&
    a.starLevel === b.starLevel &&
    a.starLevel < MAX_SLIME_STAR_LEVEL
  );
}

export function mergeSlimes(
  state: BattleState,
  sourceId: string,
  targetId: string,
): {
  state: BattleState;
  merged: boolean;
  stacked?: boolean;
  evolved?: boolean;
  resultSlime?: GridSlimeInstance;
} {
  const source = state.gridSlimes.find((s) => s.id === sourceId);
  const target = state.gridSlimes.find((s) => s.id === targetId);
  if (!source || !target || !canMergeSlimes(source, target)) {
    return { state, merged: false };
  }

  const seq = state.nextEntitySeq;
  const sourceCount = Math.max(1, source.stackCount ?? 1);
  const targetCount = Math.max(1, target.stackCount ?? 1);
  const combinedUnits = sourceCount + targetCount;

  if (combinedUnits < MERGE_STACK_REQUIRED) {
    // Stack 1 + 1 => 2/3 toward next star
    const stackedSlime: GridSlimeInstance = {
      ...target,
      stackCount: combinedUnits,
      kills: source.kills + target.kills,
      spawnPopTimer: 0.3,
      cooldown: Math.min(target.cooldown, 0.08),
    };
    const nextGrid = state.gridSlimes
      .filter((s) => s.id !== sourceId)
      .map((s) => (s.id === targetId ? stackedSlime : s));

    return {
      merged: true,
      stacked: true,
      evolved: false,
      resultSlime: stackedSlime,
      state: {
        ...state,
        gridSlimes: nextGrid,
        selectedSlimeId: stackedSlime.id,
        floatingBubbles: [
          ...state.floatingBubbles,
          {
            id: `bub_${seq}`,
            x: target.col + 0.5,
            y: target.row + 0.25,
            text: `${combinedUnits}/${MERGE_STACK_REQUIRED} ★${target.starLevel}`,
            color: '#93c5fd',
            ttl: 0.9,
            maxTtl: 0.9,
          },
        ],
        nextEntitySeq: seq + 1,
      },
    };
  }

  // Reached 3 matching units -> evolve target to starLevel + 1 (keep leftover units on source if any)
  const leftover = combinedUnits - MERGE_STACK_REQUIRED;
  const nextStar = (target.starLevel + 1) as SlimeStarLevel;
  const evolvedSlime: GridSlimeInstance = {
    ...target,
    starLevel: nextStar,
    stackCount: 1,
    kills: source.kills + target.kills,
    spawnPopTimer: 0.45,
    cooldown: 0.05,
  };

  const nextGrid =
    leftover > 0
      ? state.gridSlimes.map((s) =>
          s.id === targetId
            ? evolvedSlime
            : s.id === sourceId
              ? { ...s, stackCount: leftover }
              : s,
        )
      : state.gridSlimes
          .filter((s) => s.id !== sourceId)
          .map((s) => (s.id === targetId ? evolvedSlime : s));

  const evolveBubble = {
    id: `bub_${seq}`,
    x: target.col + 0.5,
    y: target.row + 0.2,
    text: `${nextStar}★ EVOLVE!`,
    color: '#fde047',
    ttl: 1.15,
    maxTtl: 1.15,
  };

  return {
    merged: true,
    stacked: false,
    evolved: true,
    resultSlime: evolvedSlime,
    state: {
      ...state,
      combinedCount: state.combinedCount + 1,
      gridSlimes: nextGrid,
      selectedSlimeId: evolvedSlime.id,
      floatingBubbles: [...state.floatingBubbles, evolveBubble],
      nextEntitySeq: seq + 1,
    },
  };
}

export function moveSlimeToEmptyTile(
  state: BattleState,
  slimeInstanceId: string,
  row: number,
  col: number,
): BattleState {
  if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) return state;
  const occupied = state.gridSlimes.some((s) => s.row === row && s.col === col);
  if (occupied) return state;
  return {
    ...state,
    selectedSlimeId: slimeInstanceId,
    gridSlimes: state.gridSlimes.map((s) =>
      s.id === slimeInstanceId ? { ...s, row, col } : s,
    ),
  };
}

const SELL_VALUE_BY_STAR: Record<SlimeStarLevel, number> = {
  1: 50,
  2: 160,
  3: 480,
  4: 1400,
  5: 4000,
};

export function getSellValue(starLevel: SlimeStarLevel, stackCount = 1): number {
  return (SELL_VALUE_BY_STAR[starLevel] ?? 50) * Math.max(1, stackCount);
}

export function sellSlime(
  state: BattleState,
  slimeInstanceId: string,
): { state: BattleState; goldGained: number } {
  const target = state.gridSlimes.find((s) => s.id === slimeInstanceId);
  if (!target) return { state, goldGained: 0 };

  const refund = getSellValue(target.starLevel, target.stackCount ?? 1);
  const seq = state.nextEntitySeq;
  return {
    goldGained: refund,
    state: {
      ...state,
      gold: state.gold + refund,
      gridSlimes: state.gridSlimes.filter((s) => s.id !== slimeInstanceId),
      selectedSlimeId: state.selectedSlimeId === slimeInstanceId ? null : state.selectedSlimeId,
      floatingBubbles: [
        ...state.floatingBubbles,
        {
          id: `bub_${seq}`,
          x: target.col + 0.5,
          y: target.row + 0.3,
          text: `+${refund}G`,
          color: '#facc15',
          ttl: 1.0,
          maxTtl: 1.0,
        },
      ],
      nextEntitySeq: seq + 1,
    },
  };
}

export function purchaseBattleUpgrade(
  state: BattleState,
  kind: 'atk' | 'spd' | 'gold',
): { state: BattleState; upgraded: boolean; cost: number; maxed?: boolean } {
  const currentLevel =
    kind === 'atk'
      ? state.upgrades.atkLevel
      : kind === 'spd'
        ? state.upgrades.spdLevel
        : state.upgrades.goldLevel;
  const cost = getBattleUpgradeCost(currentLevel);
  if (isBattleUpgradeMaxed(currentLevel)) {
    return { state, upgraded: false, cost, maxed: true };
  }
  if (state.gold < cost || state.isGameOver) {
    return { state, upgraded: false, cost };
  }
  const upgrades = { ...state.upgrades };
  if (kind === 'atk') upgrades.atkLevel += 1;
  if (kind === 'spd') upgrades.spdLevel += 1;
  if (kind === 'gold') upgrades.goldLevel += 1;

  return {
    upgraded: true,
    cost,
    state: {
      ...state,
      gold: state.gold - cost,
      goldSpent: state.goldSpent + cost,
      upgrades,
    },
  };
}

export function unlockMineSlot(
  state: BattleState,
  slotIndex: number,
): { state: BattleState; unlocked: boolean } {
  const slot = state.mineSlots[slotIndex];
  if (!slot || slot.unlocked || state.gold < slot.unlockCost || state.isGameOver) {
    return { state, unlocked: false };
  }
  const prevUnlocked = slotIndex === 0 || state.mineSlots[slotIndex - 1]?.unlocked;
  if (!prevUnlocked) {
    return { state, unlocked: false };
  }

  return {
    unlocked: true,
    state: {
      ...state,
      gold: state.gold - slot.unlockCost,
      goldSpent: state.goldSpent + slot.unlockCost,
      mineSlots: state.mineSlots.map((m) =>
        m.slotIndex === slotIndex ? { ...m, unlocked: true } : m,
      ),
    },
  };
}

export function assignSlimeToMine(
  state: BattleState,
  slimeInstanceId: string,
  slotIndex: number,
): { state: BattleState; assigned: boolean } {
  const slime = state.gridSlimes.find((s) => s.id === slimeInstanceId);
  const slot = state.mineSlots[slotIndex];
  if (!slime || !slot || !slot.unlocked || slot.assignedSlimeId !== null) {
    return { state, assigned: false };
  }

  const mineCfg = MINE_STATS_BY_STAR[slime.starLevel];
  const cycleSeconds = mineCfg.cycleSeconds;
  const payoutAmount = mineCfg.payoutAmount;
  const stackCount = Math.max(1, slime.stackCount ?? 1);
  const nextGrid =
    stackCount > 1
      ? state.gridSlimes.map((s) =>
          s.id === slimeInstanceId ? { ...s, stackCount: stackCount - 1 } : s,
        )
      : state.gridSlimes.filter((s) => s.id !== slimeInstanceId);

  return {
    assigned: true,
    state: {
      ...state,
      gridSlimes: nextGrid,
      selectedSlimeId:
        stackCount === 1 && state.selectedSlimeId === slimeInstanceId ? null : state.selectedSlimeId,
      mineSlots: state.mineSlots.map((m) =>
        m.slotIndex === slotIndex
          ? {
              ...m,
              assignedSlimeId: slime.slimeId,
              assignedStarLevel: slime.starLevel,
              progress: 0,
              cycleSeconds,
              payoutAmount,
            }
          : m,
      ),
    },
  };
}

const ENEMY_ELEMENTS: ElementType[] = ['Fire', 'Ice', 'Lightning', 'Nature', 'Earth', 'Arcane'];

export function spawnEnemyForRound(
  round: number,
  seq: number,
  forceBoss: boolean,
  rng: () => number,
): DarkSlimeEnemy {
  let variant: EnemyVariant = 'standard';
  if (forceBoss) {
    variant = getBossVariantForRound(round);
  } else {
    const roll = rng();
    if (round >= 8) {
      if (roll < 0.16) variant = 'berserker';
      else if (roll < 0.34) variant = 'specter';
      else if (roll < 0.54) variant = 'armored';
      else if (roll < 0.72) variant = 'fast';
      else if (roll < 0.86) variant = 'swarm';
      else variant = 'standard';
    } else if (round >= 6) {
      if (roll < 0.2) variant = 'specter';
      else if (roll < 0.42) variant = 'armored';
      else if (roll < 0.62) variant = 'fast';
      else if (roll < 0.8) variant = 'swarm';
      else variant = 'standard';
    } else if (round >= 4) {
      if (roll < 0.24) variant = 'armored';
      else if (roll < 0.48) variant = 'fast';
      else if (roll < 0.7) variant = 'swarm';
      else variant = 'standard';
    } else if (round >= 3) {
      if (roll < 0.34) variant = 'fast';
      else if (roll < 0.6) variant = 'swarm';
      else variant = 'standard';
    } else if (round >= 2) {
      if (roll < 0.42) variant = 'fast';
      else variant = 'standard';
    }
  }

  const baseHp = getRoundBaseEnemyHp(round);
  const goldScale = getRoundGoldScale(round);
  const heavyArmor = Math.min(0.32, 0.22 + Math.floor(round / 10) * 0.02);
  const initialDist = -1.6;
  const pos = getPerimeterPosition(initialDist);
  const elemIdx = Math.min(
    ENEMY_ELEMENTS.length - 1,
    Math.floor(((seq + Math.floor(rng() * 4)) % ENEMY_ELEMENTS.length + ENEMY_ELEMENTS.length) % ENEMY_ELEMENTS.length),
  );
  const element = ENEMY_ELEMENTS[elemIdx];
  const tier = Math.max(1, Math.floor(round / 10));

  switch (variant) {
    case 'boss':
      return {
        id: `enemy_${seq}`,
        variant: 'boss',
        element,
        pathDist: initialDist,
        x: pos.x,
        y: pos.y,
        yOffset: 0,
        hp: Math.round(baseHp * 10),
        maxHp: Math.round(baseHp * 10),
        speed: 1.35 + Math.min(0.3, tier * 0.05),
        armor: heavyArmor,
        goldReward: Math.round(65 * goldScale),
        orichalcumDrop: Math.round((4 + tier * 2) * ORI_EARN_MULTIPLIER),
        hitFlashTimer: 0,
        slowTimer: 0,
        freezeTimer: 0,
        shockTimer: 0,
        burnTimer: 0,
        burnDps: 0,
      };
    case 'boss_titan':
      return {
        id: `enemy_${seq}`,
        variant: 'boss_titan',
        element,
        pathDist: initialDist,
        x: pos.x,
        y: pos.y,
        yOffset: 0,
        hp: Math.round(baseHp * 14),
        maxHp: Math.round(baseHp * 14),
        speed: 1.12 + Math.min(0.25, tier * 0.04),
        armor: Math.min(0.42, 0.35 + tier * 0.015),
        goldReward: Math.round(85 * goldScale),
        orichalcumDrop: Math.round((5 + tier * 2) * ORI_EARN_MULTIPLIER),
        hitFlashTimer: 0,
        slowTimer: 0,
        freezeTimer: 0,
        shockTimer: 0,
        burnTimer: 0,
        burnDps: 0,
      };
    case 'boss_phantom':
      return {
        id: `enemy_${seq}`,
        variant: 'boss_phantom',
        element,
        pathDist: initialDist,
        x: pos.x,
        y: pos.y,
        yOffset: 0,
        hp: Math.round(baseHp * 9.5),
        maxHp: Math.round(baseHp * 9.5),
        speed: 1.78 + Math.min(0.35, tier * 0.05),
        armor: Math.min(0.28, 0.18 + tier * 0.02),
        goldReward: Math.round(80 * goldScale),
        orichalcumDrop: Math.round((5 + tier * 2) * ORI_EARN_MULTIPLIER),
        hitFlashTimer: 0,
        slowTimer: 0,
        freezeTimer: 0,
        shockTimer: 0,
        burnTimer: 0,
        burnDps: 0,
      };
    case 'boss_overlord':
      return {
        id: `enemy_${seq}`,
        variant: 'boss_overlord',
        element,
        pathDist: initialDist,
        x: pos.x,
        y: pos.y,
        yOffset: 0,
        hp: Math.round(baseHp * 15.5),
        maxHp: Math.round(baseHp * 15.5),
        speed: 1.45 + Math.min(0.35, tier * 0.05),
        armor: Math.min(0.4, 0.3 + tier * 0.02),
        goldReward: Math.round(110 * goldScale),
        orichalcumDrop: Math.round((7 + tier * 3) * ORI_EARN_MULTIPLIER),
        hitFlashTimer: 0,
        slowTimer: 0,
        freezeTimer: 0,
        shockTimer: 0,
        burnTimer: 0,
        burnDps: 0,
      };
    case 'berserker':
      return {
        id: `enemy_${seq}`,
        variant: 'berserker',
        element,
        pathDist: initialDist,
        x: pos.x,
        y: pos.y,
        yOffset: (rng() - 0.5) * 0.08,
        hp: Math.round(baseHp * 2.35),
        maxHp: Math.round(baseHp * 2.35),
        speed: 1.85 + Math.min(0.5, (round - 1) * 0.025),
        armor: Math.min(0.16, 0.1 + Math.floor(round / 15) * 0.02),
        goldReward: Math.round(15 * goldScale),
        orichalcumDrop: rng() < 0.25 * ORI_EARN_MULTIPLIER ? 1 : 0,
        hitFlashTimer: 0,
        slowTimer: 0,
        freezeTimer: 0,
        shockTimer: 0,
        burnTimer: 0,
        burnDps: 0,
      };
    case 'specter':
      return {
        id: `enemy_${seq}`,
        variant: 'specter',
        element,
        pathDist: initialDist,
        x: pos.x,
        y: pos.y,
        yOffset: (rng() - 0.5) * 0.12,
        hp: Math.round(baseHp * 1.25),
        maxHp: Math.round(baseHp * 1.25),
        speed: 2.35 + Math.min(0.7, (round - 1) * 0.032),
        armor: Math.min(0.18, 0.12 + Math.floor(round / 15) * 0.02),
        goldReward: Math.round(10 * goldScale),
        orichalcumDrop: rng() < 0.16 * ORI_EARN_MULTIPLIER ? 1 : 0,
        hitFlashTimer: 0,
        slowTimer: 0,
        freezeTimer: 0,
        shockTimer: 0,
        burnTimer: 0,
        burnDps: 0,
      };
    case 'armored':
      return {
        id: `enemy_${seq}`,
        variant: 'armored',
        element,
        pathDist: initialDist,
        x: pos.x,
        y: pos.y,
        yOffset: (rng() - 0.5) * 0.1,
        hp: Math.round(baseHp * 1.95),
        maxHp: Math.round(baseHp * 1.95),
        speed: 1.55 + Math.min(0.35, (round - 1) * 0.018),
        armor: heavyArmor,
        goldReward: Math.round(12 * goldScale),
        orichalcumDrop: rng() < 0.22 * ORI_EARN_MULTIPLIER ? 1 : 0,
        hitFlashTimer: 0,
        slowTimer: 0,
        freezeTimer: 0,
        shockTimer: 0,
        burnTimer: 0,
        burnDps: 0,
      };
    case 'swarm':
      return {
        id: `enemy_${seq}`,
        variant: 'swarm',
        element,
        pathDist: initialDist,
        x: pos.x,
        y: pos.y,
        yOffset: (rng() - 0.5) * 0.18,
        hp: Math.round(baseHp * 0.58),
        maxHp: Math.round(baseHp * 0.58),
        speed: 2.95 + Math.min(0.95, (round - 1) * 0.045),
        armor: 0,
        goldReward: Math.round(5 * goldScale),
        orichalcumDrop: round >= 8 && rng() < 0.05 * ORI_EARN_MULTIPLIER ? 1 : 0,
        hitFlashTimer: 0,
        slowTimer: 0,
        freezeTimer: 0,
        shockTimer: 0,
        burnTimer: 0,
        burnDps: 0,
      };
    case 'fast':
      return {
        id: `enemy_${seq}`,
        variant: 'fast',
        element,
        pathDist: initialDist,
        x: pos.x,
        y: pos.y,
        yOffset: (rng() - 0.5) * 0.12,
        hp: Math.round(baseHp * 0.8),
        maxHp: Math.round(baseHp * 0.8),
        speed: 2.55 + Math.min(0.9, (round - 1) * 0.04),
        armor: 0,
        goldReward: Math.round(7 * goldScale),
        orichalcumDrop: round >= 6 && rng() < 0.09 * ORI_EARN_MULTIPLIER ? 1 : 0,
        hitFlashTimer: 0,
        slowTimer: 0,
        freezeTimer: 0,
        shockTimer: 0,
        burnTimer: 0,
        burnDps: 0,
      };
    case 'standard':
    default:
      return {
        id: `enemy_${seq}`,
        variant: 'standard',
        element,
        pathDist: initialDist,
        x: pos.x,
        y: pos.y,
        yOffset: (rng() - 0.5) * 0.1,
        hp: baseHp,
        maxHp: baseHp,
        speed: 1.95 + Math.min(0.75, (round - 1) * 0.03),
        armor: 0,
        goldReward: Math.round(6 * goldScale),
        orichalcumDrop: round >= 8 && rng() < 0.04 * ORI_EARN_MULTIPLIER ? 1 : 0,
        hitFlashTimer: 0,
        slowTimer: 0,
        freezeTimer: 0,
        shockTimer: 0,
        burnTimer: 0,
        burnDps: 0,
      };
  }
}

export interface BattleStepEvents {
  shotsFired: number;
  shotElement: ElementType | null;
  effectTriggered:
    | 'burn'
    | 'freeze'
    | 'chain_lightning'
    | 'poison'
    | 'shatter'
    | 'arcane_nova'
    | null;
  critHits: number;
  advantageHits: number;
  enemiesKilled: number;
  bossSpawned: boolean;
  bossDefeated: boolean;
  heartsLost: number;
  roundCleared: boolean;
  fastCleared: boolean;
  minePayouts: number;
  mineBonusOrichalcum: number;
  gameOverTriggered: boolean;
}

export function stepBattleSimulation(
  prev: BattleState,
  rawDt: number,
  ownedSlimes: Record<string, OwnedSlimeData>,
  rng: () => number = Math.random,
): { state: BattleState; events: BattleStepEvents } {
  const emptyEvents: BattleStepEvents = {
    shotsFired: 0,
    shotElement: null,
    effectTriggered: null,
    critHits: 0,
    advantageHits: 0,
    enemiesKilled: 0,
    bossSpawned: false,
    bossDefeated: false,
    heartsLost: 0,
    roundCleared: false,
    fastCleared: false,
    minePayouts: 0,
    mineBonusOrichalcum: 0,
    gameOverTriggered: false,
  };

  if (prev.paused || prev.isGameOver) {
    return { state: prev, events: emptyEvents };
  }

  const clampedDt = Math.min(rawDt, 0.05) * prev.speedMultiplier;
  if (clampedDt <= 0) {
    return { state: prev, events: emptyEvents };
  }

  let seq = prev.nextEntitySeq;
  let gold = prev.gold;
  let orichalcumEarned = prev.orichalcumEarned;
  let bonusOrichalcumEarned = prev.bonusOrichalcumEarned;
  let kills = prev.kills;
  let bossesDefeated = prev.bossesDefeated;
  let hearts = prev.hearts;
  let round = prev.round;
  let roundTimer = prev.roundTimer - clampedDt;
  let spawnTimer = prev.spawnTimer - clampedDt;
  let enemiesRemainingInWave = prev.enemiesRemainingInWave;
  let bossSpawnedThisRound = prev.bossSpawnedThisRound;

  const goldMultiplier =
    (1 + Math.max(0, prev.upgrades.goldLevel - 1) * (UPGRADE_GOLD_PCT_PER_LV / 100)) *
    (1 + Math.max(0, prev.operatorGoldBonusPct ?? 0) / 100);
  const events: BattleStepEvents = { ...emptyEvents };

  const floatingBubbles: BattleState['floatingBubbles'] = [];
  for (const b of prev.floatingBubbles) {
    const nextTtl = b.ttl - clampedDt;
    if (nextTtl > 0) {
      floatingBubbles.push({ ...b, ttl: nextTtl });
    }
  }
  if (floatingBubbles.length > 18) {
    floatingBubbles.splice(0, floatingBubbles.length - 18);
  }

  const lightningArcs: LightningArc[] = [];
  for (const a of prev.lightningArcs) {
    const nextTtl = a.ttl - clampedDt;
    if (nextTtl > 0) {
      lightningArcs.push({ ...a, ttl: nextTtl });
    }
  }
  if (lightningArcs.length > 12) {
    lightningArcs.splice(0, lightningArcs.length - 12);
  }

  // 1. Spawn Dark Slimes onto the perimeter loop (from bottom-left)
  const enemies = prev.enemies.map((e) => ({ ...e }));
  const spawnInterval = Math.max(0.36, 1.15 - (round - 1) * 0.04);
  if (enemiesRemainingInWave > 0 && spawnTimer <= 0) {
    const isBossRound = round % 10 === 0;
    const waveTotal = getWaveEnemyCount(round);
    const shouldSpawnBoss =
      isBossRound && !bossSpawnedThisRound && enemiesRemainingInWave <= Math.max(1, waveTotal - 2);
    const spawned = spawnEnemyForRound(round, seq++, shouldSpawnBoss, rng);
    if (shouldSpawnBoss) {
      bossSpawnedThisRound = true;
      events.bossSpawned = true;
      floatingBubbles.push({
        id: `bub_boss_${seq++}`,
        x: 4.0,
        y: 1.2,
        text: `BOSS WAVE RD ${round}!`,
        color: '#fda4af',
        ttl: 1.8,
        maxTtl: 1.8,
      });
    }
    enemies.push(spawned);
    enemiesRemainingInWave -= 1;
    spawnTimer = spawnInterval;
  }

  // 2. Mine production (Gold + rare small chance for Bonus Orichalcum)
  const mineSlots = prev.mineSlots.map((slot) => {
    if (!slot.unlocked || !slot.assignedSlimeId) return slot;
    let nextProgress = slot.progress + clampedDt / slot.cycleSeconds;
    if (nextProgress >= 1) {
      nextProgress -= 1;
      const earned = Math.round(slot.payoutAmount * goldMultiplier);
      gold += earned;
      events.minePayouts += 1;

      const star = slot.assignedStarLevel;
      const bonusChance = MINE_BONUS_ORICHALCUM_CHANCE_BY_STAR[star] ?? 0.04;
      if (rng() < bonusChance) {
        const bonusOri = MINE_BONUS_ORICHALCUM_AMOUNT_BY_STAR[star] ?? 2;
        bonusOrichalcumEarned += bonusOri;
        events.mineBonusOrichalcum += bonusOri;
        floatingBubbles.push({
          id: `bub_mine_${seq++}`,
          x: 9.2 + slot.slotIndex * 0.1,
          y: 3.6 + slot.slotIndex * 0.3,
          text: `+${earned}G +${bonusOri} BONUS O!`,
          color: '#e9d5ff',
          ttl: 1.5,
          maxTtl: 1.5,
        });
      } else {
        floatingBubbles.push({
          id: `bub_mine_${seq++}`,
          x: 9.2 + slot.slotIndex * 0.1,
          y: 3.6 + slot.slotIndex * 0.3,
          text: `+${earned}G`,
          color: '#fde047',
          ttl: 1.25,
          maxTtl: 1.25,
        });
      }
    }
    return { ...slot, progress: nextProgress };
  });

  // 3. Move enemies continuously around the perimeter path (no mid-round leak damage before timer ends)
  const survivingEnemies: DarkSlimeEnemy[] = [];
  for (const enemy of enemies) {
    enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - clampedDt);
    enemy.slowTimer = Math.max(0, enemy.slowTimer - clampedDt);
    enemy.freezeTimer = Math.max(0, enemy.freezeTimer - clampedDt);
    enemy.shockTimer = Math.max(0, enemy.shockTimer - clampedDt);
    if (enemy.burnTimer > 0) {
      enemy.burnTimer = Math.max(0, enemy.burnTimer - clampedDt);
      enemy.hp -= enemy.burnDps * clampedDt;
    }

    if (enemy.hp <= 0) {
      kills += 1;
      if (isBossEnemyVariant(enemy.variant)) {
        bossesDefeated += 1;
        events.bossDefeated = true;
      }
      events.enemiesKilled += 1;
      const droppedGold = Math.round(enemy.goldReward * goldMultiplier);
      gold += droppedGold;
      orichalcumEarned += enemy.orichalcumDrop;
      floatingBubbles.push({
        id: `bub_${seq++}`,
        x: Math.max(0.75, Math.min(GRID_COLS - 0.75, enemy.x)),
        y: Math.max(0.55, Math.min(GRID_ROWS - 0.15, enemy.y - 0.1)),
        text:
          enemy.orichalcumDrop > 0
            ? `+${droppedGold}G +${enemy.orichalcumDrop}O`
            : `+${droppedGold}G`,
        color: enemy.orichalcumDrop > 0 ? '#e9d5ff' : '#fde047',
        ttl: 0.95,
        maxTtl: 0.95,
      });
      continue;
    }

    const moveFactor =
      enemy.freezeTimer > 0
        ? 0
        : enemy.shockTimer > 0 || enemy.slowTimer > 0
          ? 0.55
          : 1;
    let nextDist = enemy.pathDist + enemy.speed * moveFactor * clampedDt;
    if (nextDist >= PERIMETER_LENGTH) {
      nextDist = nextDist % PERIMETER_LENGTH;
    }

    enemy.pathDist = nextDist;
    const pos = getPerimeterPosition(enemy.pathDist);
    enemy.x = pos.x;
    enemy.y = pos.y;
    survivingEnemies.push(enemy);
  }

  // 4. Guardian slime targeting & shooting across the stone pen
  const projectiles = prev.projectiles.map((p) => ({ ...p }));
  const gridSlimes = prev.gridSlimes.map((gs) => {
    const slimeDef = SLIME_MAP[gs.slimeId];
    if (!slimeDef) return gs;

    let cooldown = Math.max(0, gs.cooldown - clampedDt);
    const attackAnimTimer = Math.max(0, gs.attackAnimTimer - clampedDt);
    const spawnPopTimer = Math.max(0, gs.spawnPopTimer - clampedDt);
    let nextAnimTimer = attackAnimTimer;

    if (cooldown <= 0 && survivingEnemies.length > 0 && hearts > 0) {
      const sx = gs.col + 0.5;
      const sy = gs.row + 0.5;
      const effectiveRange = getEffectiveSlimeRange(slimeDef, gs.starLevel);
      let bestTarget: DarkSlimeEnemy | null = null;
      let bestDist = Infinity;
      for (const enemy of survivingEnemies) {
        const dx = enemy.x - sx;
        const dy = enemy.y + enemy.yOffset - sy;
        const dist = Math.hypot(dx, dy);
        if (dist <= effectiveRange && dist < bestDist) {
          bestDist = dist;
          bestTarget = enemy;
        }
      }

      if (bestTarget) {
        const stats = getEffectiveSlimeStats(
          slimeDef,
          gs.starLevel,
          ownedSlimes[gs.slimeId],
          prev.upgrades,
          gs.stackCount ?? 1,
          prev.operatorAtkBonusPct ?? 0,
        );
        cooldown = 1 / Math.max(0.2, stats.spd);
        nextAnimTimer = 0.18;
        events.shotsFired += 1;
        events.shotElement = slimeDef.element;
        projectiles.push({
          id: `proj_${seq++}`,
          slimeId: gs.slimeId,
          sourceStarLevel: gs.starLevel,
          element: slimeDef.element,
          x: sx,
          y: sy,
          targetEnemyId: bestTarget.id,
          damage: stats.atk,
          critChance: stats.critChance,
          critDamage: stats.critDamage,
          speed: slimeDef.projectileSpeed,
          color: ELEMENT_META[slimeDef.element].projectileColor,
          sourceSlimeInstanceId: gs.id,
        });
      }
    }

    return {
      ...gs,
      cooldown,
      attackAnimTimer: nextAnimTimer,
      spawnPopTimer,
    };
  });

  // 5. Move projectiles & resolve hits (with Crit + Element Advantage)
  const activeProjectiles = [];
  const enemyMap = new Map<string, DarkSlimeEnemy>();
  for (const e of survivingEnemies) {
    enemyMap.set(e.id, e);
  }
  const killCreditBySlime: Record<string, number> = {};

  const creditEnemyDeath = (victim: DarkSlimeEnemy, sourceSlimeInstanceId: string) => {
    enemyMap.delete(victim.id);
    kills += 1;
    if (isBossEnemyVariant(victim.variant)) {
      bossesDefeated += 1;
      events.bossDefeated = true;
    }
    events.enemiesKilled += 1;
    killCreditBySlime[sourceSlimeInstanceId] =
      (killCreditBySlime[sourceSlimeInstanceId] ?? 0) + 1;
    const droppedGold = Math.round(victim.goldReward * goldMultiplier);
    gold += droppedGold;
    orichalcumEarned += victim.orichalcumDrop;

    floatingBubbles.push({
      id: `bub_${seq++}`,
      x: Math.max(0.75, Math.min(GRID_COLS - 0.75, victim.x)),
      y: Math.max(0.55, Math.min(GRID_ROWS - 0.15, victim.y - 0.1)),
      text:
        victim.orichalcumDrop > 0
          ? `+${droppedGold}G +${victim.orichalcumDrop}O`
          : `+${droppedGold}G`,
      color: victim.orichalcumDrop > 0 ? '#e9d5ff' : '#fde047',
      ttl: 0.95,
      maxTtl: 0.95,
    });
  };

  for (const proj of projectiles) {
    const target = enemyMap.get(proj.targetEnemyId);
    if (!target) continue;

    const tx = target.x;
    const ty = target.y + target.yOffset;
    const dx = tx - proj.x;
    const dy = ty - proj.y;
    const dist = Math.hypot(dx, dy);
    const step = proj.speed * clampedDt;

    if (dist <= step + 0.25) {
      const elemMult = getElementAdvantageMultiplier(proj.element, target.element);
      const hasAdvantage = elemMult > 1;
      const isCrit = rng() * 100 < (proj.critChance ?? 0);
      const critMult = isCrit ? (proj.critDamage ?? 150) / 100 : 1;
      const dmg = Math.max(
        1,
        Math.round(proj.damage * Math.max(0.1, 1 - target.armor) * elemMult * critMult),
      );
      target.hp -= dmg;
      target.hitFlashTimer = 0.08;

      if (isCrit) events.critHits += 1;
      if (hasAdvantage) events.advantageHits += 1;

      if ((hasAdvantage || isCrit) && floatingBubbles.length < 18) {
        floatingBubbles.push({
          id: `bub_hit_${seq++}`,
          x: Math.max(0.6, Math.min(GRID_COLS - 0.6, target.x)),
          y: Math.max(0.45, Math.min(GRID_ROWS - 0.2, target.y - 0.22)),
          text:
            hasAdvantage && isCrit
              ? `ADV! CRIT ${dmg}`
              : hasAdvantage
                ? `ADV! ×1.2`
                : `CRIT! ${dmg}`,
          color: hasAdvantage ? '#86efac' : '#fde047',
          ttl: 0.55,
          maxTtl: 0.55,
        });
      }

      const slimeDef = SLIME_MAP[proj.slimeId];
      const eff = slimeDef ? getEffectiveSlimeEffect(slimeDef, proj.sourceStarLevel ?? 1) : null;
      if (eff && eff.type !== 'none' && rng() * 100 < eff.chancePct) {
        events.effectTriggered = eff.type;
        if (eff.type === 'chain_lightning') {
          target.shockTimer = Math.max(target.shockTimer, eff.durationSec);
          const maxChains = Math.max(0, eff.targets - 1);
          const nearby: Array<{ enemy: DarkSlimeEnemy; distSq: number }> = [];
          if (maxChains > 0) {
            const maxDistSq = 2.8 * 2.8;
            for (const other of enemyMap.values()) {
              if (other.id === target.id || other.hp <= 0) continue;
              const dxChain = other.x - target.x;
              const dyChain = other.y - target.y;
              const distSq = dxChain * dxChain + dyChain * dyChain;
              if (distSq <= maxDistSq) {
                nearby.push({ enemy: other, distSq });
              }
            }
            if (nearby.length > 1) {
              nearby.sort((a, b) => a.distSq - b.distSq);
            }
            if (nearby.length > maxChains) {
              nearby.length = maxChains;
            }
          }

          const arcPoints: Array<{ x: number; y: number }> = [
            { x: target.x, y: target.y + target.yOffset },
          ];
          for (const { enemy: chained } of nearby) {
            arcPoints.push({ x: chained.x, y: chained.y + chained.yOffset });
            const chainElemMult = getElementAdvantageMultiplier(proj.element, chained.element);
            const chainDmg = Math.max(
              1,
              Math.round(proj.damage * 0.72 * Math.max(0.1, 1 - chained.armor) * chainElemMult),
            );
            chained.hp -= chainDmg;
            chained.hitFlashTimer = 0.08;
            chained.shockTimer = Math.max(chained.shockTimer, eff.durationSec);
            if (chained.hp <= 0) {
              creditEnemyDeath(chained, proj.sourceSlimeInstanceId);
            }
          }
          if (arcPoints.length >= 2) {
            if (lightningArcs.length >= 12) {
              lightningArcs.shift();
            }
            lightningArcs.push({
              id: `arc_${seq++}`,
              points: arcPoints,
              ttl: 0.25,
              maxTtl: 0.25,
            });
          }
        } else if (eff.type === 'burn') {
          target.burnTimer = Math.max(target.burnTimer, eff.durationSec);
          const burnScale = 0.35 + ((proj.sourceStarLevel ?? 1) - 1) * 0.13;
          target.burnDps = Math.max(target.burnDps, proj.damage * burnScale);
        } else if (eff.type === 'poison') {
          target.burnTimer = Math.max(target.burnTimer, eff.durationSec);
          target.slowTimer = Math.max(target.slowTimer, 0.85);
          const poisonScale = 0.3 + ((proj.sourceStarLevel ?? 1) - 1) * 0.11;
          target.burnDps = Math.max(target.burnDps, proj.damage * poisonScale);
        } else if (eff.type === 'freeze') {
          target.freezeTimer = Math.max(target.freezeTimer, eff.durationSec);
        } else if (eff.type === 'shatter') {
          target.armor = Math.max(0, Number((target.armor - 0.12).toFixed(2)));
          target.slowTimer = Math.max(target.slowTimer, eff.durationSec);
        } else if (eff.type === 'arcane_nova') {
          target.shockTimer = Math.max(target.shockTimer, eff.durationSec);
          const maxSplash = Math.max(1, eff.targets - 1);
          const splashDistSq = 2.5 * 2.5;
          const nearby: Array<{ enemy: DarkSlimeEnemy; distSq: number }> = [];
          for (const other of enemyMap.values()) {
            if (other.id === target.id || other.hp <= 0) continue;
            const dxNova = other.x - target.x;
            const dyNova = other.y - target.y;
            const distSq = dxNova * dxNova + dyNova * dyNova;
            if (distSq <= splashDistSq) nearby.push({ enemy: other, distSq });
          }
          nearby.sort((a, b) => a.distSq - b.distSq);
          for (const { enemy: splashed } of nearby.slice(0, maxSplash)) {
            const novaElemMult = getElementAdvantageMultiplier(proj.element, splashed.element);
            const novaDmg = Math.max(
              1,
              Math.round(proj.damage * 0.65 * Math.max(0.1, 1 - splashed.armor) * novaElemMult),
            );
            splashed.hp -= novaDmg;
            splashed.hitFlashTimer = 0.08;
            splashed.shockTimer = Math.max(splashed.shockTimer, eff.durationSec);
            if (splashed.hp <= 0) {
              creditEnemyDeath(splashed, proj.sourceSlimeInstanceId);
            }
          }
        }
      }

      if (target.hp <= 0 && enemyMap.has(target.id)) {
        creditEnemyDeath(target, proj.sourceSlimeInstanceId);
      }
    } else {
      proj.x += (dx / dist) * step;
      proj.y += (dy / dist) * step;
      activeProjectiles.push(proj);
    }
  }

  const finalEnemies = Array.from(enemyMap.values());
  const finalProjectiles = activeProjectiles;

  // 6. Round progression (heart damage is dealt ONLY when round timer expires from remaining slimes)
  if (hearts > 0) {
    const fastCleared = enemiesRemainingInWave === 0 && finalEnemies.length === 0;
    const timerExpired = roundTimer <= 0;
    if (fastCleared || timerExpired) {
      if (!fastCleared && timerExpired) {
        let remainingPenalty = enemiesRemainingInWave;
        const remainingCount = enemiesRemainingInWave + finalEnemies.length;
        for (const e of finalEnemies) {
          remainingPenalty += isBossEnemyVariant(e.variant) ? 3 : 1;
        }
        const actualLost = Math.min(hearts, remainingPenalty);
        hearts = Math.max(0, hearts - remainingPenalty);
        events.heartsLost += actualLost;
        if (actualLost > 0) {
          floatingBubbles.push({
            id: `bub_timeup_${seq++}`,
            x: 4.0,
            y: 0.9,
            text: `TIME UP! -${actualLost} ♥ (${remainingCount} LEFT)`,
            color: '#fb7185',
            ttl: 1.85,
            maxTtl: 1.85,
          });
        }
        // Clear expired wave slimes once their timeout penalty has been applied
        finalEnemies.length = 0;
        enemiesRemainingInWave = 0;
      }

      if (hearts > 0) {
        const clearedRound = round;
        const roundBonus = getRoundClearBonusGold(
          clearedRound,
          prev.upgrades.goldLevel,
          prev.operatorGoldBonusPct ?? 0,
        );
        round += 1;
        roundTimer = prev.roundDuration;
        enemiesRemainingInWave = getWaveEnemyCount(round);
        bossSpawnedThisRound = false;
        spawnTimer = 0.55;
        events.roundCleared = true;
        events.fastCleared = fastCleared;
        gold += roundBonus;
        const isNextBossRound = round % 10 === 0;
        floatingBubbles.push({
          id: `bub_${seq++}`,
          x: 4.0,
          y: 1.8,
          text: isNextBossRound
            ? `BOSS ROUND ${round}! +${roundBonus}G`
            : fastCleared
              ? `FAST CLEAR! RD ${round} +${roundBonus}G`
              : `ROUND ${round}! +${roundBonus}G`,
          color: isNextBossRound ? '#fda4af' : fastCleared ? '#86efac' : '#fef08a',
          ttl: isNextBossRound ? 1.9 : 1.5,
          maxTtl: isNextBossRound ? 1.9 : 1.5,
        });
      } else {
        roundTimer = 0;
      }
    }
  } else {
    roundTimer = Math.max(0, roundTimer);
  }

  const finalGridSlimes = gridSlimes.map((gs) =>
    killCreditBySlime[gs.id]
      ? { ...gs, kills: gs.kills + killCreditBySlime[gs.id] }
      : gs,
  );

  const isGameOver = hearts <= 0;
  if (isGameOver && !prev.isGameOver) {
    events.gameOverTriggered = true;
  }

  return {
    events,
    state: {
      ...prev,
      round,
      roundTimer,
      hearts,
      gold,
      orichalcumEarned,
      bonusOrichalcumEarned,
      kills,
      bossesDefeated,
      spawnTimer,
      enemiesRemainingInWave,
      bossSpawnedThisRound,
      gridSlimes: finalGridSlimes,
      enemies: finalEnemies,
      projectiles: finalProjectiles,
      lightningArcs,
      floatingBubbles,
      mineSlots,
      isGameOver,
      elapsedSeconds: prev.elapsedSeconds + clampedDt,
      nextEntitySeq: seq,
    },
  };
}
