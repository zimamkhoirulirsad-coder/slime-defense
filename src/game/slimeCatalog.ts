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
  // === RARE (2, Fire Slime & Ice Slime) ===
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

  // === EPIC (1, Lightning Slime) ===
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
