import type { ElementType, RarityTier, SlimeDefinition, SlimeStarLevel } from './types';

export const RARITY_BASE_STATS: Record<
  RarityTier,
  {
    baseAtk: number;
    baseSpd: number;
    rangeTiles: number;
    critChance: number;
    critDamage: number;
  }
> = {
  Common: {
    baseAtk: 10,
    baseSpd: 1.0,
    rangeTiles: 2.2,
    critChance: 5,
    critDamage: 150,
  },
  Rare: {
    baseAtk: 14,
    baseSpd: 1.05,
    rangeTiles: 2.3,
    critChance: 8,
    critDamage: 160,
  },
  Epic: {
    baseAtk: 20,
    baseSpd: 1.1,
    rangeTiles: 2.5,
    critChance: 12,
    critDamage: 175,
  },
  Legendary: {
    baseAtk: 30,
    baseSpd: 1.15,
    rangeTiles: 2.7,
    critChance: 18,
    critDamage: 200,
  },
};

export const SLIME_CATALOG: SlimeDefinition[] = [
  // === COMMON (4, player starts with first 3 free) ===
  {
    id: 'cinder_pop',
    name: 'Cinder Pop',
    title: 'Spark Fuse',
    element: 'Fire',
    rarity: 'Common',
    ...RARITY_BASE_STATS.Common,
    elementBonusPct: 0,
    projectileSpeed: 8.2,
    primaryColor: '#f97316',
    secondaryColor: '#c2410c',
    highlightColor: '#ffedd5',
    accessory: 'flame',
    description: 'Peppy pyro recruit firing warm embers with a light burn chance.',
    effectType: 'burn',
    effectBaseChancePct: 18,
    effectChancePerLevelPct: 10,
    effectBaseDurationSec: 2.0,
    effectDurationPerLevelSec: 0.9,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0,
  },
  {
    id: 'aqua_shell',
    name: 'Glacier Shell',
    title: 'Chill Guard',
    element: 'Ice',
    rarity: 'Common',
    ...RARITY_BASE_STATS.Common,
    elementBonusPct: 0,
    projectileSpeed: 8.2,
    primaryColor: '#38bdf8',
    secondaryColor: '#0369a1',
    highlightColor: '#e0f2fe',
    accessory: 'crystal',
    description: 'Bubbly frost diver launching chilled bolts that briefly freeze foes.',
    effectType: 'freeze',
    effectBaseChancePct: 16,
    effectChancePerLevelPct: 9,
    effectBaseDurationSec: 1.0,
    effectDurationPerLevelSec: 0.55,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0,
  },
  {
    id: 'sprout_hop',
    name: 'Sprout Hop',
    title: 'Meadow Hopper',
    element: 'Nature',
    rarity: 'Common',
    ...RARITY_BASE_STATS.Common,
    elementBonusPct: 0,
    projectileSpeed: 8.3,
    primaryColor: '#4ade80',
    secondaryColor: '#15803d',
    highlightColor: '#dcfce7',
    accessory: 'leaf',
    description: 'Nimble forest guardian coating enemies in lingering spore poison.',
    effectType: 'poison',
    effectBaseChancePct: 22,
    effectChancePerLevelPct: 10,
    effectBaseDurationSec: 2.4,
    effectDurationPerLevelSec: 0.9,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0,
  },
  {
    id: 'volt_spark',
    name: 'Volt Spark',
    title: 'Static Dart',
    element: 'Lightning',
    rarity: 'Common',
    ...RARITY_BASE_STATS.Common,
    elementBonusPct: 0,
    projectileSpeed: 9.0,
    primaryColor: '#facc15',
    secondaryColor: '#ca8a04',
    highlightColor: '#fef9c3',
    accessory: 'bolt',
    description: 'Zippy spark sprite that arcs static shocks across nearby foes.',
    effectType: 'chain_lightning',
    effectBaseChancePct: 18,
    effectChancePerLevelPct: 10,
    effectBaseDurationSec: 0.55,
    effectDurationPerLevelSec: 0.25,
    effectBaseTargets: 2,
    effectTargetsPerLevel: 1,
  },

  // === RARE (4, includes existing Fire Slime & Ice Slime) ===
  {
    id: 'ember_pup',
    name: 'Fire Slime',
    title: 'Inferno Burn',
    element: 'Fire',
    rarity: 'Rare',
    ...RARITY_BASE_STATS.Rare,
    elementBonusPct: 0,
    projectileSpeed: 8.5,
    primaryColor: '#ef4444',
    secondaryColor: '#b91c1c',
    highlightColor: '#fee2e2',
    accessory: 'flame',
    spriteFolder: 'fire',
    description: 'High-impact pyro shots that ignite enemies with lingering fire burn.',
    effectType: 'burn',
    effectBaseChancePct: 24,
    effectChancePerLevelPct: 14,
    effectBaseDurationSec: 2.4,
    effectDurationPerLevelSec: 1.2,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0,
  },
  {
    id: 'frost_blossom',
    name: 'Ice Slime',
    title: 'Glacier Freeze',
    element: 'Ice',
    rarity: 'Rare',
    ...RARITY_BASE_STATS.Rare,
    elementBonusPct: 0,
    projectileSpeed: 8.6,
    primaryColor: '#38bdf8',
    secondaryColor: '#0284c7',
    highlightColor: '#e0f2fe',
    accessory: 'crystal',
    spriteFolder: 'ice',
    description: 'Steady frost bolts that freeze advancing enemies solid in their tracks.',
    effectType: 'freeze',
    effectBaseChancePct: 20,
    effectChancePerLevelPct: 13,
    effectBaseDurationSec: 1.3,
    effectDurationPerLevelSec: 0.75,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0,
  },
  {
    id: 'storm_lynx',
    name: 'Storm Lynx',
    title: 'Gale Spark',
    element: 'Lightning',
    rarity: 'Rare',
    ...RARITY_BASE_STATS.Rare,
    elementBonusPct: 0,
    projectileSpeed: 9.4,
    primaryColor: '#fde047',
    secondaryColor: '#a16207',
    highlightColor: '#fefce8',
    accessory: 'bolt',
    description: 'Fierce storm striker firing chained electric bolts with crisp precision.',
    effectType: 'chain_lightning',
    effectBaseChancePct: 22,
    effectChancePerLevelPct: 13,
    effectBaseDurationSec: 0.6,
    effectDurationPerLevelSec: 0.3,
    effectBaseTargets: 2,
    effectTargetsPerLevel: 1,
  },
  {
    id: 'clover_bloom',
    name: 'Clover Bloom',
    title: 'Bramble Mist',
    element: 'Nature',
    rarity: 'Rare',
    ...RARITY_BASE_STATS.Rare,
    elementBonusPct: 0,
    projectileSpeed: 8.6,
    primaryColor: '#22c55e',
    secondaryColor: '#166534',
    highlightColor: '#bbf7d0',
    accessory: 'leaf',
    description: 'Lucky grove guardian spreading thorny toxin that wears down heavy armor.',
    effectType: 'poison',
    effectBaseChancePct: 26,
    effectChancePerLevelPct: 13,
    effectBaseDurationSec: 2.8,
    effectDurationPerLevelSec: 1.1,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0,
  },

  // === EPIC (3, includes existing Lightning Slime) ===
  {
    id: 'sunny_hero',
    name: 'Lightning Slime',
    title: 'Chain Volt',
    element: 'Lightning',
    rarity: 'Epic',
    ...RARITY_BASE_STATS.Epic,
    elementBonusPct: 0,
    projectileSpeed: 9.8,
    primaryColor: '#facc15',
    secondaryColor: '#ca8a04',
    highlightColor: '#fef9c3',
    accessory: 'crown',
    spriteFolder: 'lightning',
    description: 'Rapid volt arcs that shock enemies and chain across multiple targets.',
    effectType: 'chain_lightning',
    effectBaseChancePct: 24,
    effectChancePerLevelPct: 14,
    effectBaseDurationSec: 0.7,
    effectDurationPerLevelSec: 0.35,
    effectBaseTargets: 3,
    effectTargetsPerLevel: 1,
  },
  {
    id: 'glacial_archon',
    name: 'Glacial Archon',
    title: 'Permafrost Seal',
    element: 'Ice',
    rarity: 'Epic',
    ...RARITY_BASE_STATS.Epic,
    elementBonusPct: 0,
    projectileSpeed: 9.0,
    primaryColor: '#22d3ee',
    secondaryColor: '#0e7490',
    highlightColor: '#cffafe',
    accessory: 'crown',
    description: 'Ancient glacier sentinel casting deep-freeze crystals with high crit power.',
    effectType: 'freeze',
    effectBaseChancePct: 24,
    effectChancePerLevelPct: 14,
    effectBaseDurationSec: 1.55,
    effectDurationPerLevelSec: 0.85,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0,
  },
  {
    id: 'terra_boulder',
    name: 'Moss Warden',
    title: 'Venom Bark',
    element: 'Nature',
    rarity: 'Epic',
    ...RARITY_BASE_STATS.Epic,
    elementBonusPct: 0,
    projectileSpeed: 8.8,
    primaryColor: '#10b981',
    secondaryColor: '#065f46',
    highlightColor: '#a7f3d0',
    accessory: 'helmet',
    description: 'Armored grove knight lobbing potent elder spores across long lanes.',
    effectType: 'poison',
    effectBaseChancePct: 30,
    effectChancePerLevelPct: 14,
    effectBaseDurationSec: 3.2,
    effectDurationPerLevelSec: 1.2,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0,
  },

  // === LEGENDARY (2) ===
  {
    id: 'crimson_king',
    name: 'Crimson King',
    title: 'Solar Cataclysm',
    element: 'Fire',
    rarity: 'Legendary',
    ...RARITY_BASE_STATS.Legendary,
    elementBonusPct: 0,
    projectileSpeed: 9.6,
    primaryColor: '#dc2626',
    secondaryColor: '#7f1d1d',
    highlightColor: '#fecaca',
    accessory: 'crown',
    description: 'Dragon-horned inferno monarch raining devastating critical meteor burns.',
    effectType: 'burn',
    effectBaseChancePct: 32,
    effectChancePerLevelPct: 15,
    effectBaseDurationSec: 3.2,
    effectDurationPerLevelSec: 1.4,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0,
  },
  {
    id: 'nebula_wish',
    name: 'Astral Tempest',
    title: 'Starfall Volt',
    element: 'Lightning',
    rarity: 'Legendary',
    ...RARITY_BASE_STATS.Legendary,
    elementBonusPct: 0,
    projectileSpeed: 10.4,
    primaryColor: '#eab308',
    secondaryColor: '#854d0e',
    highlightColor: '#fef08a',
    accessory: 'halo',
    description: 'Celestial storm sovereign chaining blinding bolts across up to 8 foes.',
    effectType: 'chain_lightning',
    effectBaseChancePct: 30,
    effectChancePerLevelPct: 15,
    effectBaseDurationSec: 0.85,
    effectDurationPerLevelSec: 0.4,
    effectBaseTargets: 4,
    effectTargetsPerLevel: 1,
  },
];

export const SLIME_MAP: Record<string, SlimeDefinition> = Object.fromEntries(
  SLIME_CATALOG.map((s) => [s.id, s]),
);

export function getSlimeSpriteSheetUrl(
  slime: SlimeDefinition,
  starTier: SlimeStarLevel = 1,
): string | null {
  if (!slime.spriteFolder) return null;
  const clampedTier = Math.min(5, Math.max(1, Math.round(starTier)));
  return `/assets/slimes/${slime.spriteFolder}/bintang_${clampedTier}/spritesheet.png`;
}

export function getEffectiveSlimeEffect(
  slimeDef: SlimeDefinition,
  starLevel: SlimeStarLevel,
): {
  type: SlimeDefinition['effectType'];
  chancePct: number;
  durationSec: number;
  targets: number;
} {
  if (slimeDef.effectType === 'none') {
    return { type: 'none', chancePct: 0, durationSec: 0, targets: 0 };
  }
  const lvOffset = Math.max(0, starLevel - 1);
  return {
    type: slimeDef.effectType,
    chancePct: Math.min(95, slimeDef.effectBaseChancePct + lvOffset * slimeDef.effectChancePerLevelPct),
    durationSec: Number(
      (slimeDef.effectBaseDurationSec + lvOffset * slimeDef.effectDurationPerLevelSec).toFixed(2),
    ),
    targets: slimeDef.effectBaseTargets + lvOffset * slimeDef.effectTargetsPerLevel,
  };
}

export const ELEMENT_META: Record<
  ElementType,
  { label: string; color: string; bgClass: string; textClass: string; projectileColor: string }
> = {
  Fire: {
    label: 'Fire',
    color: '#f43f5e',
    bgClass: 'bg-rose-500/20 border-rose-400/50',
    textClass: 'text-rose-300',
    projectileColor: '#fb7185',
  },
  Ice: {
    label: 'Ice',
    color: '#38bdf8',
    bgClass: 'bg-sky-500/20 border-sky-400/50',
    textClass: 'text-sky-300',
    projectileColor: '#7dd3fc',
  },
  Lightning: {
    label: 'Lightning',
    color: '#facc15',
    bgClass: 'bg-amber-400/20 border-amber-300/50',
    textClass: 'text-amber-300',
    projectileColor: '#fde047',
  },
  Nature: {
    label: 'Nature',
    color: '#4ade80',
    bgClass: 'bg-emerald-500/20 border-emerald-400/50',
    textClass: 'text-emerald-300',
    projectileColor: '#86efac',
  },
};

export const RARITY_META: Record<
  RarityTier,
  { label: string; badgeBg: string; borderColor: string; powerWeight: number }
> = {
  Common: {
    label: 'Common',
    badgeBg: 'bg-slate-600 text-slate-100',
    borderColor: '#94a3b8',
    powerWeight: 1,
  },
  Rare: {
    label: 'Rare',
    badgeBg: 'bg-sky-600 text-white',
    borderColor: '#38bdf8',
    powerWeight: 1.35,
  },
  Epic: {
    label: 'Epic',
    badgeBg: 'bg-purple-600 text-white',
    borderColor: '#c084fc',
    powerWeight: 1.75,
  },
  Legendary: {
    label: 'Legendary',
    badgeBg: 'bg-amber-500 text-slate-950',
    borderColor: '#facc15',
    powerWeight: 2.35,
  },
};

export function getSlimePowerScore(slime: SlimeDefinition, operatorAtkLevel = 0): number {
  const opMult = 1 + operatorAtkLevel * 0.05;
  const critAvg = 1 + (slime.critChance / 100) * (slime.critDamage / 100 - 1);
  return Math.round(slime.baseAtk * opMult * slime.baseSpd * critAvg * 25);
}

export interface SlimeGlowProfile {
  tier: 1 | 2 | 3 | 4;
  color: string;
  blurMinPx: number;
  blurMaxPx: number;
  haloOpacityMin: number;
  haloOpacityMax: number;
  haloScaleMin: number;
  haloScaleMax: number;
  durationSec: number;
}

const RARITY_GLOW_BONUS: Record<RarityTier, number> = {
  Common: 0,
  Rare: 0.9,
  Epic: 1.8,
  Legendary: 2.8,
};

const STAR_GLOW_SCORE: Record<SlimeStarLevel, number> = {
  1: 0,
  2: 2.2,
  3: 4.5,
  4: 6.5,
  5: 8.5,
};

export function getSlimeGlowProfile(
  slime: SlimeDefinition,
  options?: { starLevel?: SlimeStarLevel; unitLevel?: number },
): SlimeGlowProfile {
  const starLevel = options?.starLevel ?? 1;
  const unitLevel = Math.max(1, options?.unitLevel ?? 1);

  const starScore = STAR_GLOW_SCORE[starLevel] ?? 0;
  const levelScore = Math.min(2.4, (unitLevel - 1) * 0.45);
  const rarityScore = RARITY_GLOW_BONUS[slime.rarity] ?? 0;
  const elementScore = Math.max(0, (slime.critChance - 5) * 0.08);

  const totalScore = starScore + levelScore + rarityScore + elementScore;
  const intensity = Math.max(0.18, Math.min(1, 0.18 + (totalScore / 11.5) * 0.82));

  const tier: 1 | 2 | 3 | 4 =
    totalScore >= 6.0 ? 4 : totalScore >= 3.5 ? 3 : totalScore >= 1.5 ? 2 : 1;

  return {
    tier,
    color: ELEMENT_META[slime.element].color,
    blurMinPx: Math.round(3 + intensity * 7),
    blurMaxPx: Math.round(8 + intensity * 16),
    haloOpacityMin: Number((0.18 + intensity * 0.28).toFixed(2)),
    haloOpacityMax: Number((0.42 + intensity * 0.46).toFixed(2)),
    haloScaleMin: Number((0.92 + intensity * 0.06).toFixed(2)),
    haloScaleMax: Number((1.08 + intensity * 0.22).toFixed(2)),
    durationSec: Number((2.4 - intensity * 1.15).toFixed(2)),
  };
}
