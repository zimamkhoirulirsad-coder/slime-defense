// server.ts
import "dotenv/config";
import express from "express";
import fs3 from "node:fs";
import path3 from "node:path";
import { fileURLToPath } from "node:url";

// src/server/adminRoutes.ts
import crypto2 from "node:crypto";
import fs2 from "node:fs";
import path2 from "node:path";

// src/game/slimeCatalog.ts
var RARITY_BASE_STATS = {
  Common: {
    baseAtk: 10,
    baseSpd: 1,
    rangeTiles: 2.2,
    critChance: 5,
    critDamage: 150
  },
  Rare: {
    baseAtk: 14,
    baseSpd: 1.05,
    rangeTiles: 2.3,
    critChance: 8,
    critDamage: 160
  },
  Epic: {
    baseAtk: 20,
    baseSpd: 1.1,
    rangeTiles: 2.5,
    critChance: 12,
    critDamage: 175
  },
  Legendary: {
    baseAtk: 30,
    baseSpd: 1.15,
    rangeTiles: 2.7,
    critChance: 18,
    critDamage: 200
  }
};
var SLIME_CATALOG = [
  // === STARTER GUARDIANS (3: Fire, Ice, Lightning) ===
  {
    id: "ember_pup",
    name: "Fire Slime",
    title: "Inferno Burn",
    element: "Fire",
    rarity: "Common",
    ...RARITY_BASE_STATS.Common,
    elementBonusPct: 0,
    projectileSpeed: 8.5,
    primaryColor: "#ef4444",
    secondaryColor: "#b91c1c",
    highlightColor: "#fee2e2",
    accessory: "flame",
    spriteFolder: "fire",
    spriteRows: 3,
    description: "High-impact pyro shots that ignite enemies with lingering fire burn.",
    effectType: "burn",
    effectBaseChancePct: 24,
    effectChancePerLevelPct: 14,
    effectBaseDurationSec: 2.4,
    effectDurationPerLevelSec: 1.2,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0
  },
  {
    id: "frost_blossom",
    name: "Ice Slime",
    title: "Glacier Freeze",
    element: "Ice",
    rarity: "Rare",
    ...RARITY_BASE_STATS.Rare,
    elementBonusPct: 0,
    projectileSpeed: 8.6,
    primaryColor: "#38bdf8",
    secondaryColor: "#0284c7",
    highlightColor: "#e0f2fe",
    accessory: "crystal",
    spriteFolder: "ice",
    spriteRows: 3,
    description: "Steady frost bolts that freeze advancing enemies solid in their tracks.",
    effectType: "freeze",
    effectBaseChancePct: 20,
    effectChancePerLevelPct: 13,
    effectBaseDurationSec: 1.3,
    effectDurationPerLevelSec: 0.75,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0
  },
  {
    id: "sunny_hero",
    name: "Lightning Slime",
    title: "Chain Volt",
    element: "Lightning",
    rarity: "Epic",
    ...RARITY_BASE_STATS.Epic,
    elementBonusPct: 0,
    projectileSpeed: 9.8,
    primaryColor: "#facc15",
    secondaryColor: "#ca8a04",
    highlightColor: "#fef9c3",
    accessory: "crown",
    spriteFolder: "lightning",
    spriteRows: 3,
    description: "Rapid volt arcs that shock enemies and chain across multiple targets.",
    effectType: "chain_lightning",
    effectBaseChancePct: 24,
    effectChancePerLevelPct: 14,
    effectBaseDurationSec: 0.7,
    effectDurationPerLevelSec: 0.35,
    effectBaseTargets: 3,
    effectTargetsPerLevel: 1
  },
  // === COMMON (6) ===
  {
    id: "cinder_pop",
    name: "Cinder Pop",
    title: "Sparkcracker",
    element: "Fire",
    rarity: "Common",
    baseAtk: 9,
    baseSpd: 1.12,
    elementBonusPct: 0,
    rangeTiles: 2.2,
    critChance: 6,
    critDamage: 150,
    projectileSpeed: 8.8,
    primaryColor: "#f97316",
    secondaryColor: "#dc2626",
    highlightColor: "#ffedd5",
    accessory: "flame",
    spriteFolder: "cinder_pop",
    spriteRows: 4,
    description: "Firecracker slime launching brisk ember sparks that ignite foes.",
    effectType: "burn",
    effectBaseChancePct: 18,
    effectChancePerLevelPct: 12,
    effectBaseDurationSec: 1.8,
    effectDurationPerLevelSec: 0.8,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0
  },
  {
    id: "snow_mochi",
    name: "Snow Mochi",
    title: "Frost Bunny",
    element: "Ice",
    rarity: "Common",
    baseAtk: 9,
    baseSpd: 1.12,
    elementBonusPct: 0,
    rangeTiles: 2.2,
    critChance: 6,
    critDamage: 150,
    projectileSpeed: 8.6,
    primaryColor: "#7dd3fc",
    secondaryColor: "#0284c7",
    highlightColor: "#f0f9ff",
    accessory: "crystal",
    spriteFolder: "snow_mochi",
    spriteRows: 4,
    description: "Cozy winter-scarf mochi tossing chilly snowballs that freeze invaders.",
    effectType: "freeze",
    effectBaseChancePct: 15,
    effectChancePerLevelPct: 11,
    effectBaseDurationSec: 1,
    effectDurationPerLevelSec: 0.55,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0
  },
  {
    id: "volt_spark",
    name: "Volt Spark",
    title: "Zippy Bolt",
    element: "Lightning",
    rarity: "Common",
    baseAtk: 9,
    baseSpd: 1.14,
    elementBonusPct: 0,
    rangeTiles: 2.2,
    critChance: 6,
    critDamage: 150,
    projectileSpeed: 9.6,
    primaryColor: "#fde047",
    secondaryColor: "#eab308",
    highlightColor: "#fefce8",
    accessory: "bolt",
    spriteFolder: "volt_spark",
    spriteRows: 4,
    description: "Hyper electric critter firing rapid zaps that arc between nearby foes.",
    effectType: "chain_lightning",
    effectBaseChancePct: 18,
    effectChancePerLevelPct: 12,
    effectBaseDurationSec: 0.5,
    effectDurationPerLevelSec: 0.25,
    effectBaseTargets: 2,
    effectTargetsPerLevel: 1
  },
  {
    id: "sprout_hop",
    name: "Sprout Hop",
    title: "Verdant Frog",
    element: "Nature",
    rarity: "Common",
    baseAtk: 9,
    baseSpd: 1.12,
    elementBonusPct: 0,
    rangeTiles: 2.2,
    critChance: 6,
    critDamage: 150,
    projectileSpeed: 8.4,
    primaryColor: "#4ade80",
    secondaryColor: "#16a34a",
    highlightColor: "#dcfce7",
    accessory: "leaf",
    spriteFolder: "sprout_hop",
    spriteRows: 4,
    description: "Sprightly sprout-frog slime splashing toxic pollen onto Dark Slimes.",
    effectType: "poison",
    effectBaseChancePct: 22,
    effectChancePerLevelPct: 12,
    effectBaseDurationSec: 2,
    effectDurationPerLevelSec: 0.8,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0
  },
  {
    id: "dusty_pebble",
    name: "Dusty Pebble",
    title: "Quarry Miner",
    element: "Earth",
    rarity: "Common",
    baseAtk: 11,
    baseSpd: 0.92,
    elementBonusPct: 0,
    rangeTiles: 2.3,
    critChance: 5,
    critDamage: 155,
    projectileSpeed: 7.8,
    primaryColor: "#d97706",
    secondaryColor: "#92400e",
    highlightColor: "#fef3c7",
    accessory: "helmet",
    spriteFolder: "dusty_pebble",
    spriteRows: 4,
    description: "Helmeted quarry slime hurling heavy stones that shatter armor & slow foes.",
    effectType: "shatter",
    effectBaseChancePct: 22,
    effectChancePerLevelPct: 12,
    effectBaseDurationSec: 1.6,
    effectDurationPerLevelSec: 0.65,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0
  },
  {
    id: "rune_puff",
    name: "Rune Puff",
    title: "Apprentice Mage",
    element: "Arcane",
    rarity: "Common",
    baseAtk: 10,
    baseSpd: 1,
    elementBonusPct: 0,
    rangeTiles: 2.4,
    critChance: 6,
    critDamage: 150,
    projectileSpeed: 9,
    primaryColor: "#c084fc",
    secondaryColor: "#7e22ce",
    highlightColor: "#f3e8ff",
    accessory: "star",
    spriteFolder: "rune_puff",
    spriteRows: 4,
    description: "Hooded mystic slime casting mana orbs that detonate in an Arcane Nova.",
    effectType: "arcane_nova",
    effectBaseChancePct: 20,
    effectChancePerLevelPct: 12,
    effectBaseDurationSec: 0.7,
    effectDurationPerLevelSec: 0.25,
    effectBaseTargets: 2,
    effectTargetsPerLevel: 1
  },
  // === RARE (4 New) ===
  {
    id: "storm_lynx",
    name: "Storm Lynx",
    title: "Tempest Claw",
    element: "Lightning",
    rarity: "Rare",
    baseAtk: 13,
    baseSpd: 1.14,
    elementBonusPct: 0,
    rangeTiles: 2.3,
    critChance: 10,
    critDamage: 165,
    projectileSpeed: 9.8,
    primaryColor: "#facc15",
    secondaryColor: "#ca8a04",
    highlightColor: "#fef9c3",
    accessory: "bolt",
    spriteFolder: "storm_lynx",
    spriteRows: 4,
    description: "Fierce golden lynx slime unleashing forked storm bolts.",
    effectType: "chain_lightning",
    effectBaseChancePct: 22,
    effectChancePerLevelPct: 13,
    effectBaseDurationSec: 0.6,
    effectDurationPerLevelSec: 0.3,
    effectBaseTargets: 2,
    effectTargetsPerLevel: 1
  },
  {
    id: "clover_bloom",
    name: "Clover Bloom",
    title: "Lucky Petal",
    element: "Nature",
    rarity: "Rare",
    baseAtk: 14,
    baseSpd: 1.04,
    elementBonusPct: 0,
    rangeTiles: 2.4,
    critChance: 11,
    critDamage: 165,
    projectileSpeed: 8.6,
    primaryColor: "#34d399",
    secondaryColor: "#059669",
    highlightColor: "#d1fae5",
    accessory: "leaf",
    spriteFolder: "clover_bloom",
    spriteRows: 4,
    description: "Four-leaf emerald slime infusing thorns with corrosive Nature poison.",
    effectType: "poison",
    effectBaseChancePct: 25,
    effectChancePerLevelPct: 13,
    effectBaseDurationSec: 2.4,
    effectDurationPerLevelSec: 0.9,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0
  },
  {
    id: "quartz_crag",
    name: "Quartz Crag",
    title: "Amber Golem",
    element: "Earth",
    rarity: "Rare",
    baseAtk: 16,
    baseSpd: 0.92,
    elementBonusPct: 0,
    rangeTiles: 2.3,
    critChance: 9,
    critDamage: 165,
    projectileSpeed: 8,
    primaryColor: "#f59e0b",
    secondaryColor: "#b45309",
    highlightColor: "#fef3c7",
    accessory: "helmet",
    spriteFolder: "quartz_crag",
    spriteRows: 4,
    description: "Crystal-horned rock golem smashing armor plating on heavy impact.",
    effectType: "shatter",
    effectBaseChancePct: 26,
    effectChancePerLevelPct: 13,
    effectBaseDurationSec: 2,
    effectDurationPerLevelSec: 0.75,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0
  },
  {
    id: "astral_owl",
    name: "Astral Owl",
    title: "Starlight Sage",
    element: "Arcane",
    rarity: "Rare",
    baseAtk: 14,
    baseSpd: 1.04,
    elementBonusPct: 0,
    rangeTiles: 2.5,
    critChance: 10,
    critDamage: 165,
    projectileSpeed: 9.2,
    primaryColor: "#a855f7",
    secondaryColor: "#6b21a8",
    highlightColor: "#f3e8ff",
    accessory: "star",
    spriteFolder: "astral_owl",
    spriteRows: 4,
    description: "Wise violet owl channeling long-range astral blasts across enemies.",
    effectType: "arcane_nova",
    effectBaseChancePct: 24,
    effectChancePerLevelPct: 13,
    effectBaseDurationSec: 0.8,
    effectDurationPerLevelSec: 0.3,
    effectBaseTargets: 3,
    effectTargetsPerLevel: 1
  },
  // === EPIC (4 New) ===
  {
    id: "solar_phoenix",
    name: "Solar Phoenix",
    title: "Sunfire Wing",
    element: "Fire",
    rarity: "Epic",
    baseAtk: 21,
    baseSpd: 1.06,
    elementBonusPct: 0,
    rangeTiles: 2.6,
    critChance: 12,
    critDamage: 175,
    projectileSpeed: 9.2,
    primaryColor: "#fb7185",
    secondaryColor: "#e11d48",
    highlightColor: "#ffe4e6",
    accessory: "flame",
    spriteFolder: "solar_phoenix",
    spriteRows: 4,
    description: "Radiant winged phoenix scorching entire waves with intense solar burn.",
    effectType: "burn",
    effectBaseChancePct: 28,
    effectChancePerLevelPct: 14,
    effectBaseDurationSec: 2.8,
    effectDurationPerLevelSec: 1,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0
  },
  {
    id: "aurora_wisp",
    name: "Aurora Wisp",
    title: "Boreal Spirit",
    element: "Ice",
    rarity: "Epic",
    baseAtk: 19,
    baseSpd: 1.15,
    elementBonusPct: 0,
    rangeTiles: 2.7,
    critChance: 13,
    critDamage: 175,
    projectileSpeed: 9.4,
    primaryColor: "#22d3ee",
    secondaryColor: "#0891b2",
    highlightColor: "#cffafe",
    accessory: "crystal",
    spriteFolder: "aurora_wisp",
    spriteRows: 4,
    description: "Luminous polar spirit locking enemies in gleaming boreal ice.",
    effectType: "freeze",
    effectBaseChancePct: 24,
    effectChancePerLevelPct: 13,
    effectBaseDurationSec: 1.5,
    effectDurationPerLevelSec: 0.7,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0
  },
  {
    id: "elder_dryad",
    name: "Elder Dryad",
    title: "Forest Sovereign",
    element: "Nature",
    rarity: "Epic",
    baseAtk: 20,
    baseSpd: 1.1,
    elementBonusPct: 0,
    rangeTiles: 2.6,
    critChance: 13,
    critDamage: 175,
    projectileSpeed: 9,
    primaryColor: "#22c55e",
    secondaryColor: "#15803d",
    highlightColor: "#dcfce7",
    accessory: "leaf",
    spriteFolder: "elder_dryad",
    spriteRows: 4,
    description: "Ancient blossom guardian spreading potent forest venom.",
    effectType: "poison",
    effectBaseChancePct: 30,
    effectChancePerLevelPct: 14,
    effectBaseDurationSec: 2.8,
    effectDurationPerLevelSec: 1,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0
  },
  {
    id: "terra_boulder",
    name: "Pebble Knight",
    title: "Iron Vanguard",
    element: "Earth",
    rarity: "Epic",
    baseAtk: 24,
    baseSpd: 0.92,
    elementBonusPct: 0,
    rangeTiles: 2.4,
    critChance: 12,
    critDamage: 185,
    projectileSpeed: 8.4,
    primaryColor: "#d97706",
    secondaryColor: "#78350f",
    highlightColor: "#fde68a",
    accessory: "helmet",
    spriteFolder: "terra_boulder",
    spriteRows: 4,
    description: "Horned armored knight whose seismic boulders crush enemy defenses.",
    effectType: "shatter",
    effectBaseChancePct: 30,
    effectChancePerLevelPct: 14,
    effectBaseDurationSec: 2.4,
    effectDurationPerLevelSec: 0.85,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0
  },
  // === LEGENDARY (3 New) ===
  {
    id: "crimson_king",
    name: "Blaze Rex",
    title: "Crimson Dragon",
    element: "Fire",
    rarity: "Legendary",
    baseAtk: 32,
    baseSpd: 1.08,
    elementBonusPct: 0,
    rangeTiles: 2.7,
    critChance: 18,
    critDamage: 205,
    projectileSpeed: 9.8,
    primaryColor: "#ef4444",
    secondaryColor: "#991b1b",
    highlightColor: "#fecaca",
    accessory: "crown",
    spriteFolder: "crimson_king",
    spriteRows: 4,
    description: "Crowned crimson wyrm raining devastating dragonfire across the pen.",
    effectType: "burn",
    effectBaseChancePct: 34,
    effectChancePerLevelPct: 14,
    effectBaseDurationSec: 3.2,
    effectDurationPerLevelSec: 1.2,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0
  },
  {
    id: "glacial_archon",
    name: "Glacial Archon",
    title: "Permafrost Sovereign",
    element: "Ice",
    rarity: "Legendary",
    baseAtk: 29,
    baseSpd: 1.18,
    elementBonusPct: 0,
    rangeTiles: 2.8,
    critChance: 18,
    critDamage: 205,
    projectileSpeed: 10,
    primaryColor: "#38bdf8",
    secondaryColor: "#0369a1",
    highlightColor: "#e0f2fe",
    accessory: "crown",
    spriteFolder: "glacial_archon",
    spriteRows: 4,
    description: "Supreme ice monarch freezing advancing bosses in deep permafrost.",
    effectType: "freeze",
    effectBaseChancePct: 28,
    effectChancePerLevelPct: 14,
    effectBaseDurationSec: 1.8,
    effectDurationPerLevelSec: 0.8,
    effectBaseTargets: 1,
    effectTargetsPerLevel: 0
  },
  {
    id: "nebula_wish",
    name: "Nebula Star",
    title: "Cosmic Halo",
    element: "Arcane",
    rarity: "Legendary",
    baseAtk: 28,
    baseSpd: 1.24,
    elementBonusPct: 0,
    rangeTiles: 2.9,
    critChance: 19,
    critDamage: 200,
    projectileSpeed: 10.5,
    primaryColor: "#c084fc",
    secondaryColor: "#6b21a8",
    highlightColor: "#fae8ff",
    accessory: "halo",
    spriteFolder: "nebula_wish",
    spriteRows: 4,
    description: "Celestial star-cat slime unleashing sweeping multi-target cosmic novas.",
    effectType: "arcane_nova",
    effectBaseChancePct: 32,
    effectChancePerLevelPct: 14,
    effectBaseDurationSec: 1,
    effectDurationPerLevelSec: 0.35,
    effectBaseTargets: 4,
    effectTargetsPerLevel: 1
  }
];
var SLIME_MAP = Object.fromEntries(
  SLIME_CATALOG.map((s) => [s.id, s])
);
var RARITY_META = {
  Common: {
    label: "Common",
    badgeBg: "bg-slate-600 text-slate-100",
    borderColor: "#94a3b8",
    powerWeight: 1
  },
  Rare: {
    label: "Rare",
    badgeBg: "bg-sky-600 text-white",
    borderColor: "#38bdf8",
    powerWeight: 1.35
  },
  Epic: {
    label: "Epic",
    badgeBg: "bg-purple-600 text-white",
    borderColor: "#c084fc",
    powerWeight: 1.75
  },
  Legendary: {
    label: "Legendary",
    badgeBg: "bg-amber-500 text-slate-950",
    borderColor: "#facc15",
    powerWeight: 2.35
  }
};

// src/game/economy.ts
var ORI_PER_USD = 5e3;
var MIN_EXCHANGE_USD = 1;
var MIN_EXCHANGE_ORI = MIN_EXCHANGE_USD * ORI_PER_USD;
var MIN_WITHDRAW_USD = 1;
var WITHDRAW_FEE_RATE = 0.05;
var EARNER_PASS_PRICE_USD = 0.3;
var EARNER_PASS_PRICE_ETH = "0.00012";
var EARNER_PASS_WEB_PRICE_USD = 0.5;
var EARNER_PASS_WEB_PRICE_ETH = "0.0002";
function getSlimePassPricing(isFarcaster) {
  return isFarcaster ? { priceUsd: EARNER_PASS_PRICE_USD, priceEth: EARNER_PASS_PRICE_ETH } : { priceUsd: EARNER_PASS_WEB_PRICE_USD, priceEth: EARNER_PASS_WEB_PRICE_ETH };
}
var TREASURY_WALLET_ADDRESS = "0xF6Fdd7B3D779c93D0095C12a4c40f3B07bC8D867";
var BASE_CHAIN_ID = 8453;
var GEM_TOPUP_PACKAGES = [
  {
    id: "pouch",
    name: "Starter Pouch",
    gems: 120,
    bonusGems: 0,
    priceUsd: 1,
    priceEth: "0.0004"
  },
  {
    id: "chest",
    name: "Knight Chest",
    gems: 600,
    bonusGems: 50,
    priceUsd: 5,
    priceEth: "0.002",
    badge: "+50 BONUS"
  },
  {
    id: "vault",
    name: "Citadel Vault",
    gems: 1200,
    bonusGems: 200,
    priceUsd: 10,
    priceEth: "0.004",
    badge: "POPULAR"
  },
  {
    id: "sovereign",
    name: "Royal Sovereign",
    gems: 3e3,
    bonusGems: 600,
    priceUsd: 25,
    priceEth: "0.01",
    badge: "BEST VALUE"
  }
];
var OPERATOR_BUFF_COST_ORI = 2e3;
var OPERATOR_BUFF_MAX_LEVEL = 5;
var OPERATOR_TICKET_COST_ORI = 1200;
var ARENA_DAILY_LIMIT = 10;
var TICKET_MAX = 5;
var TICKET_REGEN_MS = 20 * 60 * 1e3;
var STARTER_SLIME_IDS = ["ember_pup", "frost_blossom", "sunny_hero"];
function isStarterSlime(slimeId) {
  return STARTER_SLIME_IDS.includes(slimeId);
}
var SLIME_UPGRADE_MAX_LEVEL = 10;
var SLIME_UPGRADE_ARENA_BONUS_PCT_PER_LV = 15;
function getSlimeUpgradeCost(currentLevel, rarity) {
  const safeLv = Math.max(1, Math.floor(currentLevel));
  const gemBase = rarity === "Legendary" ? 80 : rarity === "Epic" ? 50 : rarity === "Rare" ? 35 : 25;
  return {
    duplicatesRequired: safeLv,
    gemsCost: safeLv * gemBase
  };
}
function upgradeSlimeForArena(profile, slimeId) {
  const slimeDef = SLIME_MAP[slimeId];
  if (!slimeDef) {
    return { ok: false, error: "Slime not found", profile, newLevel: 1 };
  }
  if (isStarterSlime(slimeId)) {
    return {
      ok: false,
      error: "Starter slimes cannot be upgraded \u2014 only Gacha slimes can be upgraded for Arena.",
      profile,
      newLevel: 1
    };
  }
  const owned = profile.ownedSlimes[slimeId];
  if (!owned) {
    return { ok: false, error: "Unlock this slime in Lucky Slime Spin first.", profile, newLevel: 1 };
  }
  const currentLevel = Math.max(1, owned.level ?? 1);
  if (currentLevel >= SLIME_UPGRADE_MAX_LEVEL) {
    return { ok: false, error: "Slime already at Max Arena Level.", profile, newLevel: currentLevel };
  }
  const currentDups = Math.max(0, owned.duplicates ?? 0);
  const { duplicatesRequired, gemsCost } = getSlimeUpgradeCost(currentLevel, slimeDef.rarity);
  if (currentDups < duplicatesRequired) {
    return {
      ok: false,
      error: `Need ${duplicatesRequired} Duplicate${duplicatesRequired > 1 ? "s" : ""} (have ${currentDups}).`,
      profile,
      newLevel: currentLevel
    };
  }
  if (profile.gems < gemsCost) {
    return {
      ok: false,
      error: `Need ${gemsCost} Gems (have ${profile.gems}).`,
      profile,
      newLevel: currentLevel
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
          duplicates: nextDups
        }
      }
    }
  };
}
var SLIME_PRICE_BY_RARITY = {
  Common: 50,
  Rare: 120,
  Epic: 300,
  Legendary: 800
};
function getDateKey(nowMs = Date.now()) {
  const d = new Date(nowMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function syncReadyOrichalcum(profile, readyAmount) {
  const clampedReady = Math.max(0, Math.floor(readyAmount));
  return {
    ...profile,
    orichalcumReady: clampedReady,
    orichalcum: clampedReady
  };
}
function creditOrichalcum(profile, amount) {
  const add = Math.max(0, Math.floor(amount));
  if (add <= 0) return profile;
  const currentReady = profile.orichalcumReady ?? profile.orichalcum ?? 0;
  return syncReadyOrichalcum(profile, currentReady + add);
}
function buyEarnerPass(profile) {
  if (profile.hasEarnerPass) {
    return { profile, purchased: false, error: "SlimePass already active" };
  }
  const withCrystal = creditOrichalcum(profile, 100);
  return {
    purchased: true,
    profile: {
      ...withCrystal,
      hasEarnerPass: true,
      gems: (withCrystal.gems ?? 0) + 100
    }
  };
}
function withdrawOrichalcumAsUsd(profile, oriAmount, nowMs = Date.now()) {
  if (!profile.hasEarnerPass) {
    return {
      profile,
      requested: false,
      grossUsd: 0,
      feeUsd: 0,
      netUsd: 0,
      error: `SlimePass ($${EARNER_PASS_PRICE_USD}) required before withdrawing`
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
      error: `Minimum withdrawal is $${MIN_WITHDRAW_USD} (${MIN_EXCHANGE_ORI.toLocaleString()} Ready Orichalcum)`
    };
  }
  if (profile.orichalcumReady < cleanOri) {
    return {
      profile,
      requested: false,
      grossUsd: 0,
      feeUsd: 0,
      netUsd: 0,
      error: "Not enough Ready Orichalcum"
    };
  }
  const grossUsd = Number((cleanOri / ORI_PER_USD).toFixed(2));
  const feeUsd = Number((grossUsd * WITHDRAW_FEE_RATE).toFixed(2));
  const netUsd = Number((grossUsd - feeUsd).toFixed(2));
  const req = {
    id: `wd_${nowMs}_${profile.withdrawalRequests.length + 1}`,
    createdAtDate: getDateKey(nowMs),
    grossUsd,
    feeUsd,
    netUsd,
    status: "Queued"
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
      withdrawalRequests: [req, ...profile.withdrawalRequests]
    }
  };
}
function buyOperatorAtkBuff(profile) {
  if (profile.operatorAtkLevel >= OPERATOR_BUFF_MAX_LEVEL) {
    return { profile, purchased: false, error: "ATK buff already maxed (5/5)" };
  }
  if (profile.orichalcumReady < OPERATOR_BUFF_COST_ORI) {
    return { profile, purchased: false, error: "Not enough Ready Orichalcum" };
  }
  return {
    purchased: true,
    profile: {
      ...syncReadyOrichalcum(profile, profile.orichalcumReady - OPERATOR_BUFF_COST_ORI),
      operatorAtkLevel: profile.operatorAtkLevel + 1
    }
  };
}
function buyOperatorGoldBuff(profile) {
  if (profile.operatorGoldLevel >= OPERATOR_BUFF_MAX_LEVEL) {
    return { profile, purchased: false, error: "Gold buff already maxed (5/5)" };
  }
  if (profile.orichalcumReady < OPERATOR_BUFF_COST_ORI) {
    return { profile, purchased: false, error: "Not enough Ready Orichalcum" };
  }
  return {
    purchased: true,
    profile: {
      ...syncReadyOrichalcum(profile, profile.orichalcumReady - OPERATOR_BUFF_COST_ORI),
      operatorGoldLevel: profile.operatorGoldLevel + 1
    }
  };
}
function buyOperatorTicket(profile) {
  if (profile.orichalcumReady < OPERATOR_TICKET_COST_ORI) {
    return { profile, purchased: false, error: "Not enough Ready Orichalcum" };
  }
  return {
    purchased: true,
    profile: {
      ...syncReadyOrichalcum(profile, profile.orichalcumReady - OPERATOR_TICKET_COST_ORI),
      tickets: Math.min(profile.maxTickets + 5, profile.tickets + 1)
    }
  };
}
function regenerateTickets(profile, nowMs) {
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
    lastTicketUpdateMs: nowMs - remainderMs
  };
}
var ROULETTE_SLICES = [
  { id: "r1", label: "30 Orichalcum", rewardType: "orichalcum", amount: 30, color: "#9333ea", weight: 25 },
  { id: "r2", label: "15 Orichalcum", rewardType: "orichalcum", amount: 15, color: "#a855f7", weight: 20 },
  { id: "r3", label: "40 Gems", rewardType: "gems", amount: 40, color: "#38bdf8", weight: 16 },
  { id: "r4", label: "80 Orichalcum", rewardType: "orichalcum", amount: 80, color: "#c084fc", weight: 14 },
  { id: "r5", label: "40 Orichalcum", rewardType: "orichalcum", amount: 40, color: "#7e22ce", weight: 10 },
  { id: "r6", label: "2 Tickets", rewardType: "tickets", amount: 2, color: "#4ade80", weight: 8 },
  { id: "r7", label: "150 Gems", rewardType: "gems", amount: 150, color: "#2563eb", weight: 5 },
  { id: "r8", label: "120 Orichalcum", rewardType: "orichalcum", amount: 120, color: "#ec4899", weight: 2 }
];
var GACHA_WHEEL_TIERS = {
  standard: {
    id: "standard",
    name: "Lucky Slime Spin",
    subtitle: "All 20 Guardians \xB7 1 Free Spin Daily",
    gemCost: 55,
    allowsFreeDaily: true,
    accentColor: "#38bdf8",
    rates: { Common: 55, Rare: 29, Epic: 12, Legendary: 4 }
  },
  elite: {
    id: "elite",
    name: "Rare+ Champion Spin",
    subtitle: "Guaranteed Rare, Epic, or Legendary!",
    gemCost: 140,
    allowsFreeDaily: false,
    accentColor: "#a855f7",
    rates: { Common: 0, Rare: 68, Epic: 24, Legendary: 8 }
  },
  mythic: {
    id: "mythic",
    name: "Epic+ Mythic Spin",
    subtitle: "High-Voltage Epic & Legendary Vault!",
    gemCost: 320,
    allowsFreeDaily: false,
    accentColor: "#facc15",
    rates: { Common: 0, Rare: 0, Epic: 78, Legendary: 22 }
  }
};
function getGachaPoolForTier(tierId) {
  const cfg = GACHA_WHEEL_TIERS[tierId];
  return SLIME_CATALOG.filter((s) => !isStarterSlime(s.id) && (cfg.rates[s.rarity] ?? 0) > 0);
}
function rollSlimeGacha(tierId, rng = Math.random) {
  const cfg = GACHA_WHEEL_TIERS[tierId];
  const rarities = ["Common", "Rare", "Epic", "Legendary"];
  const totalRate = rarities.reduce((acc, r) => acc + cfg.rates[r], 0);
  let roll = rng() * totalRate;
  let chosenRarity = "Rare";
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
function applySlimeGachaSpin(profile, tierId, useFreeDaily, wonSlime) {
  const tier = GACHA_WHEEL_TIERS[tierId];
  const isFree = useFreeDaily && tier.allowsFreeDaily;
  if (isFree && !profile.freeRouletteAvailable) {
    return {
      ok: false,
      error: "Free Daily Spin already used today",
      profile,
      isDuplicate: false,
      newDuplicateCount: 0
    };
  }
  if (!isFree && profile.gems < tier.gemCost) {
    return {
      ok: false,
      error: `Need ${tier.gemCost} Gems to spin`,
      profile,
      isDuplicate: false,
      newDuplicateCount: 0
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
            duplicates: nextDups
          }
        },
        freeRouletteAvailable: isFree ? false : profile.freeRouletteAvailable
      }
    };
  }
  const nextOwned = {
    ...profile.ownedSlimes,
    [wonSlime.id]: { slimeId: wonSlime.id, level: 1, duplicates: 0 }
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
      freeRouletteAvailable: isFree ? false : profile.freeRouletteAvailable
    }
  };
}
function applyRewardToProfile(profile, rewardType, amount, _nowMs = Date.now()) {
  switch (rewardType) {
    case "orichalcum":
      return creditOrichalcum(profile, amount);
    case "gems":
      return { ...profile, gems: profile.gems + amount };
    case "tickets":
      return { ...profile, tickets: Math.min(profile.maxTickets + 5, profile.tickets + amount) };
  }
}
function getPlayerSquadPower(profile) {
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
var ARENA_ORICHALCUM_BY_TIER = {
  Bronze: 10,
  Silver: 20,
  Gold: 35,
  Platinum: 55,
  Diamond: 80,
  Master: 120
};
function getLeagueTier(leaguePoints) {
  if (leaguePoints >= 2500) return "Master";
  if (leaguePoints >= 2100) return "Diamond";
  if (leaguePoints >= 1800) return "Platinum";
  if (leaguePoints >= 1500) return "Gold";
  if (leaguePoints >= 1150) return "Silver";
  return "Bronze";
}
function getArenaOrichalcumReward(leaguePoints) {
  return ARENA_ORICHALCUM_BY_TIER[getLeagueTier(leaguePoints)];
}
function resolveArenaMatch(profile, opponent, rng = Math.random, _nowMs = Date.now()) {
  if ((profile.arenaBattlesToday ?? 0) >= ARENA_DAILY_LIMIT) {
    return {
      profile,
      won: false,
      limitReached: true,
      playerScore: 0,
      opponentScore: 0,
      pointsDelta: 0,
      orichalcumReward: 0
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
  let nextProfile = {
    ...profile,
    leaguePoints: Math.max(0, profile.leaguePoints + pointsDelta),
    arenaBattlesToday: (profile.arenaBattlesToday ?? 0) + 1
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
    profile: nextProfile
  };
}
function incrementQuestProgress(quests, type, delta) {
  return quests.map(
    (q) => q.type === type ? { ...q, progress: Math.min(q.target, q.progress + delta) } : q
  );
}
function createDefaultQuests() {
  return [
    {
      id: "q_kills",
      title: "Dark Slime Sweeper",
      description: "Defeat 25 Dark Slimes in Infinity Mode",
      type: "kills",
      target: 25,
      progress: 0,
      rewardType: "gems",
      rewardAmount: 10,
      claimed: false
    },
    {
      id: "q_summons",
      title: "Call the Squad",
      description: "Summon 10 Guardian Slimes during battle",
      type: "summons",
      target: 10,
      progress: 0,
      rewardType: "gems",
      rewardAmount: 10,
      claimed: false
    },
    {
      id: "q_merges",
      title: "Star Evolution",
      description: "Merge slimes 4 times to unlock higher stars",
      type: "merges",
      target: 4,
      progress: 0,
      rewardType: "gems",
      rewardAmount: 15,
      claimed: false
    },
    {
      id: "q_round",
      title: "Hold the Bastion",
      description: "Reach Round 5 in Infinity Mode",
      type: "rounds",
      target: 5,
      progress: 0,
      rewardType: "gems",
      rewardAmount: 15,
      claimed: false
    }
  ];
}
var INITIAL_ANNOUNCEMENTS = [
  {
    id: "ann_1",
    title: "Welcome to Slime Defense Season 1!",
    tag: "Event",
    date: "Nov 2026",
    body: "Enter Infinity Mode to defend the Bastion, merge matching slimes up to 5\u2605, and earn Ready Crystal directly!"
  },
  {
    id: "ann_2",
    title: "3 Animated Guardian Slimes Live",
    tag: "Shop",
    date: "Nov 2026",
    body: "Command Fire Slime, Ice Slime, and Lightning Slime with full 5-star evolutions. Master the element triangle (Fire > Nature > Lightning > Ice > Fire) for \xD71.2 advantage hits!"
  },
  {
    id: "ann_3",
    title: "Direct Crystal \u2192 USDC (Base) Withdrawal Live",
    tag: "Exchange",
    date: "Nov 2026",
    body: "All earned Crystal is immediately Ready! Spend Ready Crystal on permanent ATK/Gold buffs or convert and withdraw directly to USDC (Base) with your SlimePass."
  }
];
function hasLockedUsername(nickname) {
  const trimmed = typeof nickname === "string" ? nickname.trim() : "";
  return trimmed.length > 0 && trimmed.toLowerCase() !== "slimetamer";
}
function validateUsername(raw) {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (cleaned.length < 3 || cleaned.length > 16) {
    return { ok: false, username: cleaned, error: "Username must be 3 to 16 characters." };
  }
  if (!/^[a-zA-Z0-9_ -]+$/.test(cleaned)) {
    return {
      ok: false,
      username: cleaned,
      error: "Use only letters, numbers, spaces, _ or -."
    };
  }
  if (cleaned.toLowerCase() === "slimetamer") {
    return { ok: false, username: cleaned, error: "Please choose a custom username." };
  }
  return { ok: true, username: cleaned };
}
var REFERRAL_REFERRER_GEMS = 150;
var REFERRAL_REFEREE_GEMS = 100;
function normalizeReferralCode(raw) {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
}
function isValidReferralCodeFormat(code) {
  return /^[A-Z0-9-]{5,16}$/.test(code);
}
function generateReferralCodeFromWallet(walletAddress, salt = 0) {
  const input = `${walletAddress.trim().toLowerCase()}:${salt}`;
  let h1 = 2166136261;
  let h2 = 2654435769;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 16777619) >>> 0;
    h2 ^= ch + i;
    h2 = Math.imul(h2, 2246822507) >>> 0;
  }
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  let combined = BigInt(h1) << 32n | BigInt(h2);
  for (let i = 0; i < 6; i += 1) {
    const idx = Number(combined % BigInt(alphabet.length));
    suffix += alphabet[idx];
    combined /= BigInt(alphabet.length);
  }
  return `SLM-${suffix}`;
}

// src/server/database.ts
import { createClient } from "@supabase/supabase-js";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// src/game/storage.ts
function getTodayKey(nowMs = Date.now()) {
  return getDateKey(nowMs);
}
function createDefaultSettings() {
  return {
    sfxEnabled: true,
    sfxVolume: 85,
    bgmEnabled: true,
    bgmVolume: 65,
    showDamageNumbers: true,
    showRangeRing: true,
    defaultBattleSpeed: 1,
    lowFxMode: false
  };
}
function createInitialProfile(nowMs = Date.now()) {
  const today = getTodayKey(nowMs);
  const ownedSlimes = Object.fromEntries(
    STARTER_SLIME_IDS.map((id) => [id, { slimeId: id }])
  );
  return {
    nickname: "",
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
    settings: createDefaultSettings()
  };
}
function applyDailyResetIfNeeded(profile, nowMs = Date.now()) {
  const today = getTodayKey(nowMs);
  if (profile.lastDailyResetDate !== today) {
    return {
      ...profile,
      lastDailyResetDate: today,
      freeRouletteAvailable: true,
      arenaBattlesToday: 0,
      quests: createDefaultQuests()
    };
  }
  return profile;
}
function countLegacyUnhatchedEggs(raw) {
  let count = 0;
  const addEggField = (val) => {
    if (typeof val === "number" && Number.isFinite(val)) {
      count += Math.max(0, Math.floor(val));
    } else if (Array.isArray(val)) {
      count += val.length;
    } else if (val && typeof val === "object") {
      for (const v of Object.values(val)) {
        if (typeof v === "number" && Number.isFinite(v)) {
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
function extractLegacyVaultOrichalcum(raw) {
  let amount = 0;
  const hadVaultFields = "orichalcumVaultBatches" in raw || "vaultBatches" in raw || "orichalcumVault" in raw || "dailyUnlockDate" in raw || "dailyUnlockedToday" in raw;
  const sourceArray = Array.isArray(raw.orichalcumVaultBatches) ? raw.orichalcumVaultBatches : Array.isArray(raw.vaultBatches) ? raw.vaultBatches : null;
  if (sourceArray) {
    for (const entry of sourceArray) {
      if (!entry || typeof entry !== "object") continue;
      const obj = entry;
      const remaining = typeof obj.remainingAmount === "number" && Number.isFinite(obj.remainingAmount) ? Math.max(0, Math.floor(obj.remainingAmount)) : typeof obj.amount === "number" && Number.isFinite(obj.amount) ? Math.max(0, Math.floor(obj.amount)) : 0;
      amount += remaining;
    }
  } else if (typeof raw.orichalcumVault === "number" && Number.isFinite(raw.orichalcumVault)) {
    amount += Math.max(0, Math.floor(raw.orichalcumVault));
  }
  return { legacyVaultAmount: amount, hadVaultFields };
}
function normalizeWithdrawals(input, fallbackDate) {
  if (!Array.isArray(input)) return [];
  const results = [];
  for (let i = 0; i < input.length; i++) {
    const entry = input[i];
    if (!entry || typeof entry !== "object") continue;
    const obj = entry;
    const gross = typeof obj.grossUsd === "number" && Number.isFinite(obj.grossUsd) ? obj.grossUsd : typeof obj.amountUsd === "number" && Number.isFinite(obj.amountUsd) ? obj.amountUsd : 0;
    if (gross <= 0) continue;
    const fee = typeof obj.feeUsd === "number" && Number.isFinite(obj.feeUsd) ? obj.feeUsd : Number((gross * 0.05).toFixed(2));
    const net = typeof obj.netUsd === "number" && Number.isFinite(obj.netUsd) ? obj.netUsd : Number((gross - fee).toFixed(2));
    results.push({
      id: typeof obj.id === "string" ? obj.id : `wd_migrated_${i + 1}`,
      createdAtDate: typeof obj.createdAtDate === "string" ? obj.createdAtDate : typeof obj.date === "string" ? obj.date : fallbackDate,
      grossUsd: gross,
      feeUsd: fee,
      netUsd: net,
      status: obj.status === "Processing" || obj.status === "Paid" || obj.status === "Rejected" ? obj.status : "Queued"
    });
  }
  return results;
}
function migrateSavedProfile(rawInput, nowMs = Date.now()) {
  const base = createInitialProfile(nowMs);
  if (!rawInput || typeof rawInput !== "object") {
    return { profile: base, didMigrate: false };
  }
  const raw = rawInput;
  const today = getTodayKey(nowMs);
  let didMigrate = false;
  let bonusGems = 0;
  if ("coins" in raw) {
    didMigrate = true;
    const rawCoins = typeof raw.coins === "number" && Number.isFinite(raw.coins) ? raw.coins : 0;
    if (rawCoins > 0) {
      bonusGems += Math.floor(rawCoins / 100);
    }
  }
  const legacyEggKeys = ["eggs", "unhatchedEggs", "eggInventory"];
  if (legacyEggKeys.some((k) => k in raw)) {
    didMigrate = true;
    const eggCount = countLegacyUnhatchedEggs(raw);
    if (eggCount > 0) {
      bonusGems += eggCount * 100;
    }
  }
  const removedLegacyKeys = ["coins", "eggs", "unhatchedEggs", "eggInventory"];
  if (removedLegacyKeys.some((k) => k in raw)) {
    didMigrate = true;
  }
  const { legacyVaultAmount, hadVaultFields } = extractLegacyVaultOrichalcum(raw);
  if (hadVaultFields) {
    didMigrate = true;
  }
  const baseReadyOrichalcum = typeof raw.orichalcumReady === "number" && Number.isFinite(raw.orichalcumReady) ? Math.max(0, Math.floor(raw.orichalcumReady)) : typeof raw.orichalcum === "number" && Number.isFinite(raw.orichalcum) ? Math.max(0, Math.floor(raw.orichalcum)) : base.orichalcumReady;
  const readyOrichalcum = baseReadyOrichalcum + legacyVaultAmount;
  if (!("orichalcumReady" in raw) && "orichalcum" in raw) {
    didMigrate = true;
  }
  const baseGems = typeof raw.gems === "number" && Number.isFinite(raw.gems) ? Math.max(0, Math.floor(raw.gems)) : base.gems;
  const rawOwned = raw.ownedSlimes && typeof raw.ownedSlimes === "object" ? raw.ownedSlimes : null;
  const normalizedOwned = {};
  if (rawOwned) {
    for (const [key, entry] of Object.entries(rawOwned)) {
      if (!SLIME_MAP[key]) {
        didMigrate = true;
        continue;
      }
      const obj = entry && typeof entry === "object" ? entry : null;
      const isStarter = STARTER_SLIME_IDS.includes(key);
      const rawLv = obj && typeof obj.level === "number" && Number.isFinite(obj.level) ? Math.floor(obj.level) : 1;
      const rawDups = obj && typeof obj.duplicates === "number" && Number.isFinite(obj.duplicates) ? Math.max(0, Math.floor(obj.duplicates)) : 0;
      const cleanLevel = isStarter ? 1 : Math.max(1, Math.min(10, rawLv));
      const cleanDups = isStarter ? 0 : rawDups;
      normalizedOwned[key] = {
        slimeId: key,
        ...cleanLevel > 1 ? { level: cleanLevel } : {},
        ...cleanDups > 0 ? { duplicates: cleanDups } : {}
      };
    }
  }
  const finalOwned = Object.keys(normalizedOwned).length > 0 ? normalizedOwned : base.ownedSlimes;
  const rawDeckInput = Array.isArray(raw.equippedDeckIds) ? raw.equippedDeckIds : [];
  const rawDeck = rawDeckInput.filter(
    (id) => typeof id === "string" && Boolean(finalOwned[id])
  );
  if (rawDeck.length !== rawDeckInput.length || rawDeckInput.length > 3) {
    didMigrate = true;
  }
  const finalDeck = rawDeck.length > 0 ? rawDeck.slice(0, 3) : Object.keys(finalOwned).slice(0, 3);
  const avatarSlimeId = typeof raw.avatarSlimeId === "string" && SLIME_MAP[raw.avatarSlimeId] && finalOwned[raw.avatarSlimeId] ? raw.avatarSlimeId : finalDeck[0] ?? base.avatarSlimeId;
  const migrateQuests = (input) => {
    if (!Array.isArray(input) || input.length === 0) return base.quests;
    const filtered = input.filter((q) => {
      const item = q;
      return item?.type !== "arena" && item?.id !== "q_arena";
    });
    if (filtered.length === 0) return base.quests;
    return filtered.map((q) => {
      const item = q;
      const isCoins = item.rewardType === "coins";
      if (isCoins) didMigrate = true;
      const rawReward = typeof item.rewardAmount === "number" ? item.rewardAmount : 10;
      return {
        ...item,
        rewardType: isCoins ? "orichalcum" : item.rewardType,
        rewardAmount: isCoins ? Math.max(1, Math.floor(rawReward / 10)) : rawReward
      };
    });
  };
  const LEGACY_DEFAULT_MAIL_IDS = /* @__PURE__ */ new Set(["mail_welcome", "mail_ticket"]);
  const migrateMail = (input) => {
    if (!Array.isArray(input) || input.length === 0) return base.mail;
    const filtered = input.filter((m) => {
      const id = m?.id;
      if (typeof id === "string" && LEGACY_DEFAULT_MAIL_IDS.has(id)) {
        didMigrate = true;
        return false;
      }
      return true;
    });
    return filtered.map((m) => {
      const item = m;
      const isCoins = item.rewardType === "coins";
      if (isCoins) didMigrate = true;
      const rawReward = typeof item.rewardAmount === "number" ? item.rewardAmount : void 0;
      return {
        ...item,
        rewardType: isCoins ? "orichalcum" : item.rewardType,
        rewardAmount: isCoins && typeof rawReward === "number" ? Math.max(1, Math.floor(rawReward / 10)) : rawReward
      };
    });
  };
  const rawSettings = raw.settings && typeof raw.settings === "object" ? raw.settings : {};
  const hasEarnerPass = typeof raw.hasEarnerPass === "boolean" ? raw.hasEarnerPass : false;
  const migrated = {
    walletAddress: typeof raw.walletAddress === "string" && raw.walletAddress.trim() ? raw.walletAddress.trim() : void 0,
    nickname: typeof raw.nickname === "string" && raw.nickname.trim() ? raw.nickname : base.nickname,
    avatarSlimeId,
    accountCreatedAtMs: typeof raw.accountCreatedAtMs === "number" && Number.isFinite(raw.accountCreatedAtMs) ? raw.accountCreatedAtMs : base.accountCreatedAtMs,
    tickets: typeof raw.tickets === "number" ? raw.tickets : base.tickets,
    maxTickets: typeof raw.maxTickets === "number" ? raw.maxTickets : base.maxTickets,
    lastTicketUpdateMs: typeof raw.lastTicketUpdateMs === "number" ? raw.lastTicketUpdateMs : base.lastTicketUpdateMs,
    orichalcum: readyOrichalcum,
    orichalcumReady: readyOrichalcum,
    hasEarnerPass,
    usdBalance: typeof raw.usdBalance === "number" && Number.isFinite(raw.usdBalance) ? Math.max(0, Number(raw.usdBalance.toFixed(2))) : 0,
    withdrawalRequests: normalizeWithdrawals(raw.withdrawalRequests, today),
    operatorAtkLevel: typeof raw.operatorAtkLevel === "number" && Number.isFinite(raw.operatorAtkLevel) ? Math.max(0, Math.min(5, Math.floor(raw.operatorAtkLevel))) : 0,
    operatorGoldLevel: typeof raw.operatorGoldLevel === "number" && Number.isFinite(raw.operatorGoldLevel) ? Math.max(0, Math.min(5, Math.floor(raw.operatorGoldLevel))) : 0,
    arenaBattlesToday: typeof raw.arenaBattlesToday === "number" && Number.isFinite(raw.arenaBattlesToday) ? Math.max(0, Math.floor(raw.arenaBattlesToday)) : 0,
    gems: baseGems + bonusGems,
    bestRound: typeof raw.bestRound === "number" ? raw.bestRound : base.bestRound,
    totalKills: typeof raw.totalKills === "number" ? raw.totalKills : base.totalKills,
    totalBattles: typeof raw.totalBattles === "number" ? raw.totalBattles : base.totalBattles,
    totalMerges: typeof raw.totalMerges === "number" ? raw.totalMerges : base.totalMerges,
    leaguePoints: typeof raw.leaguePoints === "number" ? raw.leaguePoints : base.leaguePoints,
    ownedSlimes: finalOwned,
    equippedDeckIds: finalDeck,
    lastDailyResetDate: typeof raw.lastDailyResetDate === "string" ? raw.lastDailyResetDate : base.lastDailyResetDate,
    freeRouletteAvailable: typeof raw.freeRouletteAvailable === "boolean" ? raw.freeRouletteAvailable : base.freeRouletteAvailable,
    guildId: raw.guildId === "ember" || raw.guildId === "glacial" || raw.guildId === "astral" ? raw.guildId : void 0,
    lastGuildClaimDate: typeof raw.lastGuildClaimDate === "string" ? raw.lastGuildClaimDate : void 0,
    quests: migrateQuests(raw.quests),
    mail: migrateMail(raw.mail),
    settings: {
      sfxEnabled: typeof rawSettings.sfxEnabled === "boolean" ? rawSettings.sfxEnabled : base.settings.sfxEnabled,
      sfxVolume: typeof rawSettings.sfxVolume === "number" && Number.isFinite(rawSettings.sfxVolume) ? Math.max(0, Math.min(100, Math.round(rawSettings.sfxVolume))) : base.settings.sfxVolume,
      bgmEnabled: typeof rawSettings.bgmEnabled === "boolean" ? rawSettings.bgmEnabled : base.settings.bgmEnabled ?? true,
      bgmVolume: typeof rawSettings.bgmVolume === "number" && Number.isFinite(rawSettings.bgmVolume) ? Math.max(0, Math.min(100, Math.round(rawSettings.bgmVolume))) : base.settings.bgmVolume ?? 65,
      showDamageNumbers: typeof rawSettings.showDamageNumbers === "boolean" ? rawSettings.showDamageNumbers : base.settings.showDamageNumbers,
      showRangeRing: typeof rawSettings.showRangeRing === "boolean" ? rawSettings.showRangeRing : base.settings.showRangeRing,
      defaultBattleSpeed: hasEarnerPass && rawSettings.defaultBattleSpeed === 2 ? 2 : 1,
      lowFxMode: typeof rawSettings.lowFxMode === "boolean" ? rawSettings.lowFxMode : base.settings.lowFxMode
    }
  };
  return { profile: migrated, didMigrate };
}

// src/server/database.ts
var DATA_DIR = process.env.VERCEL ? path.join(os.tmpdir(), "slime-defense-data") : path.resolve(process.cwd(), "data");
var LOCAL_DB_PATH = path.join(DATA_DIR, "local-db.json");
var SUPABASE_TABLE_NAMES = [
  "players",
  "player_owned_slimes",
  "player_settings",
  "player_quests",
  "player_mail",
  "slime_catalog",
  "withdrawal_requests",
  "battle_runs",
  "arena_matches",
  "roulette_spins",
  "economy_transactions",
  "announcements",
  "quest_templates",
  "promo_codes",
  "promo_redemptions",
  "mail_templates",
  "game_config",
  "security_alerts",
  "wallet_blacklist",
  "admin_users",
  "admin_audit_logs"
];
function createDefaultConfig() {
  return {
    economy: {
      oriPerUsd: ORI_PER_USD,
      minWithdrawUsd: MIN_WITHDRAW_USD,
      withdrawFeeRate: WITHDRAW_FEE_RATE,
      earnerPassPriceUsd: EARNER_PASS_PRICE_USD,
      operatorBuffCostOri: OPERATOR_BUFF_COST_ORI,
      operatorTicketCostOri: OPERATOR_TICKET_COST_ORI,
      rarityGemPrices: { ...SLIME_PRICE_BY_RARITY }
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
      arenaLossLp: -15
    },
    liveops: {
      maintenanceMode: false,
      maintenanceMessage: "The server is currently undergoing scheduled maintenance. Please try again shortly.",
      lobbyBanner: "",
      goldMultiplier: 1,
      orichalcumMultiplier: 1,
      xpMultiplier: 1,
      leaderboardUnlockAtMs: Date.now() + 3 * 24 * 60 * 60 * 1e3
    },
    featureFlags: {
      arenaEnabled: true,
      rouletteEnabled: true,
      exchangeEnabled: true,
      shopEnabled: true,
      promoEnabled: true
    },
    security: {
      nonceTtlMinutes: 5,
      sessionTtlHours: 24,
      maxRequestsPerMinute: 120
    }
  };
}
function createDefaultSlimes() {
  return SLIME_CATALOG.map((s) => ({
    ...s,
    gemPrice: SLIME_PRICE_BY_RARITY[s.rarity],
    isActive: true
  }));
}
function createInitialDbState() {
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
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
      createdAt: nowIso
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
      updatedAt: nowIso
    })),
    promoCodes: [
      {
        code: "SLIME2026",
        rewardType: "gems",
        rewardAmount: 150,
        maxUses: 500,
        usesCount: 0,
        expiresAt: null,
        isActive: true,
        createdBy: "seed",
        createdAt: nowIso
      },
      {
        code: "ORICHALCUM100",
        rewardType: "orichalcum",
        rewardAmount: 100,
        maxUses: 250,
        usesCount: 0,
        expiresAt: null,
        isActive: true,
        createdBy: "seed",
        createdAt: nowIso
      }
    ],
    promoRedemptions: [],
    mailTemplates: [],
    securityAlerts: [],
    walletBlacklist: [],
    adminUsers: [],
    auditLogs: [],
    clientLogs: [],
    config: createDefaultConfig()
  };
}
function isValidSupabaseUrl(url) {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes("YOUR_PROJECT_REF")) return false;
  return /^https:\/\/[a-z0-9-]+\.supabase\.co/i.test(trimmed) || /^https?:\/\//i.test(trimmed);
}
function isValidSupabaseKey(key) {
  if (!key) return false;
  const trimmed = key.trim();
  if (!trimmed || trimmed.includes("YOUR_SUPABASE_") || trimmed.includes("PASTE_YOUR_")) {
    return false;
  }
  return trimmed.length >= 20;
}
function maskUrl(url) {
  try {
    const parsed = new URL(url);
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return url.slice(0, 32);
  }
}
function createDatabaseService(getSecretFingerprint) {
  let state = loadFromDisk();
  let supabaseUrl = process.env.SUPABASE_URL?.trim() || "";
  let supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  let supabaseClient = isValidSupabaseUrl(supabaseUrl) && isValidSupabaseKey(supabaseKey) ? createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  }) : null;
  let lastStatus = {
    configured: Boolean(supabaseClient),
    connected: false,
    mode: supabaseClient ? "supabase" : "local-fallback",
    urlMasked: supabaseClient ? maskUrl(supabaseUrl) : null,
    latencyMs: null,
    error: supabaseClient ? null : "SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY is not configured in .env",
    lastCheckedAt: (/* @__PURE__ */ new Date()).toISOString(),
    secretFingerprint: getSecretFingerprint()
  };
  function loadFromDisk() {
    const base = createInitialDbState();
    try {
      if (!fs.existsSync(LOCAL_DB_PATH)) {
        return base;
      }
      const raw = fs.readFileSync(LOCAL_DB_PATH, "utf8");
      const parsed = JSON.parse(raw);
      const existingSlimeIds = new Set((parsed.slimes ?? []).map((s) => s.id));
      const mergedSlimes = [
        ...parsed.slimes ?? [],
        ...base.slimes.filter((s) => !existingSlimeIds.has(s.id))
      ];
      const migratedPlayers = {};
      for (const [k, rec] of Object.entries(parsed.players ?? {})) {
        if (!rec || !rec.profile) continue;
        migratedPlayers[k] = {
          ...rec,
          profile: migrateSavedProfile(rec.profile).profile
        };
      }
      return {
        ...base,
        ...parsed,
        players: migratedPlayers,
        slimes: mergedSlimes,
        config: {
          ...base.config,
          ...parsed.config ?? {},
          economy: { ...base.config.economy, ...parsed.config?.economy ?? {} },
          battle: { ...base.config.battle, ...parsed.config?.battle ?? {} },
          liveops: { ...base.config.liveops, ...parsed.config?.liveops ?? {} },
          featureFlags: { ...base.config.featureFlags, ...parsed.config?.featureFlags ?? {} },
          security: { ...base.config.security, ...parsed.config?.security ?? {} }
        }
      };
    } catch {
      return base;
    }
  }
  function saveToDisk() {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(state, null, 2), "utf8");
    } catch {
    }
  }
  function makeId(prefix) {
    return `${prefix}_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
  }
  function appendAuditLog(params) {
    const record = {
      id: makeId("aud"),
      featureId: params.featureId ?? null,
      action: params.action,
      actor: params.actor,
      target: params.target ?? null,
      details: params.details ?? {},
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    state.auditLogs.unshift(record);
    if (state.auditLogs.length > 500) {
      state.auditLogs = state.auditLogs.slice(0, 500);
    }
    saveToDisk();
    if (supabaseClient) {
      void supabaseClient.from("admin_audit_logs").insert({
        id: record.id,
        feature_id: record.featureId,
        action: record.action,
        actor: record.actor,
        target: record.target,
        details: record.details,
        created_at: record.createdAt
      });
    }
    return record;
  }
  function recordEconomyTx(params) {
    const tx = {
      id: makeId("tx"),
      walletAddress: params.walletAddress,
      currency: params.currency,
      delta: params.delta,
      balanceAfter: params.balanceAfter,
      txType: params.txType,
      referenceId: params.referenceId ?? null,
      note: params.note ?? "",
      actor: params.actor ?? "system",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    state.economyTransactions.unshift(tx);
    if (state.economyTransactions.length > 1e3) {
      state.economyTransactions = state.economyTransactions.slice(0, 1e3);
    }
    saveToDisk();
    if (supabaseClient) {
      void supabaseClient.from("economy_transactions").insert({
        id: tx.id,
        wallet_address: tx.walletAddress,
        currency: tx.currency,
        delta: tx.delta,
        balance_after: tx.balanceAfter,
        tx_type: tx.txType,
        reference_id: tx.referenceId,
        note: tx.note,
        actor: tx.actor,
        created_at: tx.createdAt
      });
    }
    return tx;
  }
  function recordBattleRun(run) {
    state.battleRuns.unshift(run);
    if (state.battleRuns.length > 500) {
      state.battleRuns = state.battleRuns.slice(0, 500);
    }
    saveToDisk();
    if (supabaseClient) {
      void supabaseClient.from("battle_runs").insert({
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
        created_at: run.createdAt
      });
    }
  }
  function recordRouletteSpin(spin) {
    state.rouletteSpins.unshift(spin);
    if (state.rouletteSpins.length > 500) {
      state.rouletteSpins = state.rouletteSpins.slice(0, 500);
    }
    saveToDisk();
    if (supabaseClient) {
      void supabaseClient.from("roulette_spins").insert({
        id: spin.id,
        wallet_address: spin.walletAddress,
        slice_id: spin.sliceId,
        label: spin.label,
        reward_type: spin.rewardType,
        reward_amount: spin.rewardAmount,
        was_free: spin.wasFree,
        created_at: spin.createdAt
      });
    }
  }
  const hydratedWallets = /* @__PURE__ */ new Set();
  async function syncPlayerToSupabase(rec) {
    if (!supabaseClient) return;
    const p = rec.profile;
    const ops = [
      supabaseClient.from("players").upsert({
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
        updated_at: rec.updatedAt
      }),
      supabaseClient.from("player_settings").upsert({
        wallet_address: rec.walletAddress,
        sfx_enabled: p.settings.sfxEnabled,
        sfx_volume: p.settings.sfxVolume,
        show_damage_numbers: p.settings.showDamageNumbers,
        show_range_ring: p.settings.showRangeRing,
        default_battle_speed: p.settings.defaultBattleSpeed,
        low_fx_mode: p.settings.lowFxMode
      })
    ];
    const ownedRows = Object.keys(p.ownedSlimes).map((slimeId) => ({
      wallet_address: rec.walletAddress,
      slime_id: slimeId
    }));
    if (ownedRows.length > 0) {
      ops.push(supabaseClient.from("player_owned_slimes").upsert(ownedRows));
    }
    if (p.quests.length > 0) {
      ops.push(
        supabaseClient.from("player_quests").upsert(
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
            claimed: q.claimed
          }))
        )
      );
    }
    if (p.mail.length > 0) {
      ops.push(
        supabaseClient.from("player_mail").upsert(
          p.mail.map((m) => ({
            id: m.id,
            wallet_address: rec.walletAddress,
            title: m.title,
            sender: m.sender,
            body: m.body,
            date_label: m.date,
            reward_type: m.rewardType ?? null,
            reward_amount: m.rewardAmount ?? null,
            claimed: m.claimed
          }))
        )
      );
    }
    try {
      await Promise.all(ops);
      lastStatus.connected = true;
    } catch {
    }
  }
  async function syncWithdrawalToSupabase(wd) {
    if (!supabaseClient) return;
    try {
      await supabaseClient.from("withdrawal_requests").upsert({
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
        created_at: wd.createdAt
      });
    } catch {
    }
  }
  async function ensurePlayerLoaded(walletAddress, forceRefresh = false) {
    const key = walletAddress.toLowerCase();
    const existing = state.players[key];
    if (existing && (!forceRefresh && hydratedWallets.has(key) || !supabaseClient)) {
      existing.lastSeenAt = (/* @__PURE__ */ new Date()).toISOString();
      return existing;
    }
    if (supabaseClient) {
      try {
        const [playerRes, ownedRes, settingsRes, questsRes, mailRes, wdRes] = await Promise.all([
          supabaseClient.from("players").select("*").ilike("wallet_address", walletAddress).limit(1).maybeSingle(),
          supabaseClient.from("player_owned_slimes").select("slime_id").ilike("wallet_address", walletAddress),
          supabaseClient.from("player_settings").select("*").ilike("wallet_address", walletAddress).limit(1).maybeSingle(),
          supabaseClient.from("player_quests").select("*").ilike("wallet_address", walletAddress),
          supabaseClient.from("player_mail").select("*").ilike("wallet_address", walletAddress),
          supabaseClient.from("withdrawal_requests").select("*").ilike("wallet_address", walletAddress).order("created_at", { ascending: false }).limit(25)
        ]);
        const row = playerRes.data;
        if (row) {
          const base = createInitialProfile();
          const ownedMap = { ...base.ownedSlimes };
          for (const o of ownedRes.data ?? []) {
            if (o.slime_id) {
              ownedMap[o.slime_id] = existing?.profile.ownedSlimes[o.slime_id] ?? {
                slimeId: o.slime_id
              };
            }
          }
          const sRow = settingsRes.data;
          const rawQuests = questsRes.data ?? [];
          const rawMails = mailRes.data ?? [];
          const rawWds = wdRes.data ?? [];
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
            equippedDeckIds: Array.isArray(row.equipped_deck_ids) ? row.equipped_deck_ids : base.equippedDeckIds,
            lastDailyResetDate: String(row.last_daily_reset_date ?? base.lastDailyResetDate),
            freeRouletteAvailable: typeof row.free_roulette_available === "boolean" ? row.free_roulette_available : base.freeRouletteAvailable,
            referralCode: typeof row.referral_code === "string" && row.referral_code.trim() ? row.referral_code.trim().toUpperCase() : generateReferralCodeFromWallet(walletAddress),
            referralCount: Number(row.referral_count ?? 0),
            referralGemsEarned: Number(row.referral_gems_earned ?? 0),
            quests: rawQuests.length > 0 ? rawQuests.map((q) => ({
              id: String(q.id),
              title: String(q.title),
              description: String(q.description),
              type: q.type,
              target: Number(q.target ?? 1),
              progress: Number(q.progress ?? 0),
              rewardType: q.reward_type,
              rewardAmount: Number(q.reward_amount ?? 1),
              claimed: Boolean(q.claimed)
            })) : base.quests,
            mail: rawMails.map((m) => ({
              id: String(m.id),
              title: String(m.title),
              sender: String(m.sender ?? "Game Master"),
              body: String(m.body ?? ""),
              date: String(m.date_label ?? "Today"),
              rewardType: m.reward_type ?? void 0,
              rewardAmount: typeof m.reward_amount === "number" ? m.reward_amount : void 0,
              claimed: Boolean(m.claimed)
            })),
            withdrawalRequests: rawWds.map((w) => ({
              id: String(w.id),
              grossUsd: Number(w.gross_usd ?? 0),
              feeUsd: Number(w.fee_usd ?? 0),
              netUsd: Number(w.net_usd ?? 0),
              status: w.status === "Processing" || w.status === "Paid" || w.status === "Rejected" ? w.status : "Queued",
              createdAtDate: String(w.created_at_date ?? "")
            })),
            settings: sRow ? {
              sfxEnabled: Boolean(sRow.sfx_enabled ?? true),
              sfxVolume: Number(sRow.sfx_volume ?? 85),
              showDamageNumbers: Boolean(sRow.show_damage_numbers ?? true),
              showRangeRing: Boolean(sRow.show_range_ring ?? true),
              defaultBattleSpeed: Number(sRow.default_battle_speed ?? 1) === 2 ? 2 : 1,
              lowFxMode: Boolean(sRow.low_fx_mode ?? false)
            } : base.settings
          };
          const { profile: migrated } = migrateSavedProfile(rawProfile);
          const hydrated = {
            walletAddress: String(row.wallet_address ?? walletAddress),
            profile: migrated,
            referredByWallet: typeof row.referred_by_wallet === "string" ? row.referred_by_wallet : null,
            isBanned: Boolean(row.is_banned),
            hideFromLeaderboard: existing?.hideFromLeaderboard ?? false,
            banReason: typeof row.ban_reason === "string" ? row.ban_reason : null,
            bannedAt: typeof row.banned_at === "string" ? row.banned_at : null,
            role: row.role === "admin" || row.role === "superadmin" || row.role === "moderator" ? row.role : "player",
            adminNotes: String(row.admin_notes ?? ""),
            lastSeenAt: (/* @__PURE__ */ new Date()).toISOString(),
            createdAt: String(row.created_at ?? (/* @__PURE__ */ new Date()).toISOString()),
            updatedAt: String(row.updated_at ?? (/* @__PURE__ */ new Date()).toISOString())
          };
          state.players[key] = hydrated;
          hydratedWallets.add(key);
          lastStatus.connected = true;
          saveToDisk();
          return hydrated;
        }
      } catch {
      }
    }
    const created = getOrCreatePlayer(walletAddress);
    hydratedWallets.add(key);
    await syncPlayerToSupabase(created);
    return created;
  }
  async function hydrateAllPlayersFromSupabase() {
    if (!supabaseClient) return;
    try {
      const [playersRes, hiddenRes, liveopsRes, wdRes, refRes, runsRes, spinsRes, txRes] = await Promise.all([
        supabaseClient.from("players").select("*").limit(500),
        supabaseClient.from("game_config").select("value").eq("key", "hidden_leaderboard_wallets").limit(1).maybeSingle(),
        supabaseClient.from("game_config").select("value").eq("key", "liveops").limit(1).maybeSingle(),
        supabaseClient.from("withdrawal_requests").select("*").order("created_at", { ascending: false }).limit(200),
        supabaseClient.from("referral_redemptions").select("*").order("created_at", { ascending: false }).limit(300),
        supabaseClient.from("battle_runs").select("*").order("created_at", { ascending: false }).limit(300),
        supabaseClient.from("roulette_spins").select("*").order("created_at", { ascending: false }).limit(300),
        supabaseClient.from("economy_transactions").select("*").order("created_at", { ascending: false }).limit(500)
      ]);
      if (Array.isArray(refRes.data)) {
        state.referralRedemptions = refRes.data.map((r) => ({
          id: String(r.id ?? ""),
          referrerWallet: String(r.referrer_wallet ?? ""),
          refereeWallet: String(r.referee_wallet ?? ""),
          referralCode: String(r.referral_code ?? ""),
          referrerRewardGems: Number(r.referrer_reward_gems ?? REFERRAL_REFERRER_GEMS),
          refereeRewardGems: Number(r.referee_reward_gems ?? REFERRAL_REFEREE_GEMS),
          createdAt: String(r.created_at ?? (/* @__PURE__ */ new Date()).toISOString())
        }));
      }
      if (Array.isArray(runsRes.data) && runsRes.data.length > 0) {
        state.battleRuns = runsRes.data.map((r) => ({
          id: String(r.id ?? ""),
          walletAddress: String(r.wallet_address ?? ""),
          nickname: String(r.nickname ?? "Guardian"),
          roundReached: Number(r.round_reached ?? 1),
          kills: Number(r.kills ?? 0),
          bossesDefeated: Number(r.bosses_defeated ?? 0),
          orichalcumEarned: Number(r.orichalcum_earned ?? 0),
          bonusOrichalcum: Number(r.bonus_orichalcum ?? 0),
          durationSec: Number(r.duration_sec ?? 1),
          antiCheatScore: Number(r.anti_cheat_score ?? 100),
          flagged: Boolean(r.flagged),
          flagReason: typeof r.flag_reason === "string" ? r.flag_reason : null,
          createdAt: String(r.created_at ?? (/* @__PURE__ */ new Date()).toISOString())
        }));
      }
      if (Array.isArray(spinsRes.data) && spinsRes.data.length > 0) {
        state.rouletteSpins = spinsRes.data.map((s) => ({
          id: String(s.id ?? ""),
          walletAddress: String(s.wallet_address ?? ""),
          sliceId: String(s.slice_id ?? ""),
          label: String(s.label ?? ""),
          rewardType: s.reward_type === "gems" || s.reward_type === "tickets" || s.reward_type === "orichalcum" ? s.reward_type : "gems",
          rewardAmount: Number(s.reward_amount ?? 0),
          wasFree: Boolean(s.was_free),
          createdAt: String(s.created_at ?? (/* @__PURE__ */ new Date()).toISOString())
        }));
      }
      if (Array.isArray(txRes.data) && txRes.data.length > 0) {
        state.economyTransactions = txRes.data.map((t) => ({
          id: String(t.id ?? ""),
          walletAddress: String(t.wallet_address ?? ""),
          currency: t.currency === "gems" || t.currency === "tickets" || t.currency === "usd" || t.currency === "pass" || t.currency === "orichalcum" ? t.currency : "gems",
          delta: Number(t.delta ?? 0),
          balanceAfter: Number(t.balance_after ?? 0),
          txType: String(t.tx_type ?? ""),
          referenceId: typeof t.reference_id === "string" ? t.reference_id : null,
          note: String(t.note ?? ""),
          actor: String(t.actor ?? "system"),
          createdAt: String(t.created_at ?? (/* @__PURE__ */ new Date()).toISOString())
        }));
      }
      if (Array.isArray(wdRes.data) && wdRes.data.length > 0) {
        state.withdrawals = wdRes.data.map((w) => ({
          id: String(w.id),
          walletAddress: String(w.wallet_address ?? ""),
          createdAtDate: String(w.created_at_date ?? ""),
          oriAmount: Number(w.ori_amount ?? 0),
          grossUsd: Number(w.gross_usd ?? 0),
          feeUsd: Number(w.fee_usd ?? 0),
          netUsd: Number(w.net_usd ?? 0),
          status: w.status === "Processing" || w.status === "Paid" || w.status === "Rejected" ? w.status : "Queued",
          txHash: typeof w.tx_hash === "string" ? w.tx_hash : null,
          reviewedBy: typeof w.reviewed_by === "string" ? w.reviewed_by : null,
          reviewNote: typeof w.review_note === "string" ? w.review_note : null,
          reviewedAt: typeof w.reviewed_at === "string" ? w.reviewed_at : null,
          createdAt: String(w.created_at ?? (/* @__PURE__ */ new Date()).toISOString())
        }));
      }
      const hiddenSet = new Set(
        Array.isArray(hiddenRes.data?.value) ? hiddenRes.data.value.filter((v) => typeof v === "string").map((v) => v.toLowerCase()) : []
      );
      if (liveopsRes.data?.value && typeof liveopsRes.data.value === "object") {
        const remoteLiveops = liveopsRes.data.value;
        if (typeof remoteLiveops.leaderboardUnlockAtMs === "number") {
          state.config.liveops.leaderboardUnlockAtMs = remoteLiveops.leaderboardUnlockAtMs;
        }
      }
      for (const row of playersRes.data ?? []) {
        const addr = typeof row.wallet_address === "string" ? row.wallet_address : "";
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
          equippedDeckIds: Array.isArray(row.equipped_deck_ids) ? row.equipped_deck_ids : base.equippedDeckIds,
          lastDailyResetDate: String(row.last_daily_reset_date ?? base.lastDailyResetDate),
          freeRouletteAvailable: typeof row.free_roulette_available === "boolean" ? row.free_roulette_available : base.freeRouletteAvailable,
          referralCode: typeof row.referral_code === "string" && row.referral_code.trim() ? row.referral_code.trim().toUpperCase() : generateReferralCodeFromWallet(addr),
          referralCount: Number(row.referral_count ?? base.referralCount ?? 0),
          referralGemsEarned: Number(row.referral_gems_earned ?? base.referralGemsEarned ?? 0)
        };
        const { profile: migrated } = migrateSavedProfile(rawProfile);
        state.players[key] = {
          walletAddress: addr,
          profile: migrated,
          referredByWallet: typeof row.referred_by_wallet === "string" ? row.referred_by_wallet : existing?.referredByWallet ?? null,
          isBanned: Boolean(row.is_banned),
          hideFromLeaderboard: hiddenSet.size > 0 ? hiddenSet.has(key) : Boolean(existing?.hideFromLeaderboard),
          banReason: typeof row.ban_reason === "string" ? row.ban_reason : null,
          bannedAt: typeof row.banned_at === "string" ? row.banned_at : null,
          role: row.role === "admin" || row.role === "superadmin" || row.role === "moderator" ? row.role : "player",
          adminNotes: String(row.admin_notes ?? existing?.adminNotes ?? ""),
          lastSeenAt: String(row.last_seen_at ?? existing?.lastSeenAt ?? (/* @__PURE__ */ new Date()).toISOString()),
          createdAt: String(row.created_at ?? existing?.createdAt ?? (/* @__PURE__ */ new Date()).toISOString()),
          updatedAt: String(row.updated_at ?? existing?.updatedAt ?? (/* @__PURE__ */ new Date()).toISOString())
        };
      }
      saveToDisk();
    } catch {
    }
  }
  async function syncConfigToSupabase() {
    if (!supabaseClient) return;
    try {
      await supabaseClient.from("game_config").upsert([
        {
          key: "liveops",
          value: state.config.liveops
        },
        {
          key: "economy",
          value: state.config.economy
        },
        {
          key: "battle",
          value: state.config.battle
        }
      ]);
    } catch {
    }
  }
  async function syncHiddenLeaderboardToSupabase() {
    if (!supabaseClient) return;
    try {
      const hiddenList = Object.values(state.players).filter((p) => p.hideFromLeaderboard).map((p) => p.walletAddress.toLowerCase());
      await supabaseClient.from("game_config").upsert([
        {
          key: "hidden_leaderboard_wallets",
          value: hiddenList,
          updated_by: "admin"
        }
      ]);
    } catch {
    }
  }
  function getOrCreatePlayer(walletAddress, initialSeed) {
    const key = walletAddress.toLowerCase();
    const existing = state.players[key];
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    if (existing) {
      existing.lastSeenAt = nowIso;
      return existing;
    }
    const base = initialSeed ? migrateSavedProfile(initialSeed).profile : createInitialProfile();
    const profile = {
      ...base,
      walletAddress,
      referralCode: base.referralCode || generateReferralCodeFromWallet(walletAddress),
      referralCount: base.referralCount ?? 0,
      referralGemsEarned: base.referralGemsEarned ?? 0,
      quests: state.questTemplates.filter((q) => q.isActive).length > 0 ? state.questTemplates.filter((q) => q.isActive).map((q) => ({
        id: q.id,
        title: q.title,
        description: q.description,
        type: q.type,
        target: q.target,
        progress: 0,
        rewardType: q.rewardType,
        rewardAmount: q.rewardAmount,
        claimed: false
      })) : base.quests
    };
    const record = {
      walletAddress,
      profile,
      isBanned: false,
      banReason: null,
      bannedAt: null,
      role: "player",
      adminNotes: "",
      lastSeenAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso
    };
    state.players[key] = record;
    saveToDisk();
    syncPlayerToSupabase(record);
    return record;
  }
  function upsertPlayerProfileFromClient(walletAddress, incomingProfile) {
    const existing = getOrCreatePlayer(walletAddress);
    if (existing.isBanned) {
      return {
        record: existing,
        blockedReason: existing.banReason || "Account is suspended by administrator."
      };
    }
    const { profile: migrated } = migrateSavedProfile(incomingProfile);
    const prev = existing.profile;
    const safeAvatarId = prev.ownedSlimes[migrated.avatarSlimeId] ? migrated.avatarSlimeId : prev.avatarSlimeId;
    const safeDeckIds = migrated.equippedDeckIds.filter((id) => Boolean(prev.ownedSlimes[id])).slice(0, 3);
    const finalDeck = safeDeckIds.length > 0 ? safeDeckIds : prev.equippedDeckIds;
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    existing.profile = {
      ...prev,
      walletAddress,
      nickname: prev.nickname,
      avatarSlimeId: safeAvatarId,
      equippedDeckIds: finalDeck,
      guildId: migrated.guildId ?? prev.guildId,
      settings: {
        ...migrated.settings,
        defaultBattleSpeed: prev.hasEarnerPass && migrated.settings.defaultBattleSpeed === 2 ? 2 : 1
      }
    };
    existing.lastSeenAt = nowIso;
    existing.updatedAt = nowIso;
    saveToDisk();
    syncPlayerToSupabase(existing);
    return { record: existing };
  }
  async function testSupabaseConnection(override) {
    const targetUrl = override?.url?.trim() || supabaseUrl;
    const targetKey = override?.key?.trim() || supabaseKey;
    if (override?.url && override?.key && isValidSupabaseUrl(targetUrl) && isValidSupabaseKey(targetKey)) {
      supabaseUrl = targetUrl;
      supabaseKey = targetKey;
      supabaseClient = createClient(targetUrl, targetKey, {
        auth: { persistSession: false, autoRefreshToken: false }
      });
    }
    if (!isValidSupabaseUrl(targetUrl) || !isValidSupabaseKey(targetKey) || !supabaseClient) {
      lastStatus = {
        configured: false,
        connected: false,
        mode: "local-fallback",
        urlMasked: targetUrl ? maskUrl(targetUrl) : null,
        latencyMs: null,
        error: "Please provide a valid SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.",
        lastCheckedAt: (/* @__PURE__ */ new Date()).toISOString(),
        secretFingerprint: getSecretFingerprint()
      };
      return lastStatus;
    }
    const started = Date.now();
    try {
      const { error } = await supabaseClient.from("game_config").select("key").limit(1);
      const latencyMs = Date.now() - started;
      if (error) {
        lastStatus = {
          configured: true,
          connected: false,
          mode: "local-fallback",
          urlMasked: maskUrl(targetUrl),
          latencyMs,
          error: `${error.message} (make sure SQL schema 001_initial_schema.sql has been executed in Supabase)`,
          lastCheckedAt: (/* @__PURE__ */ new Date()).toISOString(),
          secretFingerprint: getSecretFingerprint()
        };
      } else {
        lastStatus = {
          configured: true,
          connected: true,
          mode: "supabase",
          urlMasked: maskUrl(targetUrl),
          latencyMs,
          error: null,
          lastCheckedAt: (/* @__PURE__ */ new Date()).toISOString(),
          secretFingerprint: getSecretFingerprint()
        };
      }
    } catch (err) {
      lastStatus = {
        configured: true,
        connected: false,
        mode: "local-fallback",
        urlMasked: maskUrl(targetUrl),
        latencyMs: Date.now() - started,
        error: err instanceof Error ? err.message : "Failed to connect to Supabase.",
        lastCheckedAt: (/* @__PURE__ */ new Date()).toISOString(),
        secretFingerprint: getSecretFingerprint()
      };
    }
    return lastStatus;
  }
  async function getTableHealth() {
    const localCounts = {
      players: Object.keys(state.players).length,
      player_owned_slimes: Object.values(state.players).reduce(
        (sum, p) => sum + Object.keys(p.profile.ownedSlimes).length,
        0
      ),
      player_settings: Object.keys(state.players).length,
      player_quests: Object.values(state.players).reduce(
        (sum, p) => sum + p.profile.quests.length,
        0
      ),
      player_mail: Object.values(state.players).reduce(
        (sum, p) => sum + p.profile.mail.length,
        0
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
      admin_audit_logs: state.auditLogs.length
    };
    const results = [];
    for (const table of SUPABASE_TABLE_NAMES) {
      let supabaseCount = null;
      if (supabaseClient && lastStatus.connected) {
        try {
          const { count, error } = await supabaseClient.from(table).select("*", { count: "exact", head: true });
          if (!error && typeof count === "number") {
            supabaseCount = count;
          }
        } catch {
          supabaseCount = null;
        }
      }
      results.push({
        table,
        localCount: localCounts[table] ?? 0,
        supabaseCount
      });
    }
    return results;
  }
  async function syncLocalToSupabase() {
    const status = await testSupabaseConnection();
    if (!status.connected || !supabaseClient) {
      return {
        ok: false,
        syncedTables: 0,
        error: status.error || "Supabase is not connected."
      };
    }
    try {
      for (const rec of Object.values(state.players)) {
        syncPlayerToSupabase(rec);
      }
      if (state.slimes.length > 0) {
        await supabaseClient.from("slime_catalog").upsert(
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
            is_active: s.isActive
          }))
        );
      }
      if (state.announcements.length > 0) {
        await supabaseClient.from("announcements").upsert(
          state.announcements.map((a) => ({
            id: a.id,
            title: a.title,
            tag: a.tag,
            date_label: a.date,
            body: a.body,
            pinned: a.pinned,
            is_active: a.isActive,
            created_at: a.createdAt
          }))
        );
      }
      if (state.questTemplates.length > 0) {
        await supabaseClient.from("quest_templates").upsert(
          state.questTemplates.map((q) => ({
            id: q.id,
            title: q.title,
            description: q.description,
            type: q.type,
            target: q.target,
            reward_type: q.rewardType,
            reward_amount: q.rewardAmount,
            is_active: q.isActive,
            updated_at: q.updatedAt
          }))
        );
      }
      if (state.promoCodes.length > 0) {
        await supabaseClient.from("promo_codes").upsert(
          state.promoCodes.map((c) => ({
            code: c.code,
            reward_type: c.rewardType,
            reward_amount: c.rewardAmount,
            max_uses: c.maxUses,
            uses_count: c.usesCount,
            expires_at: c.expiresAt,
            is_active: c.isActive,
            created_by: c.createdBy,
            created_at: c.createdAt
          }))
        );
      }
      await supabaseClient.from("game_config").upsert([
        { key: "economy", value: state.config.economy, updated_by: "sync" },
        { key: "battle", value: state.config.battle, updated_by: "sync" },
        { key: "liveops", value: state.config.liveops, updated_by: "sync" },
        { key: "feature_flags", value: state.config.featureFlags, updated_by: "sync" },
        { key: "security", value: state.config.security, updated_by: "sync" }
      ]);
      return { ok: true, syncedTables: 6 };
    } catch (err) {
      return {
        ok: false,
        syncedTables: 0,
        error: err instanceof Error ? err.message : "Sync failed"
      };
    }
  }
  function seedSampleData(actor) {
    const sampleWallets = [
      {
        addr: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
        name: "AegisSlime",
        round: 24,
        kills: 1420,
        merges: 185,
        lp: 2240,
        gems: 1280,
        ori: 31500,
        pass: true
      },
      {
        addr: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
        name: "VoltMaster",
        round: 19,
        kills: 910,
        merges: 112,
        lp: 1860,
        gems: 620,
        ori: 14200,
        pass: true
      },
      {
        addr: "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
        name: "FrostNova",
        round: 12,
        kills: 410,
        merges: 54,
        lp: 1320,
        gems: 340,
        ori: 4200,
        pass: false
      }
    ];
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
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
        operatorGoldLevel: s.pass ? 2 : 0
      };
      rec.updatedAt = nowIso;
      syncPlayerToSupabase(rec);
    }
    if (state.withdrawals.length === 0) {
      state.withdrawals.push(
        {
          id: makeId("wd"),
          walletAddress: sampleWallets[0].addr,
          nickname: "AegisSlime",
          createdAtDate: today,
          oriAmount: 25e3,
          grossUsd: 5,
          feeUsd: 0.25,
          netUsd: 4.75,
          status: "Queued",
          txHash: null,
          reviewedBy: null,
          reviewNote: null,
          reviewedAt: null,
          createdAt: nowIso
        },
        {
          id: makeId("wd"),
          walletAddress: sampleWallets[1].addr,
          nickname: "VoltMaster",
          createdAtDate: today,
          oriAmount: 5e4,
          grossUsd: 10,
          feeUsd: 0.5,
          netUsd: 9.5,
          status: "Paid",
          txHash: "0x9a8f12c40e12d4b8871a19ff0021c9d7e34a1109c72244a1b980e2f1098c3312",
          reviewedBy: "seed",
          reviewNote: "Batch #1 settled",
          reviewedAt: nowIso,
          createdAt: nowIso
        }
      );
    }
    if (state.battleRuns.length === 0) {
      state.battleRuns.push(
        {
          id: makeId("run"),
          walletAddress: sampleWallets[0].addr,
          nickname: "AegisSlime",
          roundReached: 24,
          kills: 340,
          bossesDefeated: 2,
          orichalcumEarned: 480,
          bonusOrichalcum: 60,
          durationSec: 640,
          antiCheatScore: 99,
          flagged: false,
          flagReason: null,
          createdAt: nowIso
        },
        {
          id: makeId("run"),
          walletAddress: sampleWallets[2].addr,
          nickname: "FrostNova",
          roundReached: 45,
          kills: 820,
          bossesDefeated: 4,
          orichalcumEarned: 1950,
          bonusOrichalcum: 300,
          durationSec: 42,
          antiCheatScore: 18,
          flagged: true,
          flagReason: "Round 45 reached in 42s (impossible wave duration)",
          createdAt: nowIso
        }
      );
    }
    if (state.securityAlerts.length === 0) {
      state.securityAlerts.push({
        id: makeId("sec"),
        walletAddress: sampleWallets[2].addr,
        severity: "high",
        category: "anti_cheat_speed",
        message: "Battle run cleared 45 rounds in 42 seconds \u2014 flagged for review.",
        resolved: false,
        resolutionNote: null,
        resolvedBy: null,
        resolvedAt: null,
        createdAt: nowIso
      });
    }
    if (state.arenaMatches.length === 0) {
      state.arenaMatches.push({
        id: makeId("arena"),
        walletAddress: sampleWallets[0].addr,
        nickname: "AegisSlime",
        opponentId: "opp_4",
        opponentName: "VoltSovereign",
        won: true,
        playerScore: 1480,
        opponentScore: 1290,
        pointsDelta: 35,
        orichalcumReward: 80,
        createdAt: nowIso
      });
    }
    if (state.adminUsers.length === 0) {
      state.adminUsers.push({
        walletAddress: sampleWallets[0].addr,
        label: "Lead Game Master",
        role: "superadmin",
        isActive: true,
        createdAt: nowIso
      });
    }
    saveToDisk();
    appendAuditLog({
      featureId: 85,
      action: "database.seed_sample_data",
      actor,
      details: { players: sampleWallets.length }
    });
  }
  function runIntegrityCheck() {
    const issues = [];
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
      checkedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
  }
  function safeTablePreview(table, limit = 25) {
    const cap = Math.max(1, Math.min(100, limit));
    switch (table) {
      case "players":
        return Object.values(state.players).slice(0, cap).map((p) => ({
          walletAddress: p.walletAddress,
          nickname: p.profile.nickname,
          gems: p.profile.gems,
          orichalcumReady: p.profile.orichalcumReady,
          usdBalance: p.profile.usdBalance,
          bestRound: p.profile.bestRound,
          isBanned: p.isBanned
        }));
      case "slime_catalog":
        return state.slimes.slice(0, cap);
      case "withdrawal_requests":
        return state.withdrawals.slice(0, cap);
      case "battle_runs":
        return state.battleRuns.slice(0, cap);
      case "arena_matches":
        return state.arenaMatches.slice(0, cap);
      case "roulette_spins":
        return state.rouletteSpins.slice(0, cap);
      case "economy_transactions":
        return state.economyTransactions.slice(0, cap);
      case "announcements":
        return state.announcements.slice(0, cap);
      case "quest_templates":
        return state.questTemplates.slice(0, cap);
      case "promo_codes":
        return state.promoCodes.slice(0, cap);
      case "promo_redemptions":
        return state.promoRedemptions.slice(0, cap);
      case "mail_templates":
        return state.mailTemplates.slice(0, cap);
      case "security_alerts":
        return state.securityAlerts.slice(0, cap);
      case "wallet_blacklist":
        return state.walletBlacklist.slice(0, cap);
      case "admin_users":
        return state.adminUsers.slice(0, cap);
      case "admin_audit_logs":
        return state.auditLogs.slice(0, cap);
      case "game_config":
        return Object.entries(state.config).map(([key, value]) => ({ key, value }));
      default:
        return [];
    }
  }
  return {
    getState: () => state,
    setState: (next) => {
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
      secretFingerprint: getSecretFingerprint()
    }),
    getTableHealth,
    syncLocalToSupabase,
    seedSampleData,
    runIntegrityCheck,
    safeTablePreview,
    isWalletBlacklisted: (address) => state.walletBlacklist.some(
      (b) => b.walletAddress.toLowerCase() === address.toLowerCase()
    ),
    isTxHashUsedInSupabase: async (txHash) => {
      if (!supabaseClient) return false;
      try {
        const { data } = await supabaseClient.from("economy_transactions").select("id").ilike("reference_id", txHash).limit(1);
        return Array.isArray(data) && data.length > 0;
      } catch {
        return false;
      }
    },
    setPlayerUsernameOnce: async (walletAddress, desiredUsername) => {
      const existing = getOrCreatePlayer(walletAddress);
      if (existing.isBanned) {
        return {
          ok: false,
          status: 403,
          error: existing.banReason || "Account is suspended by administrator."
        };
      }
      if (hasLockedUsername(existing.profile.nickname)) {
        return {
          ok: false,
          status: 409,
          error: "Username has already been set and cannot be changed."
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
        if ((p.profile.nickname ?? "").trim().toLowerCase() === lowerDesired) {
          return {
            ok: false,
            status: 409,
            error: "This username is already taken. Choose another."
          };
        }
      }
      if (supabaseClient) {
        try {
          const { data } = await supabaseClient.from("players").select("wallet_address").ilike("nickname", check.username).neq("wallet_address", existing.walletAddress).limit(1);
          if (Array.isArray(data) && data.length > 0) {
            return {
              ok: false,
              status: 409,
              error: "This username is already taken. Choose another."
            };
          }
        } catch {
        }
      }
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      existing.profile = {
        ...existing.profile,
        nickname: check.username
      };
      existing.lastSeenAt = nowIso;
      existing.updatedAt = nowIso;
      saveToDisk();
      await syncPlayerToSupabase(existing);
      return { ok: true, profile: existing.profile };
    },
    isAdminWallet: (address) => {
      const treasuryWallet = (process.env.TREASURY_WALLET_ADDRESS?.trim() || TREASURY_WALLET_ADDRESS).toLowerCase();
      if (address.toLowerCase() === treasuryWallet) return true;
      const envWallets = (process.env.ADMIN_WALLETS ?? "").split(",").map((w) => w.trim().toLowerCase()).filter(Boolean);
      if (envWallets.includes(address.toLowerCase())) return true;
      return state.adminUsers.some(
        (u) => u.isActive && u.walletAddress.toLowerCase() === address.toLowerCase()
      );
    },
    getReferralStatus: async (walletAddress) => {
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
        rec.profile.referredByCode = referredByCode ?? void 0;
        rec.profile.referredByNickname = referredByNickname ?? void 0;
      }
      const localRows = (state.referralRedemptions ?? []).filter((r) => r.referrerWallet.toLowerCase() === rec.walletAddress.toLowerCase()).map((r) => {
        const referee = state.players[r.refereeWallet.toLowerCase()];
        return {
          id: r.id,
          refereeNickname: referee?.profile.nickname ?? "Guardian",
          refereeWallet: r.refereeWallet,
          rewardGems: r.referrerRewardGems,
          createdAt: r.createdAt
        };
      });
      let referrals = localRows;
      if (supabaseClient) {
        try {
          const { data } = await supabaseClient.from("referral_redemptions").select("id, referee_wallet, referrer_reward_gems, created_at").ilike("referrer_wallet", rec.walletAddress).order("created_at", { ascending: false }).limit(25);
          if (Array.isArray(data) && data.length > 0) {
            referrals = await Promise.all(
              data.map(async (row) => {
                const w = String(row.referee_wallet ?? "");
                const known = state.players[w.toLowerCase()];
                let nick = known?.profile.nickname;
                if (!nick && w) {
                  try {
                    const loaded = await ensurePlayerLoaded(w);
                    nick = loaded.profile.nickname;
                  } catch {
                    nick = "Guardian";
                  }
                }
                return {
                  id: String(row.id ?? ""),
                  refereeNickname: nick || "Guardian",
                  refereeWallet: w,
                  rewardGems: Number(row.referrer_reward_gems ?? REFERRAL_REFERRER_GEMS),
                  createdAt: String(row.created_at ?? (/* @__PURE__ */ new Date()).toISOString())
                };
              })
            );
          }
        } catch {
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
        referrals
      };
    },
    activateReferralCode: async (walletAddress, rawCode) => {
      const player = await ensurePlayerLoaded(walletAddress, true);
      if (player.isBanned) {
        return {
          ok: false,
          status: 403,
          error: player.banReason || "Account is suspended by administrator."
        };
      }
      if (!player.profile.hasEarnerPass) {
        return {
          ok: false,
          status: 403,
          error: "Active SlimePass is required to activate a referral code."
        };
      }
      if (player.referredByWallet || player.profile.referredByCode) {
        return {
          ok: false,
          status: 409,
          error: "You have already activated a referral code."
        };
      }
      const code = normalizeReferralCode(rawCode);
      if (!isValidReferralCodeFormat(code)) {
        return {
          ok: false,
          status: 400,
          error: "Invalid referral code format."
        };
      }
      let referrer = Object.values(state.players).find(
        (p) => (p.profile.referralCode ?? "").toUpperCase() === code
      );
      if (!referrer && supabaseClient) {
        try {
          const { data } = await supabaseClient.from("players").select("wallet_address").ilike("referral_code", code).limit(1).maybeSingle();
          const refAddr = data?.wallet_address;
          if (typeof refAddr === "string" && refAddr) {
            referrer = await ensurePlayerLoaded(refAddr, true);
          }
        } catch {
        }
      }
      if (!referrer) {
        return {
          ok: false,
          status: 404,
          error: "Referral code not found."
        };
      }
      if (referrer.walletAddress.toLowerCase() === player.walletAddress.toLowerCase()) {
        return {
          ok: false,
          status: 400,
          error: "You cannot use your own referral code."
        };
      }
      if (referrer.isBanned || state.walletBlacklist.some(
        (b) => b.walletAddress.toLowerCase() === referrer.walletAddress.toLowerCase()
      )) {
        return {
          ok: false,
          status: 403,
          error: "This referral code is currently unavailable."
        };
      }
      if (!referrer.profile.hasEarnerPass) {
        return {
          ok: false,
          status: 403,
          error: "Referrer must have an active SlimePass for their code to be used."
        };
      }
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      const dateLabel = nowIso.slice(0, 10);
      const redemptionId = makeId("ref");
      const refCode = referrer.profile.referralCode || code;
      player.referredByWallet = referrer.walletAddress;
      player.profile = {
        ...player.profile,
        referredByCode: refCode,
        referredByNickname: referrer.profile.nickname,
        mail: [
          {
            id: makeId("mail"),
            title: "Referral Welcome Bonus",
            sender: "Castle Council",
            body: `You activated referral code ${refCode} (${referrer.profile.nickname}). Claim your ${REFERRAL_REFEREE_GEMS} Gems welcome gift!`,
            date: dateLabel,
            rewardType: "gems",
            rewardAmount: REFERRAL_REFEREE_GEMS,
            claimed: false
          },
          ...player.profile.mail
        ]
      };
      player.updatedAt = nowIso;
      referrer.profile = {
        ...referrer.profile,
        referralCount: (referrer.profile.referralCount ?? 0) + 1,
        referralGemsEarned: (referrer.profile.referralGemsEarned ?? 0) + REFERRAL_REFERRER_GEMS,
        mail: [
          {
            id: makeId("mail"),
            title: "Referral Bonus Earned!",
            sender: "Castle Council",
            body: `${player.profile.nickname} activated your referral code (${refCode}). Claim your ${REFERRAL_REFERRER_GEMS} Gems reward!`,
            date: dateLabel,
            rewardType: "gems",
            rewardAmount: REFERRAL_REFERRER_GEMS,
            claimed: false
          },
          ...referrer.profile.mail
        ]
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
          createdAt: nowIso
        },
        ...state.referralRedemptions ?? []
      ].slice(0, 1e3);
      saveToDisk();
      if (supabaseClient) {
        try {
          await supabaseClient.from("referral_redemptions").insert({
            id: redemptionId,
            referrer_wallet: referrer.walletAddress,
            referee_wallet: player.walletAddress,
            referral_code: refCode,
            referrer_reward_gems: REFERRAL_REFERRER_GEMS,
            referee_reward_gems: REFERRAL_REFEREE_GEMS,
            created_at: nowIso
          });
        } catch {
        }
      }
      await Promise.all([
        syncPlayerToSupabase(player),
        syncPlayerToSupabase(referrer)
      ]);
      recordEconomyTx({
        walletAddress: player.walletAddress,
        currency: "gems",
        delta: REFERRAL_REFEREE_GEMS,
        balanceAfter: player.profile.gems,
        txType: "referral_welcome_mail",
        referenceId: redemptionId,
        note: `Activated code ${refCode} from ${referrer.profile.nickname} (+${REFERRAL_REFEREE_GEMS} Gems sent to Mail)`,
        actor: player.walletAddress
      });
      recordEconomyTx({
        walletAddress: referrer.walletAddress,
        currency: "gems",
        delta: REFERRAL_REFERRER_GEMS,
        balanceAfter: referrer.profile.gems,
        txType: "referral_bonus_mail",
        referenceId: redemptionId,
        note: `${player.profile.nickname} used code ${refCode} (+${REFERRAL_REFERRER_GEMS} Gems sent to Mail)`,
        actor: player.walletAddress
      });
      return {
        ok: true,
        profile: player.profile,
        referrerNickname: referrer.profile.nickname,
        referredByCode: refCode
      };
    }
  };
}

// src/server/security.ts
function createRateLimiter(options) {
  const buckets = /* @__PURE__ */ new Map();
  const prune = (now) => {
    if (buckets.size < 1e3) return;
    for (const [key, b] of buckets.entries()) {
      if (b.resetAt <= now) buckets.delete(key);
    }
  };
  return (req, res, next) => {
    const now = Date.now();
    prune(now);
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const key = `${options.name}:${ip}`;
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + options.windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    const remaining = Math.max(0, options.max - bucket.count);
    const resetSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1e3));
    res.setHeader("X-RateLimit-Limit", String(options.max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(resetSec));
    if (bucket.count > options.max) {
      res.setHeader("Retry-After", String(resetSec));
      res.status(429).json({
        error: "Too many requests. Please slow down and try again shortly.",
        retryAfterSec: resetSec
      });
      return;
    }
    next();
  };
}
function securityHeadersMiddleware(_req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https://*.supabase.co ws: wss:",
      "frame-ancestors 'none'",
      "base-uri 'self'"
    ].join("; ")
  );
  next();
}
function sanitizePlainText(raw, maxLength, fallback = "") {
  if (typeof raw !== "string") return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, "").replace(/[<>]/g, "").replace(/javascript:/gi, "").trim().slice(0, maxLength);
  return cleaned || fallback;
}

// src/server/adminRoutes.ts
function registerAdminRoutes(app2, db, walletAuth, getApiMetrics) {
  let adminPassword = process.env.ADMIN_PASSWORD?.trim() || "slime-admin-2026";
  const adminTokens = /* @__PURE__ */ new Map();
  const baseSecret = process.env.SESSION_SECRET?.trim() || crypto2.randomBytes(32).toString("hex");
  const adminSigningKey = crypto2.createHash("sha256").update(`admin:${baseSecret}`).digest();
  function signAdminToken(actor) {
    const id = crypto2.randomBytes(16).toString("hex");
    const exp = Date.now() + 12 * 60 * 60 * 1e3;
    const payload = Buffer.from(JSON.stringify({ id, actor, exp })).toString("base64url");
    const sig = crypto2.createHmac("sha256", adminSigningKey).update(payload).digest("base64url");
    adminTokens.set(id, { actor, expiresAt: exp });
    return `${payload}.${sig}`;
  }
  function verifyAdminHeader(authHeader) {
    if (typeof authHeader !== "string") return null;
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) return null;
    const raw = match[1].trim();
    const dotIdx = raw.indexOf(".");
    if (dotIdx <= 0) return null;
    const payload = raw.slice(0, dotIdx);
    const sig = raw.slice(dotIdx + 1);
    const expectedSig = crypto2.createHmac("sha256", adminSigningKey).update(payload).digest("base64url");
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto2.timingSafeEqual(a, b)) {
      const walletSession = walletAuth.verifyBearerHeader(authHeader);
      if (walletSession && db.isAdminWallet(walletSession.address)) {
        return `wallet:${walletSession.address}`;
      }
      return null;
    }
    try {
      const parsed = JSON.parse(
        Buffer.from(payload, "base64url").toString("utf8")
      );
      if (!parsed || typeof parsed.actor !== "string" || typeof parsed.exp !== "number") {
        return null;
      }
      if (parsed.exp <= Date.now()) {
        adminTokens.delete(parsed.id);
        return null;
      }
      return parsed.actor;
    } catch {
      return null;
    }
  }
  const requireAdmin = (req, res, next) => {
    const actor = verifyAdminHeader(req.headers.authorization);
    if (!actor) {
      res.status(401).json({ error: "Admin authentication required." });
      return;
    }
    req.adminActor = actor;
    next();
  };
  const adminLoginLimiter = createRateLimiter({
    windowMs: 5 * 60 * 1e3,
    max: 8,
    name: "admin-login"
  });
  const adminApiLimiter = createRateLimiter({
    windowMs: 60 * 1e3,
    max: 120,
    name: "admin-api"
  });
  app2.use("/api/admin/", adminApiLimiter);
  app2.post("/api/admin/login", adminLoginLimiter, (req, res) => {
    const body = req.body ?? {};
    const password = typeof body.password === "string" ? body.password : "";
    const walletToken = typeof body.walletToken === "string" ? body.walletToken : "";
    if (walletToken) {
      const session = walletAuth.verifyBearerHeader(`Bearer ${walletToken}`);
      if (session && db.isAdminWallet(session.address)) {
        const token2 = signAdminToken(`wallet:${session.address}`);
        db.appendAuditLog({
          featureId: 77,
          action: "admin.login_wallet",
          actor: session.address
        });
        res.json({ token: token2, actor: session.address });
        return;
      }
    }
    const pBuf = Buffer.from(password, "utf8");
    const eBuf = Buffer.from(adminPassword, "utf8");
    if (pBuf.length !== eBuf.length || !crypto2.timingSafeEqual(pBuf, eBuf)) {
      res.status(401).json({ error: "Invalid admin password." });
      return;
    }
    const token = signAdminToken("admin:console");
    db.appendAuditLog({
      featureId: 94,
      action: "admin.login_password",
      actor: "admin:console"
    });
    res.json({ token, actor: "admin:console" });
  });
  app2.get("/api/admin/session", requireAdmin, (req, res) => {
    res.json({ authenticated: true, actor: req.adminActor });
  });
  app2.post("/api/admin/logout", (req, res) => {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === "string") {
      const m = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
      if (m) {
        const dotIdx = m[1].indexOf(".");
        if (dotIdx > 0) {
          try {
            const parsed = JSON.parse(
              Buffer.from(m[1].slice(0, dotIdx), "base64url").toString("utf8")
            );
            if (parsed.id) adminTokens.delete(parsed.id);
          } catch {
          }
        }
      }
    }
    res.json({ ok: true });
  });
  app2.get("/api/admin/bootstrap", requireAdmin, async (_req, res) => {
    await db.hydrateAllPlayersFromSupabase();
    const st = db.getState();
    const supabaseStatus = await db.testSupabaseConnection();
    const tableHealth = await db.getTableHealth();
    const payload = {
      supabaseStatus,
      players: Object.values(st.players),
      slimes: st.slimes,
      withdrawals: st.withdrawals,
      battleRuns: st.battleRuns,
      arenaMatches: st.arenaMatches,
      rouletteSpins: st.rouletteSpins,
      rouletteSlices: st.rouletteSlices,
      economyTransactions: st.economyTransactions,
      announcements: st.announcements,
      questTemplates: st.questTemplates,
      promoCodes: st.promoCodes,
      promoRedemptions: st.promoRedemptions,
      referralRedemptions: st.referralRedemptions ?? [],
      mailTemplates: st.mailTemplates,
      securityAlerts: st.securityAlerts,
      walletBlacklist: st.walletBlacklist,
      adminUsers: st.adminUsers,
      auditLogs: st.auditLogs,
      clientLogs: st.clientLogs,
      activeSessions: walletAuth.listActiveSessions(),
      config: st.config,
      tableHealth,
      apiMetrics: getApiMetrics()
    };
    res.json(payload);
  });
  app2.get("/api/admin/database/schema", requireAdmin, (_req, res) => {
    const schemaPath = path2.resolve(
      process.cwd(),
      "supabase/migrations/001_initial_schema.sql"
    );
    const sql = fs2.existsSync(schemaPath) ? fs2.readFileSync(schemaPath, "utf8") : "-- Schema file not found";
    res.json({ sql, filename: "001_initial_schema.sql" });
  });
  app2.post("/api/admin/action", requireAdmin, async (req, res) => {
    const actor = req.adminActor || "admin";
    const body = req.body ?? {};
    const action = body.action || "";
    const featureId = typeof body.featureId === "number" ? body.featureId : null;
    const p = body.payload ?? {};
    const st = db.getState();
    const findPlayer = (wallet) => {
      if (typeof wallet !== "string" || !wallet.trim()) return null;
      return st.players[wallet.trim().toLowerCase()] ?? null;
    };
    const findAndHydratePlayer = async (wallet) => {
      if (typeof wallet !== "string" || !wallet.trim()) return null;
      const clean = wallet.trim();
      await db.ensurePlayerLoaded(clean, true);
      return st.players[clean.toLowerCase()] ?? null;
    };
    try {
      switch (action) {
        // === PLAYERS (Features 13-20) ===
        case "player.update_identity": {
          const rec = await findAndHydratePlayer(p.walletAddress);
          if (!rec) return res.status(404).json({ error: "Player not found" });
          if (typeof p.nickname === "string" && p.nickname.trim()) {
            rec.profile.nickname = p.nickname.trim().slice(0, 28);
          }
          if (typeof p.avatarSlimeId === "string" && SLIME_MAP[p.avatarSlimeId]) {
            rec.profile.avatarSlimeId = p.avatarSlimeId;
          }
          if (typeof p.adminNotes === "string") {
            rec.adminNotes = p.adminNotes.slice(0, 500);
          }
          rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
          db.saveToDisk();
          await db.syncPlayerToSupabase(rec);
          db.appendAuditLog({ featureId: 13, action, actor, target: rec.walletAddress });
          return res.json({ ok: true, player: rec });
        }
        case "player.adjust_currency": {
          const rec = await findAndHydratePlayer(p.walletAddress);
          if (!rec) return res.status(404).json({ error: "Player not found" });
          const currency = p.currency;
          const clearToZero = Boolean(p.clear);
          const rawDelta = Number(p.delta);
          const reason = String(p.reason || (clearToZero ? "Admin cleared balance" : "Admin adjustment")).slice(0, 160);
          if (!clearToZero && (!Number.isFinite(rawDelta) || rawDelta === 0)) {
            return res.status(400).json({ error: "Delta must be non-zero number." });
          }
          let delta = rawDelta;
          if (clearToZero) {
            const currentVal = currency === "gems" ? rec.profile.gems : currency === "orichalcum" ? rec.profile.orichalcumReady : currency === "usd" ? rec.profile.usdBalance : currency === "tickets" ? rec.profile.tickets : rec.profile.leaguePoints;
            delta = -Math.max(0, currentVal);
          }
          if (!clearToZero && delta > 0 && (currency === "gems" || currency === "orichalcum" || currency === "tickets")) {
            const rewardAmount = Math.max(1, Math.round(delta));
            const currencyLabel = currency === "orichalcum" ? "Crystal" : currency === "gems" ? "Gems" : "Tickets";
            rec.profile.mail.unshift({
              id: db.makeId("mail"),
              title: `Admin Gift: +${rewardAmount.toLocaleString()} ${currencyLabel}`,
              sender: "Game Master",
              body: reason || `You received +${rewardAmount.toLocaleString()} ${currencyLabel} from Admin.`,
              date: getDateKey(),
              rewardType: currency,
              rewardAmount,
              claimed: false
            });
            rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
            db.saveToDisk();
            await db.syncPlayerToSupabase(rec);
            db.appendAuditLog({
              featureId: featureId ?? 14,
              action,
              actor,
              target: rec.walletAddress,
              details: { currency, rewardAmount, deliveredToMail: true, reason }
            });
            return res.json({ ok: true, deliveredToMail: true, player: rec });
          }
          let balanceAfter = 0;
          if (currency === "gems") {
            rec.profile.gems = Math.max(0, Math.round(rec.profile.gems + delta));
            balanceAfter = rec.profile.gems;
          } else if (currency === "orichalcum") {
            const nextOri = Math.max(0, Math.round(rec.profile.orichalcumReady + delta));
            rec.profile = syncReadyOrichalcum(rec.profile, nextOri);
            balanceAfter = nextOri;
          } else if (currency === "usd") {
            rec.profile.usdBalance = Math.max(
              0,
              Number((rec.profile.usdBalance + delta).toFixed(2))
            );
            balanceAfter = rec.profile.usdBalance;
          } else if (currency === "tickets") {
            rec.profile.tickets = Math.max(0, Math.round(rec.profile.tickets + delta));
            balanceAfter = rec.profile.tickets;
          } else if (currency === "leaguePoints") {
            rec.profile.leaguePoints = Math.max(0, Math.round(rec.profile.leaguePoints + delta));
            balanceAfter = rec.profile.leaguePoints;
          } else {
            return res.status(400).json({ error: "Invalid currency" });
          }
          rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
          if (currency !== "leaguePoints") {
            db.recordEconomyTx({
              walletAddress: rec.walletAddress,
              currency,
              delta,
              balanceAfter,
              txType: "admin_adjust",
              note: reason,
              actor
            });
          }
          db.saveToDisk();
          await db.syncPlayerToSupabase(rec);
          db.appendAuditLog({
            featureId: featureId ?? 14,
            action,
            actor,
            target: rec.walletAddress,
            details: { currency, delta, balanceAfter, reason }
          });
          return res.json({ ok: true, player: rec });
        }
        case "player.reset_daily": {
          const rec = await findAndHydratePlayer(p.walletAddress);
          if (!rec) return res.status(404).json({ error: "Player not found" });
          rec.profile.tickets = rec.profile.maxTickets;
          rec.profile.arenaBattlesToday = 0;
          rec.profile.freeRouletteAvailable = true;
          rec.profile.lastDailyResetDate = getDateKey();
          rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
          db.saveToDisk();
          await db.syncPlayerToSupabase(rec);
          db.appendAuditLog({ featureId: 17, action, actor, target: rec.walletAddress });
          return res.json({ ok: true, player: rec });
        }
        case "player.update_perks": {
          const rec = await findAndHydratePlayer(p.walletAddress);
          if (!rec) return res.status(404).json({ error: "Player not found" });
          if (typeof p.hasEarnerPass === "boolean") {
            rec.profile.hasEarnerPass = p.hasEarnerPass;
          }
          if (typeof p.operatorAtkLevel === "number") {
            rec.profile.operatorAtkLevel = Math.max(0, Math.min(5, Math.floor(p.operatorAtkLevel)));
          }
          if (typeof p.operatorGoldLevel === "number") {
            rec.profile.operatorGoldLevel = Math.max(0, Math.min(5, Math.floor(p.operatorGoldLevel)));
          }
          rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
          db.saveToDisk();
          await db.syncPlayerToSupabase(rec);
          db.appendAuditLog({
            featureId: 18,
            action,
            actor,
            target: rec.walletAddress,
            details: {
              hasEarnerPass: rec.profile.hasEarnerPass,
              operatorAtkLevel: rec.profile.operatorAtkLevel,
              operatorGoldLevel: rec.profile.operatorGoldLevel
            }
          });
          return res.json({ ok: true, player: rec });
        }
        case "player.toggle_ban": {
          const rec = await findAndHydratePlayer(p.walletAddress);
          if (!rec) return res.status(404).json({ error: "Player not found" });
          const nextBan = Boolean(p.isBanned);
          rec.isBanned = nextBan;
          rec.banReason = nextBan ? String(p.reason || "Suspended by administrator") : null;
          rec.bannedAt = nextBan ? (/* @__PURE__ */ new Date()).toISOString() : null;
          rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
          db.saveToDisk();
          await db.syncPlayerToSupabase(rec);
          db.appendAuditLog({
            featureId: 19,
            action,
            actor,
            target: rec.walletAddress,
            details: { isBanned: nextBan, reason: rec.banReason }
          });
          return res.json({ ok: true, player: rec });
        }
        case "player.toggle_leaderboard_hide": {
          const rec = await findAndHydratePlayer(p.walletAddress);
          if (!rec) return res.status(404).json({ error: "Player not found" });
          const nextHide = Boolean(p.hideFromLeaderboard);
          rec.hideFromLeaderboard = nextHide;
          rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
          db.saveToDisk();
          await db.syncHiddenLeaderboardToSupabase();
          db.appendAuditLog({
            featureId: 19,
            action,
            actor,
            target: rec.walletAddress,
            details: { hideFromLeaderboard: nextHide }
          });
          return res.json({ ok: true, player: rec });
        }
        case "liveops.set_leaderboard_cooldown": {
          const nowMs = Date.now();
          const currentUnlock = st.config.liveops.leaderboardUnlockAtMs ?? 0;
          let nextUnlock = currentUnlock;
          if (p.unlockNow === true) {
            nextUnlock = 0;
          } else if (typeof p.setDays === "number" && Number.isFinite(p.setDays)) {
            nextUnlock = Math.max(0, nowMs + Math.round(p.setDays * 24 * 3600 * 1e3));
          } else if (typeof p.deltaHours === "number" && Number.isFinite(p.deltaHours)) {
            const base = currentUnlock > nowMs ? currentUnlock : nowMs;
            nextUnlock = Math.max(0, base + Math.round(p.deltaHours * 3600 * 1e3));
          } else if (typeof p.unlockAtMs === "number" && Number.isFinite(p.unlockAtMs)) {
            nextUnlock = Math.max(0, Math.round(p.unlockAtMs));
          }
          st.config.liveops.leaderboardUnlockAtMs = nextUnlock;
          db.saveToDisk();
          await db.syncConfigToSupabase();
          db.appendAuditLog({
            featureId: 50,
            action,
            actor,
            target: "leaderboard_cooldown",
            details: { leaderboardUnlockAtMs: nextUnlock }
          });
          return res.json({ ok: true, leaderboardUnlockAtMs: nextUnlock });
        }
        case "player.grant_slime":
        case "player.revoke_slime": {
          const rec = findPlayer(p.walletAddress);
          const slimeId = String(p.slimeId || "");
          if (!rec) return res.status(404).json({ error: "Player not found" });
          if (!st.slimes.some((s) => s.id === slimeId)) {
            return res.status(404).json({ error: "Slime not found" });
          }
          if (action === "player.grant_slime") {
            rec.profile.ownedSlimes[slimeId] = { slimeId };
            if (rec.profile.equippedDeckIds.length < 3 && !rec.profile.equippedDeckIds.includes(slimeId)) {
              rec.profile.equippedDeckIds.push(slimeId);
            }
          } else {
            if (Object.keys(rec.profile.ownedSlimes).length <= 1) {
              return res.status(400).json({ error: "Player must own at least 1 slime." });
            }
            delete rec.profile.ownedSlimes[slimeId];
            rec.profile.equippedDeckIds = rec.profile.equippedDeckIds.filter((id) => id !== slimeId);
            if (rec.profile.equippedDeckIds.length === 0) {
              rec.profile.equippedDeckIds = [Object.keys(rec.profile.ownedSlimes)[0]];
            }
          }
          rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
          db.saveToDisk();
          db.syncPlayerToSupabase(rec);
          db.appendAuditLog({
            featureId: action === "player.grant_slime" ? 26 : 27,
            action,
            actor,
            target: rec.walletAddress,
            details: { slimeId }
          });
          return res.json({ ok: true, player: rec });
        }
        // === SLIMES (Features 22-30) ===
        case "slime.update": {
          const id = String(p.id || "");
          const idx = st.slimes.findIndex((s) => s.id === id);
          if (idx === -1) return res.status(404).json({ error: "Slime not found" });
          const cur = st.slimes[idx];
          const num = (k, fallback) => typeof p[k] === "number" && Number.isFinite(p[k]) ? p[k] : fallback;
          st.slimes[idx] = {
            ...cur,
            baseAtk: Math.max(1, num("baseAtk", cur.baseAtk)),
            baseSpd: Math.max(0.2, num("baseSpd", cur.baseSpd)),
            elementBonusPct: Math.max(0, num("elementBonusPct", cur.elementBonusPct)),
            rangeTiles: Math.max(1, num("rangeTiles", cur.rangeTiles)),
            critChance: Math.max(0, Math.min(100, num("critChance", cur.critChance))),
            critDamage: Math.max(100, num("critDamage", cur.critDamage)),
            projectileSpeed: Math.max(2, num("projectileSpeed", cur.projectileSpeed)),
            effectBaseChancePct: Math.max(
              0,
              Math.min(100, num("effectBaseChancePct", cur.effectBaseChancePct))
            ),
            effectBaseDurationSec: Math.max(
              0,
              num("effectBaseDurationSec", cur.effectBaseDurationSec)
            ),
            effectBaseTargets: Math.max(
              1,
              Math.round(num("effectBaseTargets", cur.effectBaseTargets))
            ),
            gemPrice: Math.max(1, Math.round(num("gemPrice", cur.gemPrice))),
            isActive: typeof p.isActive === "boolean" ? p.isActive : cur.isActive
          };
          db.saveToDisk();
          db.appendAuditLog({ featureId: featureId ?? 22, action, actor, target: id });
          return res.json({ ok: true, slimes: st.slimes });
        }
        case "slime.bulk_scale": {
          const element = typeof p.element === "string" ? p.element : "ALL";
          const atkPct = Number(p.atkPct) || 0;
          const spdPct = Number(p.spdPct) || 0;
          st.slimes = st.slimes.map((s) => {
            if (element !== "ALL" && s.element !== element) return s;
            return {
              ...s,
              baseAtk: Math.max(1, Number((s.baseAtk * (1 + atkPct / 100)).toFixed(2))),
              baseSpd: Math.max(0.2, Number((s.baseSpd * (1 + spdPct / 100)).toFixed(2)))
            };
          });
          db.saveToDisk();
          db.appendAuditLog({
            featureId: 28,
            action,
            actor,
            details: { element, atkPct, spdPct }
          });
          return res.json({ ok: true, slimes: st.slimes });
        }
        case "slime.reset_defaults": {
          st.slimes = createDefaultSlimes();
          db.saveToDisk();
          db.appendAuditLog({ featureId: 30, action, actor });
          return res.json({ ok: true, slimes: st.slimes });
        }
        // === WITHDRAWALS & ECONOMY (Features 32-38) ===
        case "withdrawal.update_status": {
          const id = String(p.id || "");
          const wd = st.withdrawals.find((w) => w.id === id);
          if (!wd) return res.status(404).json({ error: "Withdrawal request not found" });
          const status = p.status;
          const prevStatus = wd.status;
          wd.status = status;
          wd.txHash = typeof p.txHash === "string" && p.txHash.trim() ? p.txHash.trim() : wd.txHash;
          wd.reviewNote = typeof p.reviewNote === "string" ? p.reviewNote.trim() : wd.reviewNote;
          wd.reviewedBy = actor;
          wd.reviewedAt = (/* @__PURE__ */ new Date()).toISOString();
          if (status === "Rejected" && prevStatus !== "Rejected") {
            const player = findPlayer(wd.walletAddress);
            if (player) {
              const refundOri = wd.oriAmount || Math.round(wd.grossUsd * st.config.economy.oriPerUsd);
              player.profile = syncReadyOrichalcum(
                player.profile,
                player.profile.orichalcumReady + refundOri
              );
              player.profile.usdBalance = Math.max(
                0,
                Number((player.profile.usdBalance - wd.netUsd).toFixed(2))
              );
              db.recordEconomyTx({
                walletAddress: player.walletAddress,
                currency: "orichalcum",
                delta: refundOri,
                balanceAfter: player.profile.orichalcumReady,
                txType: "withdrawal_refund",
                referenceId: wd.id,
                note: wd.reviewNote || "Withdrawal rejected & refunded",
                actor
              });
              await db.syncPlayerToSupabase(player);
            }
          }
          db.saveToDisk();
          await db.syncWithdrawalToSupabase(wd);
          db.appendAuditLog({
            featureId: featureId ?? 32,
            action,
            actor,
            target: wd.id,
            details: { status, txHash: wd.txHash }
          });
          return res.json({ ok: true, withdrawals: st.withdrawals });
        }
        case "withdrawal.batch_approve": {
          const nowIso = (/* @__PURE__ */ new Date()).toISOString();
          let count = 0;
          const syncedWds = [];
          for (const wd of st.withdrawals) {
            if (wd.status === "Queued" || wd.status === "Processing") {
              wd.status = "Paid";
              wd.txHash = wd.txHash || `0xbatch_${Date.now().toString(16)}`;
              wd.reviewedBy = actor;
              wd.reviewNote = "Batch approved by admin";
              wd.reviewedAt = nowIso;
              count += 1;
              syncedWds.push(db.syncWithdrawalToSupabase(wd));
            }
          }
          await Promise.all(syncedWds);
          db.saveToDisk();
          db.appendAuditLog({ featureId: 35, action, actor, details: { count } });
          return res.json({ ok: true, count, withdrawals: st.withdrawals });
        }
        // === BATTLES (Feature 43) ===
        case "battle.toggle_flag": {
          const id = String(p.id || "");
          const run = st.battleRuns.find((r) => r.id === id);
          if (!run) return res.status(404).json({ error: "Battle run not found" });
          run.flagged = Boolean(p.flagged);
          run.flagReason = run.flagged ? String(p.reason || "Manually flagged by admin") : null;
          if (run.flagged && p.clawback) {
            const rec = findPlayer(run.walletAddress);
            const totalOri = run.orichalcumEarned + run.bonusOrichalcum;
            if (rec && totalOri > 0) {
              const nextOri = Math.max(0, rec.profile.orichalcumReady - totalOri);
              rec.profile = syncReadyOrichalcum(rec.profile, nextOri);
              db.recordEconomyTx({
                walletAddress: rec.walletAddress,
                currency: "orichalcum",
                delta: -totalOri,
                balanceAfter: nextOri,
                txType: "anti_cheat_clawback",
                referenceId: run.id,
                note: run.flagReason || "Clawback",
                actor
              });
              db.syncPlayerToSupabase(rec);
            }
          }
          db.saveToDisk();
          db.appendAuditLog({ featureId: 43, action, actor, target: run.id });
          return res.json({ ok: true, battleRuns: st.battleRuns });
        }
        // === QUESTS, ROULETTE & PROMO CODES (Features 51-60) ===
        case "quest.upsert": {
          const id = String(p.id || db.makeId("q"));
          const idx = st.questTemplates.findIndex((q) => q.id === id);
          const next = {
            id,
            title: String(p.title || "New Quest").trim(),
            description: String(p.description || "Complete mission objective").trim(),
            type: p.type || "kills",
            target: Math.max(1, Math.floor(Number(p.target) || 10)),
            rewardType: p.rewardType || "gems",
            rewardAmount: Math.max(1, Math.floor(Number(p.rewardAmount) || 50)),
            isActive: p.isActive !== false,
            updatedAt: (/* @__PURE__ */ new Date()).toISOString()
          };
          if (idx >= 0) st.questTemplates[idx] = next;
          else st.questTemplates.push(next);
          db.saveToDisk();
          db.appendAuditLog({ featureId: featureId ?? 51, action, actor, target: id });
          return res.json({ ok: true, questTemplates: st.questTemplates });
        }
        case "quest.push_to_all": {
          const active = st.questTemplates.filter((q) => q.isActive);
          for (const rec of Object.values(st.players)) {
            rec.profile.quests = active.length > 0 ? active.map((q) => ({
              id: q.id,
              title: q.title,
              description: q.description,
              type: q.type,
              target: q.target,
              progress: 0,
              rewardType: q.rewardType,
              rewardAmount: q.rewardAmount,
              claimed: false
            })) : createDefaultQuests();
            db.syncPlayerToSupabase(rec);
          }
          db.saveToDisk();
          db.appendAuditLog({ featureId: 53, action, actor });
          return res.json({ ok: true, players: Object.values(st.players) });
        }
        case "roulette.update_slices": {
          if (Array.isArray(p.slices)) {
            st.rouletteSlices = p.slices;
            db.saveToDisk();
            db.appendAuditLog({ featureId: 54, action, actor });
          }
          return res.json({ ok: true, rouletteSlices: st.rouletteSlices });
        }
        case "roulette.grant_free_spin": {
          const wallet = typeof p.walletAddress === "string" ? p.walletAddress : "ALL";
          let count = 0;
          for (const rec of Object.values(st.players)) {
            if (wallet === "ALL" || rec.walletAddress.toLowerCase() === wallet.toLowerCase()) {
              rec.profile.freeRouletteAvailable = true;
              count += 1;
              db.syncPlayerToSupabase(rec);
            }
          }
          db.saveToDisk();
          db.appendAuditLog({ featureId: 60, action, actor, target: wallet, details: { count } });
          return res.json({ ok: true, count });
        }
        case "promo.create": {
          const code = String(p.code || "").trim().toUpperCase();
          if (!code) return res.status(400).json({ error: "Promo code is required." });
          const next = {
            code,
            rewardType: p.rewardType || "gems",
            rewardAmount: Math.max(1, Math.floor(Number(p.rewardAmount) || 100)),
            maxUses: Math.max(1, Math.floor(Number(p.maxUses) || 100)),
            usesCount: 0,
            expiresAt: typeof p.expiresAt === "string" && p.expiresAt ? p.expiresAt : null,
            isActive: true,
            createdBy: actor,
            createdAt: (/* @__PURE__ */ new Date()).toISOString()
          };
          st.promoCodes = [next, ...st.promoCodes.filter((c) => c.code !== code)];
          db.saveToDisk();
          db.appendAuditLog({ featureId: 56, action, actor, target: code });
          return res.json({ ok: true, promoCodes: st.promoCodes });
        }
        case "promo.toggle": {
          const code = String(p.code || "").toUpperCase();
          const item = st.promoCodes.find((c) => c.code === code);
          if (!item) return res.status(404).json({ error: "Promo code not found" });
          item.isActive = !item.isActive;
          db.saveToDisk();
          db.appendAuditLog({ featureId: 57, action, actor, target: code });
          return res.json({ ok: true, promoCodes: st.promoCodes });
        }
        case "promo.delete": {
          const code = String(p.code || "").toUpperCase();
          st.promoCodes = st.promoCodes.filter((c) => c.code !== code);
          db.saveToDisk();
          db.appendAuditLog({ featureId: 57, action, actor, target: code });
          return res.json({ ok: true, promoCodes: st.promoCodes });
        }
        case "system.global_daily_reset": {
          const today = getDateKey();
          for (const rec of Object.values(st.players)) {
            rec.profile.arenaBattlesToday = 0;
            rec.profile.freeRouletteAvailable = true;
            rec.profile.lastDailyResetDate = today;
            rec.profile.quests = createDefaultQuests();
            db.syncPlayerToSupabase(rec);
          }
          db.saveToDisk();
          db.appendAuditLog({ featureId: 59, action, actor });
          return res.json({ ok: true });
        }
        // === ANNOUNCEMENTS & MAIL (Features 61-70) ===
        case "announcement.upsert": {
          const id = String(p.id || db.makeId("ann"));
          const idx = st.announcements.findIndex((a) => a.id === id);
          const next = {
            id,
            title: String(p.title || "Announcement").trim(),
            tag: String(p.tag || "Event").trim(),
            date: String(p.date || (/* @__PURE__ */ new Date()).toLocaleDateString("en-US", { month: "short", year: "numeric" })),
            body: String(p.body || "").trim(),
            pinned: Boolean(p.pinned),
            isActive: p.isActive !== false,
            createdAt: idx >= 0 ? st.announcements[idx].createdAt : (/* @__PURE__ */ new Date()).toISOString()
          };
          if (idx >= 0) st.announcements[idx] = next;
          else st.announcements.unshift(next);
          db.saveToDisk();
          db.appendAuditLog({ featureId: featureId ?? 61, action, actor, target: id });
          return res.json({ ok: true, announcements: st.announcements });
        }
        case "announcement.delete": {
          const id = String(p.id || "");
          st.announcements = st.announcements.filter((a) => a.id !== id);
          db.saveToDisk();
          db.appendAuditLog({ featureId: 62, action, actor, target: id });
          return res.json({ ok: true, announcements: st.announcements });
        }
        case "mail.send": {
          const target = String(p.targetWallet || "ALL");
          const title = String(p.title || "Castle Notice").trim();
          const sender = String(p.sender || "Game Master").trim();
          const bodyText = String(p.body || "").trim();
          const rewardType = p.rewardType === "gems" || p.rewardType === "orichalcum" || p.rewardType === "tickets" ? p.rewardType : void 0;
          const rewardAmount = rewardType ? Math.max(1, Math.floor(Number(p.rewardAmount) || 0)) : void 0;
          await db.hydrateAllPlayersFromSupabase();
          let sent = 0;
          const syncPromises = [];
          for (const rec of Object.values(st.players)) {
            if (target === "ALL" || rec.walletAddress.toLowerCase() === target.toLowerCase()) {
              rec.profile.mail.unshift({
                id: db.makeId("mail"),
                title,
                sender,
                body: bodyText,
                date: getDateKey(),
                rewardType,
                rewardAmount,
                claimed: false
              });
              sent += 1;
              syncPromises.push(db.syncPlayerToSupabase(rec));
            }
          }
          await Promise.all(syncPromises);
          if (target !== "ALL" && sent === 0) {
            return res.status(404).json({ error: `Target player (${target}) not found.` });
          }
          db.saveToDisk();
          db.appendAuditLog({
            featureId: target === "ALL" ? 64 : 63,
            action,
            actor,
            target,
            details: { title, sent, rewardType, rewardAmount }
          });
          return res.json({ ok: true, sent, players: Object.values(st.players) });
        }
        case "mail.save_template": {
          const tpl = {
            id: db.makeId("tpl"),
            name: String(p.name || "Custom Template").trim(),
            title: String(p.title || "Notice").trim(),
            sender: String(p.sender || "Castle Council").trim(),
            body: String(p.body || "").trim(),
            rewardType: p.rewardType === "gems" || p.rewardType === "orichalcum" || p.rewardType === "tickets" ? p.rewardType : null,
            rewardAmount: Math.max(0, Math.floor(Number(p.rewardAmount) || 0)),
            createdAt: (/* @__PURE__ */ new Date()).toISOString()
          };
          st.mailTemplates.unshift(tpl);
          db.saveToDisk();
          db.appendAuditLog({ featureId: 69, action, actor, target: tpl.id });
          return res.json({ ok: true, mailTemplates: st.mailTemplates });
        }
        case "mail.purge_claimed": {
          let purged = 0;
          for (const rec of Object.values(st.players)) {
            const before = rec.profile.mail.length;
            rec.profile.mail = rec.profile.mail.filter((m) => !m.claimed);
            const diff = before - rec.profile.mail.length;
            if (diff > 0) {
              purged += diff;
              db.syncPlayerToSupabase(rec);
            }
          }
          db.saveToDisk();
          db.appendAuditLog({ featureId: 70, action, actor, details: { purged } });
          return res.json({ ok: true, purged, players: Object.values(st.players) });
        }
        case "mail.clear_all": {
          let cleared = 0;
          for (const rec of Object.values(st.players)) {
            if (rec.profile.mail.length > 0) {
              cleared += rec.profile.mail.length;
              rec.profile.mail = [];
              db.syncPlayerToSupabase(rec);
            }
          }
          db.saveToDisk();
          db.appendAuditLog({ featureId: 70, action, actor, details: { cleared } });
          return res.json({ ok: true, cleared, players: Object.values(st.players) });
        }
        // === SECURITY & AUTH (Features 72-79) ===
        case "security.revoke_session": {
          const jti = String(p.jti || "");
          const ok = walletAuth.revokeSessionById(jti);
          db.appendAuditLog({ featureId: 72, action, actor, target: jti });
          return res.json({ ok, activeSessions: walletAuth.listActiveSessions() });
        }
        case "security.revoke_all_sessions": {
          const count = walletAuth.revokeAllSessions();
          db.appendAuditLog({ featureId: 73, action, actor, details: { count } });
          return res.json({ ok: true, count, activeSessions: [] });
        }
        case "security.resolve_alert": {
          const id = String(p.id || "");
          const alert = st.securityAlerts.find((a) => a.id === id);
          if (!alert) return res.status(404).json({ error: "Alert not found" });
          alert.resolved = true;
          alert.resolutionNote = String(p.note || "Resolved by admin");
          alert.resolvedBy = actor;
          alert.resolvedAt = (/* @__PURE__ */ new Date()).toISOString();
          db.saveToDisk();
          db.appendAuditLog({ featureId: 75, action, actor, target: id });
          return res.json({ ok: true, securityAlerts: st.securityAlerts });
        }
        case "security.blacklist_add": {
          const addr = String(p.walletAddress || "").trim();
          if (!addr) return res.status(400).json({ error: "Wallet address required" });
          if (!st.walletBlacklist.some((b) => b.walletAddress.toLowerCase() === addr.toLowerCase())) {
            st.walletBlacklist.unshift({
              walletAddress: addr,
              reason: String(p.reason || "Blacklisted by administrator"),
              addedBy: actor,
              createdAt: (/* @__PURE__ */ new Date()).toISOString()
            });
          }
          db.saveToDisk();
          db.appendAuditLog({ featureId: 76, action, actor, target: addr });
          return res.json({ ok: true, walletBlacklist: st.walletBlacklist });
        }
        case "security.blacklist_remove": {
          const addr = String(p.walletAddress || "").toLowerCase();
          st.walletBlacklist = st.walletBlacklist.filter(
            (b) => b.walletAddress.toLowerCase() !== addr
          );
          db.saveToDisk();
          db.appendAuditLog({ featureId: 76, action, actor, target: addr });
          return res.json({ ok: true, walletBlacklist: st.walletBlacklist });
        }
        case "security.admin_upsert": {
          const addr = String(p.walletAddress || "").trim();
          if (!addr) return res.status(400).json({ error: "Wallet address required" });
          const idx = st.adminUsers.findIndex(
            (u) => u.walletAddress.toLowerCase() === addr.toLowerCase()
          );
          const next = {
            walletAddress: addr,
            label: String(p.label || "Admin Operator"),
            role: p.role || "admin",
            isActive: p.isActive !== false,
            createdAt: idx >= 0 ? st.adminUsers[idx].createdAt : (/* @__PURE__ */ new Date()).toISOString()
          };
          if (idx >= 0) st.adminUsers[idx] = next;
          else st.adminUsers.unshift(next);
          db.saveToDisk();
          db.appendAuditLog({ featureId: 77, action, actor, target: addr });
          return res.json({ ok: true, adminUsers: st.adminUsers });
        }
        case "security.admin_remove": {
          const addr = String(p.walletAddress || "").toLowerCase();
          st.adminUsers = st.adminUsers.filter((u) => u.walletAddress.toLowerCase() !== addr);
          db.saveToDisk();
          db.appendAuditLog({ featureId: 77, action, actor, target: addr });
          return res.json({ ok: true, adminUsers: st.adminUsers });
        }
        case "security.rotate_secret": {
          const fingerprint = walletAuth.rotateSigningSecret();
          db.appendAuditLog({
            featureId: 78,
            action,
            actor,
            details: { fingerprint }
          });
          return res.json({ ok: true, fingerprint, activeSessions: [] });
        }
        // === DATABASE & SUPABASE (Features 81-90) ===
        case "database.test_supabase": {
          const status = await db.testSupabaseConnection({
            url: typeof p.url === "string" ? p.url : void 0,
            key: typeof p.key === "string" ? p.key : void 0
          });
          const tableHealth = await db.getTableHealth();
          db.appendAuditLog({
            featureId: 81,
            action,
            actor,
            details: { connected: status.connected, mode: status.mode }
          });
          return res.json({ ok: true, supabaseStatus: status, tableHealth });
        }
        case "database.seed_demo": {
          db.seedSampleData(actor);
          return res.json({ ok: true });
        }
        case "database.sync_supabase": {
          const result = await db.syncLocalToSupabase();
          db.appendAuditLog({
            featureId: 86,
            action,
            actor,
            details: result
          });
          return res.json(result);
        }
        case "database.export_backup": {
          db.appendAuditLog({ featureId: 87, action, actor });
          return res.json({ ok: true, backup: db.getState() });
        }
        case "database.import_backup": {
          if (!p.backup || typeof p.backup !== "object") {
            return res.status(400).json({ error: "Invalid backup JSON." });
          }
          const incoming = p.backup;
          db.setState({
            ...st,
            ...incoming
          });
          db.appendAuditLog({ featureId: 88, action, actor });
          return res.json({ ok: true });
        }
        case "database.integrity_check": {
          const report = db.runIntegrityCheck();
          db.appendAuditLog({
            featureId: 89,
            action,
            actor,
            details: { ok: report.ok, issueCount: report.issues.length }
          });
          return res.json({ ok: true, report });
        }
        case "database.preview_table": {
          const table = String(p.table || "players");
          const limit = Number(p.limit) || 25;
          const rows = db.safeTablePreview(table, limit);
          return res.json({ ok: true, table, rows });
        }
        // === CONFIG, LIVEOPS, AUDIT & ADMIN SETTINGS (Features 36-38, 44-48, 66-68, 79, 93-98) ===
        case "config.update": {
          const section = p.section;
          const value = p.value;
          if (!section || !st.config[section] || !value) {
            return res.status(400).json({ error: "Invalid config section." });
          }
          st.config[section] = {
            ...st.config[section],
            ...value
          };
          if (section === "economy" && value.rarityGemPrices) {
            const prices = st.config.economy.rarityGemPrices;
            st.slimes = st.slimes.map((s) => ({
              ...s,
              gemPrice: prices[s.rarity] ?? s.gemPrice
            }));
          }
          if (section === "security") {
            walletAuth.setAuthConfig({
              nonceTtlMinutes: st.config.security.nonceTtlMinutes,
              sessionTtlHours: st.config.security.sessionTtlHours
            });
          }
          db.saveToDisk();
          db.appendAuditLog({
            featureId: featureId ?? 95,
            action,
            actor,
            target: section,
            details: value
          });
          return res.json({ ok: true, config: st.config });
        }
        case "config.reset_defaults": {
          st.config = createDefaultConfig();
          db.saveToDisk();
          db.appendAuditLog({ featureId: 98, action, actor });
          return res.json({ ok: true, config: st.config });
        }
        case "audit.clear_old": {
          const days = Math.max(0, Number(p.days) || 30);
          const cutoff = Date.now() - days * 24 * 60 * 60 * 1e3;
          const before = st.auditLogs.length;
          st.auditLogs = st.auditLogs.filter((l) => new Date(l.createdAt).getTime() >= cutoff);
          db.saveToDisk();
          const removed = before - st.auditLogs.length;
          db.appendAuditLog({ featureId: 93, action, actor, details: { removed, days } });
          return res.json({ ok: true, removed, auditLogs: st.auditLogs });
        }
        case "admin.update_password": {
          const nextPwd = String(p.newPassword || "").trim();
          if (nextPwd.length < 6) {
            return res.status(400).json({ error: "Password minimal 6 karakter." });
          }
          adminPassword = nextPwd;
          db.appendAuditLog({ featureId: 94, action, actor });
          return res.json({ ok: true });
        }
        default:
          return res.status(400).json({ error: `Unknown admin action: ${action}` });
      }
    } catch (err) {
      return res.status(500).json({
        error: err instanceof Error ? err.message : "Admin action failed."
      });
    }
  });
}

// src/server/playerRoutes.ts
import { JsonRpcProvider, parseEther } from "ethers";
function registerPlayerRoutes(app2, db, walletAuth) {
  const gameplayWriteLimiter = createRateLimiter({
    windowMs: 60 * 1e3,
    max: 30,
    name: "player-write"
  });
  const clientLogLimiter = createRateLimiter({
    windowMs: 60 * 1e3,
    max: 20,
    name: "client-log"
  });
  const requireActivePlayer = async (req, res, forceRefresh = false) => {
    const session = walletAuth.verifyBearerHeader(req.headers.authorization);
    if (!session) {
      res.status(401).json({ error: "Not authenticated" });
      return null;
    }
    if (db.isWalletBlacklisted(session.address)) {
      res.status(403).json({ error: "Wallet address is blacklisted." });
      return null;
    }
    const rec = await db.ensurePlayerLoaded(session.address, forceRefresh);
    if (rec.isBanned) {
      res.status(403).json({ error: rec.banReason || "Account suspended." });
      return null;
    }
    return { session, player: rec };
  };
  app2.get("/api/config/public", (_req, res) => {
    const st = db.getState();
    res.json({
      treasuryWallet: process.env.TREASURY_WALLET_ADDRESS?.trim() || TREASURY_WALLET_ADDRESS,
      liveops: st.config.liveops,
      featureFlags: st.config.featureFlags,
      economy: st.config.economy,
      battle: st.config.battle,
      announcements: st.announcements.filter((a) => a.isActive),
      slimes: st.slimes.filter((s) => s.isActive),
      rouletteSlices: st.rouletteSlices
    });
  });
  app2.post("/api/payments/submit", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const st = db.getState();
    const treasuryAddress = process.env.TREASURY_WALLET_ADDRESS?.trim() || TREASURY_WALLET_ADDRESS;
    const body = req.body ?? {};
    const itemType = body.itemType === "slimepass" ? "slimepass" : "gems";
    if (body.asset && body.asset !== "ETH_BASE") {
      res.status(400).json({ error: "Top-ups and SlimePass only accept ETH on Base Mainnet." });
      return;
    }
    const asset = "ETH_BASE";
    const packageId = sanitizePlainText(body.packageId, 24);
    const txHash = typeof body.txHash === "string" ? body.txHash.trim() : "";
    if (!/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
      res.status(400).json({ error: "Invalid transaction hash (expected 0x + 64 hex characters)." });
      return;
    }
    const passPricing = getSlimePassPricing(session.mode === "farcaster");
    let expectedUsd = passPricing.priceUsd;
    let expectedEth = passPricing.priceEth;
    const selectedPkg = itemType === "gems" ? GEM_TOPUP_PACKAGES.find((p) => p.id === packageId) : void 0;
    if (itemType === "gems") {
      if (!selectedPkg) {
        res.status(400).json({ error: "Invalid Gem Top-Up package." });
        return;
      }
      expectedUsd = selectedPkg.priceUsd;
      expectedEth = selectedPkg.priceEth;
    }
    const alreadyInMemory = st.economyTransactions.some(
      (tx) => tx.referenceId && tx.referenceId.toLowerCase() === txHash.toLowerCase()
    );
    const alreadyInSupabase = alreadyInMemory ? true : await db.isTxHashUsedInSupabase(txHash);
    if (alreadyInMemory || alreadyInSupabase) {
      res.status(409).json({ error: "This transaction hash has already been claimed." });
      return;
    }
    const customRpc = process.env.PAYMENT_RPC_URL?.trim();
    const rpcCandidates = Array.from(
      new Set(
        [
          customRpc,
          "https://base-rpc.publicnode.com",
          "https://mainnet.base.org",
          "https://base.llamarpc.com"
        ].filter((u) => Boolean(u))
      )
    );
    const minExpectedEthWei = parseEther(expectedEth) * 90n / 100n;
    let verifiedStatus = "pending_rpc";
    let rejectionError = null;
    const retryDelays = [0, 700, 1400];
    outer: for (let attempt = 0; attempt < retryDelays.length; attempt++) {
      if (retryDelays[attempt] > 0) {
        await new Promise((r) => setTimeout(r, retryDelays[attempt]));
      }
      for (const rpcUrl of rpcCandidates) {
        try {
          const provider = new JsonRpcProvider(rpcUrl, BASE_CHAIN_ID, { staticNetwork: true });
          const tx = await Promise.race([
            provider.getTransaction(txHash),
            new Promise((resolve) => setTimeout(() => resolve(null), 2800))
          ]);
          if (!tx) continue;
          if (!tx.to || tx.to.toLowerCase() !== treasuryAddress.toLowerCase()) {
            rejectionError = "ETH recipient does not match Treasury Wallet.";
            break outer;
          }
          if (tx.value < minExpectedEthWei) {
            rejectionError = `ETH value is below the required ${expectedEth} ETH on Base.`;
            break outer;
          }
          const receipt = await Promise.race([
            provider.getTransactionReceipt(txHash),
            new Promise((resolve) => setTimeout(() => resolve(null), 1800))
          ]);
          if (receipt && receipt.status === 0) {
            rejectionError = "Transaction failed or reverted on Base.";
            break outer;
          }
          verifiedStatus = "verified";
          break outer;
        } catch {
        }
      }
    }
    if (rejectionError) {
      res.status(400).json({ error: rejectionError });
      return;
    }
    if (itemType === "slimepass") {
      if (player.profile.hasEarnerPass) {
        res.status(400).json({ error: "SlimePass is already active on this account." });
        return;
      }
      const r = buyEarnerPass(player.profile);
      if (!r.purchased) {
        res.status(400).json({ error: r.error || "SlimePass activation failed." });
        return;
      }
      player.profile = r.profile;
      player.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: "usd",
        delta: 1,
        balanceAfter: player.profile.usdBalance,
        txType: "slimepass_purchase",
        referenceId: txHash,
        note: `SlimePass unlocked via ${asset} to ${treasuryAddress} (Base #${BASE_CHAIN_ID}, rpc:${verifiedStatus})`,
        actor: session.address
      });
      db.saveToDisk();
      await db.syncPlayerToSupabase(player);
      res.json({
        ok: true,
        profile: player.profile,
        message: "SlimePass unlocked! +100 Crystal, +100 Gems, Crystal \u2192 USDC (Base) withdrawals & \xD72 Battle Speed are now active."
      });
      return;
    }
    const pkg = selectedPkg;
    const totalGems = pkg.gems + pkg.bonusGems;
    player.profile = {
      ...player.profile,
      gems: player.profile.gems + totalGems
    };
    player.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    db.recordEconomyTx({
      walletAddress: session.address,
      currency: "gems",
      delta: totalGems,
      balanceAfter: player.profile.gems,
      txType: "gem_topup",
      referenceId: txHash,
      note: `Top-up ${pkg.name} (+${totalGems} Gems / $${pkg.priceUsd} via ${asset}) to ${treasuryAddress} (Base #${BASE_CHAIN_ID}, rpc:${verifiedStatus})`,
      actor: session.address
    });
    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({
      ok: true,
      profile: player.profile,
      gemsAdded: totalGems,
      message: `Top-up confirmed on Base! +${totalGems.toLocaleString()} Gems credited to your account.`
    });
  });
  app2.get("/api/profile", async (req, res) => {
    const auth = await requireActivePlayer(req, res, true);
    if (!auth) return;
    const now = Date.now();
    const daily = applyDailyResetIfNeeded(auth.player.profile, now);
    const regened = regenerateTickets(daily, now);
    if (regened !== auth.player.profile) {
      auth.player.profile = regened;
      auth.player.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      db.saveToDisk();
      await db.syncPlayerToSupabase(auth.player);
    }
    res.json({ profile: auth.player.profile });
  });
  app2.put("/api/profile", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const body = req.body ?? {};
    const { record, blockedReason } = db.upsertPlayerProfileFromClient(
      auth.session.address,
      body.profile
    );
    if (blockedReason) {
      res.status(403).json({ error: blockedReason });
      return;
    }
    await db.syncPlayerToSupabase(record);
    res.json({ profile: record.profile });
  });
  app2.post("/api/profile/username", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const body = req.body ?? {};
    const rawUsername = typeof body.username === "string" ? body.username : "";
    const result = await db.setPlayerUsernameOnce(auth.session.address, rawUsername);
    if (!result.ok || !result.profile) {
      res.status(result.status ?? 400).json({ error: result.error ?? "Failed to set username." });
      return;
    }
    res.json({ ok: true, profile: result.profile });
  });
  app2.post("/api/battle/start", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const now = Date.now();
    const daily = applyDailyResetIfNeeded(auth.player.profile, now);
    const current = regenerateTickets(daily, now);
    if (current.tickets < 1) {
      res.status(400).json({ error: "Not enough Infinity Tickets." });
      return;
    }
    const wasFull = current.tickets >= current.maxTickets;
    auth.player.profile = {
      ...current,
      tickets: current.tickets - 1,
      lastTicketUpdateMs: wasFull ? now : current.lastTicketUpdateMs
    };
    auth.player.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    db.recordEconomyTx({
      walletAddress: auth.session.address,
      currency: "tickets",
      delta: -1,
      balanceAfter: auth.player.profile.tickets,
      txType: "battle_entry",
      note: "Started Infinity Defense battle",
      actor: auth.session.address
    });
    db.saveToDisk();
    await db.syncPlayerToSupabase(auth.player);
    res.json({ ok: true, profile: auth.player.profile });
  });
  app2.post("/api/battle/report", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const body = req.body ?? {};
    const roundReached = Math.max(1, Math.min(500, Math.floor(Number(body.roundReached) || 1)));
    const kills = Math.max(0, Math.min(5e4, Math.floor(Number(body.kills) || 0)));
    const summonsUsed = Math.max(0, Math.min(5e3, Math.floor(Number(body.summonsUsed) || 0)));
    const mergesDone = Math.max(0, Math.min(5e3, Math.floor(Number(body.mergesDone) || 0)));
    const bossesDefeated = Math.max(0, Math.min(100, Math.floor(Number(body.bossesDefeated) || 0)));
    const orichalcumEarned = Math.max(0, Math.min(1e4, Math.floor(Number(body.orichalcumEarned) || 0)));
    const bonusOrichalcum = Math.max(0, Math.min(5e3, Math.floor(Number(body.bonusOrichalcum) || 0)));
    const durationSec = Math.max(1, Math.floor(Number(body.durationSec) || 1));
    const minExpectedSec = Math.max(5, (roundReached - 1) * 4);
    const flagged = roundReached >= 10 && durationSec < minExpectedSec;
    const antiCheatScore = flagged ? Math.max(5, Math.round(durationSec / minExpectedSec * 60)) : 100;
    const st = db.getState();
    const runId = db.makeId("run");
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    db.recordBattleRun({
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
      flagReason: flagged ? `Round ${roundReached} completed in ${durationSec}s (<${minExpectedSec}s threshold)` : null,
      createdAt: nowIso
    });
    if (flagged) {
      st.securityAlerts.unshift({
        id: db.makeId("sec"),
        walletAddress: session.address,
        severity: "high",
        category: "anti_cheat_speed",
        message: `Suspicious battle run ${runId}: Round ${roundReached} in ${durationSec}s`,
        resolved: false,
        resolutionNote: null,
        resolvedBy: null,
        resolvedAt: null,
        createdAt: nowIso
      });
    } else {
      let quests = incrementQuestProgress(player.profile.quests, "kills", kills);
      quests = incrementQuestProgress(quests, "summons", summonsUsed);
      quests = incrementQuestProgress(quests, "merges", mergesDone);
      quests = quests.map(
        (q) => q.type === "rounds" ? { ...q, progress: Math.min(q.target, Math.max(q.progress, roundReached)) } : q
      );
      const totalOri = orichalcumEarned + bonusOrichalcum;
      const withOri = creditOrichalcum(player.profile, totalOri);
      player.profile = {
        ...withOri,
        bestRound: Math.max(player.profile.bestRound, roundReached),
        totalKills: player.profile.totalKills + kills,
        totalBattles: player.profile.totalBattles + 1,
        totalMerges: player.profile.totalMerges + mergesDone,
        quests
      };
      player.updatedAt = nowIso;
      if (totalOri > 0) {
        db.recordEconomyTx({
          walletAddress: session.address,
          currency: "orichalcum",
          delta: totalOri,
          balanceAfter: player.profile.orichalcumReady,
          txType: "battle_reward",
          referenceId: runId,
          note: `Round ${roundReached}, ${kills} kills`,
          actor: session.address
        });
      }
      await db.syncPlayerToSupabase(player);
    }
    db.saveToDisk();
    res.json({ ok: true, runId, flagged, antiCheatScore, profile: player.profile });
  });
  app2.post("/api/gacha/spin", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const st = db.getState();
    if (!st.config.featureFlags.rouletteEnabled) {
      res.status(403).json({ error: "Slime Gacha is temporarily disabled." });
      return;
    }
    const body = req.body ?? {};
    const tierId = body.tierId === "elite" || body.tierId === "mythic" ? body.tierId : "standard";
    const useFreeDaily = Boolean(body.useFreeDaily);
    const now = Date.now();
    const daily = applyDailyResetIfNeeded(player.profile, now);
    const wonSlime = rollSlimeGacha(tierId);
    const outcome = applySlimeGachaSpin(daily, tierId, useFreeDaily, wonSlime);
    if (!outcome.ok) {
      res.status(400).json({ error: outcome.error || "Unable to spin Slime Gacha." });
      return;
    }
    player.profile = outcome.profile;
    player.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    const tier = GACHA_WHEEL_TIERS[tierId];
    const spentGems = useFreeDaily && tier.allowsFreeDaily ? 0 : tier.gemCost;
    if (spentGems > 0) {
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: "gems",
        delta: -spentGems,
        balanceAfter: player.profile.gems,
        txType: "gacha_spin",
        referenceId: wonSlime.id,
        note: `${tier.name} -> ${wonSlime.name}${outcome.isDuplicate ? " (Duplicate)" : ""}`,
        actor: session.address
      });
    }
    db.recordRouletteSpin({
      id: db.makeId("spin"),
      walletAddress: session.address,
      sliceId: wonSlime.id,
      label: `${wonSlime.name}${outcome.isDuplicate ? " (Dup +1)" : ""}`,
      rewardType: "gems",
      rewardAmount: spentGems,
      wasFree: spentGems === 0,
      createdAt: player.updatedAt
    });
    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({
      ok: true,
      profile: player.profile,
      wonSlime,
      isDuplicate: outcome.isDuplicate,
      newDuplicateCount: outcome.newDuplicateCount
    });
  });
  app2.post("/api/slime/upgrade", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const slimeId = sanitizePlainText(req.body?.slimeId, 64);
    const prevGems = player.profile.gems;
    const resUpgrade = upgradeSlimeForArena(player.profile, slimeId);
    if (!resUpgrade.ok) {
      res.status(400).json({ error: resUpgrade.error || "Unable to upgrade slime." });
      return;
    }
    player.profile = resUpgrade.profile;
    player.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    const gemsSpent = prevGems - player.profile.gems;
    if (gemsSpent > 0) {
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: "gems",
        delta: -gemsSpent,
        balanceAfter: player.profile.gems,
        txType: "slime_upgrade",
        referenceId: slimeId,
        note: `Upgraded ${SLIME_MAP[slimeId]?.name ?? slimeId} to Arena Lv.${resUpgrade.newLevel}`,
        actor: session.address
      });
    }
    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({ ok: true, profile: player.profile, newLevel: resUpgrade.newLevel });
  });
  app2.post("/api/shop/action", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const st = db.getState();
    if (!st.config.featureFlags.shopEnabled) {
      res.status(403).json({ error: "Shop is temporarily disabled." });
      return;
    }
    const action = sanitizePlainText(req.body?.action, 32);
    if (action === "atk_buff") {
      const r = buyOperatorAtkBuff(player.profile);
      if (!r.purchased) {
        res.status(400).json({ error: r.error || "Purchase failed." });
        return;
      }
      player.profile = r.profile;
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: "orichalcum",
        delta: -OPERATOR_BUFF_COST_ORI,
        balanceAfter: player.profile.orichalcumReady,
        txType: "operator_atk_buff",
        note: `ATK Buff Lv.${player.profile.operatorAtkLevel}/${OPERATOR_BUFF_MAX_LEVEL}`,
        actor: session.address
      });
      db.saveToDisk();
      await db.syncPlayerToSupabase(player);
      res.json({
        ok: true,
        profile: player.profile,
        message: `Permanent +5% All Slime ATK unlocked (${player.profile.operatorAtkLevel}/${OPERATOR_BUFF_MAX_LEVEL})!`
      });
      return;
    }
    if (action === "gold_buff") {
      const r = buyOperatorGoldBuff(player.profile);
      if (!r.purchased) {
        res.status(400).json({ error: r.error || "Purchase failed." });
        return;
      }
      player.profile = r.profile;
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: "orichalcum",
        delta: -OPERATOR_BUFF_COST_ORI,
        balanceAfter: player.profile.orichalcumReady,
        txType: "operator_gold_buff",
        note: `Gold Buff Lv.${player.profile.operatorGoldLevel}/${OPERATOR_BUFF_MAX_LEVEL}`,
        actor: session.address
      });
      db.saveToDisk();
      await db.syncPlayerToSupabase(player);
      res.json({
        ok: true,
        profile: player.profile,
        message: `Permanent +5% Battle Gold Gain unlocked (${player.profile.operatorGoldLevel}/${OPERATOR_BUFF_MAX_LEVEL})!`
      });
      return;
    }
    if (action === "ori_ticket") {
      const r = buyOperatorTicket(player.profile);
      if (!r.purchased) {
        res.status(400).json({ error: r.error || "Not enough Ready Orichalcum." });
        return;
      }
      player.profile = r.profile;
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: "orichalcum",
        delta: -OPERATOR_TICKET_COST_ORI,
        balanceAfter: player.profile.orichalcumReady,
        txType: "operator_ticket",
        note: "Purchased +1 Infinity Ticket with Ready Orichalcum",
        actor: session.address
      });
      db.saveToDisk();
      await db.syncPlayerToSupabase(player);
      res.json({
        ok: true,
        profile: player.profile,
        message: "Purchased +1 Infinity Ticket with Ready Orichalcum!"
      });
      return;
    }
    if (action === "gem_ticket_1" || action === "gem_ticket_3") {
      const gemCost = action === "gem_ticket_3" ? 100 : 40;
      const ticketCount = action === "gem_ticket_3" ? 3 : 1;
      if (player.profile.gems < gemCost) {
        res.status(400).json({ error: "Not enough Gems!" });
        return;
      }
      player.profile = {
        ...player.profile,
        gems: player.profile.gems - gemCost,
        tickets: Math.min(player.profile.maxTickets + 5, player.profile.tickets + ticketCount)
      };
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: "gems",
        delta: -gemCost,
        balanceAfter: player.profile.gems,
        txType: "gem_ticket",
        note: `Purchased +${ticketCount} Infinity Ticket(s)`,
        actor: session.address
      });
      db.saveToDisk();
      await db.syncPlayerToSupabase(player);
      res.json({
        ok: true,
        profile: player.profile,
        message: `Added +${ticketCount} Infinity Ticket(s)!`
      });
      return;
    }
    if (action === "earner_pass") {
      res.status(400).json({ error: "SlimePass can only be purchased with Base ETH/USDC in the Exchange menu." });
      return;
    }
    res.status(400).json({ error: "Unknown shop action." });
  });
  app2.post("/api/exchange/withdraw", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const st = db.getState();
    if (!st.config.featureFlags.exchangeEnabled) {
      res.status(403).json({ error: "Exchange withdrawals are temporarily disabled." });
      return;
    }
    const oriAmount = Math.floor(Number(req.body?.oriAmount) || 0);
    const resWd = withdrawOrichalcumAsUsd(player.profile, oriAmount, Date.now());
    if (!resWd.requested || !resWd.request) {
      res.status(400).json({ error: resWd.error || "Withdrawal failed." });
      return;
    }
    player.profile = resWd.profile;
    player.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    const newWd = {
      id: resWd.request.id,
      walletAddress: session.address,
      nickname: player.profile.nickname,
      createdAtDate: resWd.request.createdAtDate,
      oriAmount,
      grossUsd: resWd.grossUsd,
      feeUsd: resWd.feeUsd,
      netUsd: resWd.netUsd,
      status: "Queued",
      txHash: null,
      reviewedBy: null,
      reviewNote: null,
      reviewedAt: null,
      createdAt: player.updatedAt
    };
    st.withdrawals.unshift(newWd);
    db.recordEconomyTx({
      walletAddress: session.address,
      currency: "usd",
      delta: resWd.netUsd,
      balanceAfter: player.profile.usdBalance,
      txType: "withdrawal_request",
      referenceId: newWd.id,
      note: `Requested $${resWd.netUsd.toFixed(2)} net ($${resWd.grossUsd.toFixed(2)} gross)`,
      actor: session.address
    });
    db.saveToDisk();
    await Promise.all([
      db.syncPlayerToSupabase(player),
      db.syncWithdrawalToSupabase(newWd)
    ]);
    res.json({
      ok: true,
      profile: player.profile,
      grossUsd: resWd.grossUsd,
      feeUsd: resWd.feeUsd,
      netUsd: resWd.netUsd
    });
  });
  app2.post("/api/quest/claim", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const questId = sanitizePlainText(req.body?.questId, 64);
    const q = player.profile.quests.find((item) => item.id === questId);
    if (!q) {
      res.status(404).json({ error: "Quest not found." });
      return;
    }
    if (q.claimed || q.progress < q.target) {
      res.status(400).json({ error: "Quest is not ready to claim." });
      return;
    }
    const rewarded = applyRewardToProfile(player.profile, q.rewardType, q.rewardAmount, Date.now());
    player.profile = {
      ...rewarded,
      quests: player.profile.quests.map(
        (item) => item.id === questId ? { ...item, claimed: true } : item
      )
    };
    player.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    db.recordEconomyTx({
      walletAddress: session.address,
      currency: q.rewardType,
      delta: q.rewardAmount,
      balanceAfter: q.rewardType === "gems" ? player.profile.gems : q.rewardType === "orichalcum" ? player.profile.orichalcumReady : player.profile.tickets,
      txType: "quest_claim",
      referenceId: q.id,
      note: `Claimed quest ${q.title}`,
      actor: session.address
    });
    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({ ok: true, profile: player.profile });
  });
  app2.post("/api/mail/claim", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const mailId = sanitizePlainText(req.body?.mailId, 64);
    const item = player.profile.mail.find((m) => m.id === mailId);
    if (!item || item.claimed || !item.rewardType || !item.rewardAmount) {
      res.status(400).json({ error: "Mail reward already claimed or unavailable." });
      return;
    }
    const rewarded = applyRewardToProfile(
      player.profile,
      item.rewardType,
      item.rewardAmount,
      Date.now()
    );
    player.profile = {
      ...rewarded,
      mail: player.profile.mail.map((m) => m.id === mailId ? { ...m, claimed: true } : m)
    };
    player.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    db.recordEconomyTx({
      walletAddress: session.address,
      currency: item.rewardType,
      delta: item.rewardAmount,
      balanceAfter: item.rewardType === "gems" ? player.profile.gems : item.rewardType === "orichalcum" ? player.profile.orichalcumReady : player.profile.tickets,
      txType: "mail_claim",
      referenceId: item.id,
      note: `Claimed mail ${item.title}`,
      actor: session.address
    });
    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({ ok: true, profile: player.profile });
  });
  app2.post("/api/guild/claim", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    if (!player.profile.guildId) {
      res.status(400).json({ error: "Join a Guild Order first to claim daily supplies." });
      return;
    }
    const today = getDateKey(Date.now());
    if (player.profile.lastGuildClaimDate === today) {
      res.status(400).json({ error: "Daily Guild Supply Crate already claimed today." });
      return;
    }
    const withGems = applyRewardToProfile(player.profile, "gems", 25, Date.now());
    const withOri = applyRewardToProfile(withGems, "orichalcum", 15, Date.now());
    player.profile = {
      ...withOri,
      lastGuildClaimDate: today
    };
    player.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    db.recordEconomyTx({
      walletAddress: session.address,
      currency: "gems",
      delta: 25,
      balanceAfter: player.profile.gems,
      txType: "guild_supply",
      note: `Daily Guild Crate (${player.profile.guildId})`,
      actor: session.address
    });
    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({ ok: true, profile: player.profile });
  });
  app2.post("/api/arena/fight", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const st = db.getState();
    if (!st.config.featureFlags.arenaEnabled) {
      res.status(403).json({ error: "Arena is temporarily disabled." });
      return;
    }
    const body = req.body ?? {};
    const opponent = body.opponent;
    if (!opponent || typeof opponent.id !== "string" || typeof opponent.powerScore !== "number") {
      res.status(400).json({ error: "Invalid arena opponent." });
      return;
    }
    const safeOpp = {
      id: sanitizePlainText(opponent.id, 32, "opp_1"),
      name: sanitizePlainText(opponent.name, 40, "Arena Bot"),
      rankTitle: sanitizePlainText(opponent.rankTitle, 24, "Bronze"),
      leaguePoints: Math.max(0, Math.floor(Number(opponent.leaguePoints) || 1e3)),
      powerScore: Math.max(50, Math.floor(Number(opponent.powerScore) || 100)),
      slimeIds: Array.isArray(opponent.slimeIds) ? opponent.slimeIds.slice(0, 3) : ["ember_pup"],
      avatarSlimeId: sanitizePlainText(opponent.avatarSlimeId, 40, "ember_pup")
    };
    const daily = applyDailyResetIfNeeded(player.profile, Date.now());
    const result = resolveArenaMatch(daily, safeOpp);
    if (result.limitReached) {
      res.status(400).json({ error: "Daily Arena limit reached.", limitReached: true });
      return;
    }
    const updatedQuests = incrementQuestProgress(result.profile.quests, "arena", 1);
    player.profile = { ...result.profile, quests: updatedQuests };
    player.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    const id = db.makeId("arena");
    st.arenaMatches.unshift({
      id,
      walletAddress: session.address,
      nickname: player.profile.nickname,
      opponentId: safeOpp.id,
      opponentName: safeOpp.name,
      won: result.won,
      playerScore: result.playerScore,
      opponentScore: result.opponentScore,
      pointsDelta: result.pointsDelta,
      orichalcumReward: result.orichalcumReward,
      createdAt: player.updatedAt
    });
    if (st.arenaMatches.length > 500) st.arenaMatches = st.arenaMatches.slice(0, 500);
    if (result.orichalcumReward > 0) {
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: "orichalcum",
        delta: result.orichalcumReward,
        balanceAfter: player.profile.orichalcumReady,
        txType: "arena_reward",
        referenceId: id,
        note: `Arena Win vs ${safeOpp.name}`,
        actor: session.address
      });
    }
    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({
      ok: true,
      profile: player.profile,
      won: result.won,
      pointsDelta: result.pointsDelta,
      orichalcumReward: result.orichalcumReward
    });
  });
  app2.post("/api/arena/report", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const body = req.body ?? {};
    const st = db.getState();
    const id = db.makeId("arena");
    st.arenaMatches.unshift({
      id,
      walletAddress: session.address,
      nickname: player.profile.nickname,
      opponentId: sanitizePlainText(body.opponentId, 32, "opp_1"),
      opponentName: sanitizePlainText(body.opponentName, 40, "Arena Bot"),
      won: Boolean(body.won),
      playerScore: Math.max(0, Math.round(Number(body.playerScore) || 0)),
      opponentScore: Math.max(0, Math.round(Number(body.opponentScore) || 0)),
      pointsDelta: Math.round(Number(body.pointsDelta) || 0),
      orichalcumReward: Math.max(0, Math.round(Number(body.orichalcumReward) || 0)),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    if (st.arenaMatches.length > 500) st.arenaMatches = st.arenaMatches.slice(0, 500);
    db.saveToDisk();
    res.json({ ok: true, id });
  });
  app2.post("/api/roulette/report", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session } = auth;
    const body = req.body ?? {};
    const st = db.getState();
    const id = db.makeId("spin");
    const rewardType = body.rewardType === "gems" || body.rewardType === "tickets" ? body.rewardType : "orichalcum";
    st.rouletteSpins.unshift({
      id,
      walletAddress: session.address,
      sliceId: sanitizePlainText(body.sliceId, 32, "r1"),
      label: sanitizePlainText(body.label, 60, "Reward"),
      rewardType,
      rewardAmount: Math.max(0, Math.floor(Number(body.rewardAmount) || 0)),
      wasFree: body.wasFree !== false,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    if (st.rouletteSpins.length > 500) st.rouletteSpins = st.rouletteSpins.slice(0, 500);
    db.saveToDisk();
    res.json({ ok: true, id });
  });
  app2.post("/api/promo/redeem", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const st = db.getState();
    if (!st.config.featureFlags.promoEnabled) {
      res.status(403).json({ error: "Promo code redemption is temporarily disabled." });
      return;
    }
    const code = sanitizePlainText(req.body?.code, 32).toUpperCase();
    if (!code) {
      res.status(400).json({ error: "Enter a promo code." });
      return;
    }
    const promo = st.promoCodes.find((p) => p.code.toUpperCase() === code);
    if (!promo || !promo.isActive) {
      res.status(404).json({ error: "Promo code not found or inactive." });
      return;
    }
    if (promo.expiresAt && new Date(promo.expiresAt).getTime() < Date.now()) {
      res.status(400).json({ error: "Promo code has expired." });
      return;
    }
    if (promo.usesCount >= promo.maxUses) {
      res.status(400).json({ error: "Promo code redemption limit reached." });
      return;
    }
    const already = st.promoRedemptions.some(
      (r) => r.code.toUpperCase() === code && r.walletAddress.toLowerCase() === session.address.toLowerCase()
    );
    if (already) {
      res.status(409).json({ error: "You already redeemed this promo code." });
      return;
    }
    player.profile = applyRewardToProfile(player.profile, promo.rewardType, promo.rewardAmount);
    player.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    promo.usesCount += 1;
    st.promoRedemptions.unshift({
      id: db.makeId("prd"),
      code: promo.code,
      walletAddress: session.address,
      redeemedAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    db.recordEconomyTx({
      walletAddress: session.address,
      currency: promo.rewardType,
      delta: promo.rewardAmount,
      balanceAfter: promo.rewardType === "gems" ? player.profile.gems : promo.rewardType === "orichalcum" ? player.profile.orichalcumReady : player.profile.tickets,
      txType: "promo_redeem",
      referenceId: promo.code,
      note: `Redeemed promo ${promo.code}`,
      actor: session.address
    });
    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({
      ok: true,
      rewardType: promo.rewardType,
      rewardAmount: promo.rewardAmount,
      profile: player.profile
    });
  });
  app2.post("/api/client-log", clientLogLimiter, (req, res) => {
    const body = req.body ?? {};
    const st = db.getState();
    const level = body.level === "warn" || body.level === "error" ? body.level : "info";
    st.clientLogs.unshift({
      id: db.makeId("clog"),
      level,
      source: sanitizePlainText(body.source, 80, "client"),
      message: sanitizePlainText(body.message, 500, ""),
      walletAddress: typeof body.walletAddress === "string" ? sanitizePlainText(body.walletAddress, 64) : null,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    if (st.clientLogs.length > 300) st.clientLogs = st.clientLogs.slice(0, 300);
    db.saveToDisk();
    res.json({ ok: true });
  });
  app2.get("/api/leaderboard", async (req, res) => {
    await db.hydrateAllPlayersFromSupabase();
    const unlockAtMs = db.getState().config.liveops.leaderboardUnlockAtMs ?? 0;
    const nowMs = Date.now();
    if (unlockAtMs > nowMs) {
      res.json({
        ok: true,
        locked: true,
        unlockAtMs,
        remainingMs: unlockAtMs - nowMs,
        totalPlayers: 0,
        myRank: null,
        entries: []
      });
      return;
    }
    const authHeader = typeof req.headers.authorization === "string" ? req.headers.authorization : void 0;
    const session = walletAuth.verifyBearerHeader(authHeader);
    const callerAddr = session?.address?.toLowerCase() ?? null;
    const allPlayers = Object.values(db.getState().players).filter(
      (p) => !p.isBanned && !p.hideFromLeaderboard
    );
    const sorted = [...allPlayers].sort((a, b) => {
      const roundDiff = (b.profile.bestRound ?? 1) - (a.profile.bestRound ?? 1);
      if (roundDiff !== 0) return roundDiff;
      const killDiff = (b.profile.totalKills ?? 0) - (a.profile.totalKills ?? 0);
      if (killDiff !== 0) return killDiff;
      return (b.profile.totalBattles ?? 0) - (a.profile.totalBattles ?? 0);
    });
    const maskAddr = (addr) => addr.length >= 10 ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : addr;
    const entries = sorted.slice(0, 50).map((p, idx) => ({
      rank: idx + 1,
      nickname: p.profile.nickname?.trim() || maskAddr(p.walletAddress),
      walletShort: maskAddr(p.walletAddress),
      avatarSlimeId: p.profile.avatarSlimeId,
      bestRound: p.profile.bestRound ?? 1,
      totalKills: p.profile.totalKills ?? 0,
      totalBattles: p.profile.totalBattles ?? 0,
      isSelf: callerAddr !== null && p.walletAddress.toLowerCase() === callerAddr
    }));
    const myIndex = callerAddr !== null ? sorted.findIndex((p) => p.walletAddress.toLowerCase() === callerAddr) : -1;
    res.json({
      ok: true,
      locked: false,
      unlockAtMs,
      remainingMs: 0,
      totalPlayers: sorted.length,
      myRank: myIndex >= 0 ? myIndex + 1 : null,
      entries
    });
  });
  app2.get("/api/referral/status", async (req, res) => {
    const auth = await requireActivePlayer(req, res, true);
    if (!auth) return;
    const status = await db.getReferralStatus(auth.player.walletAddress);
    res.json({
      ok: true,
      ...status
    });
  });
  app2.post("/api/referral/activate", gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res, true);
    if (!auth) return;
    const body = req.body ?? {};
    const code = sanitizePlainText(body.code, 24);
    if (!code) {
      res.status(400).json({ error: "Please enter a referral code." });
      return;
    }
    const result = await db.activateReferralCode(auth.player.walletAddress, code);
    if (!result.ok) {
      res.status(result.status ?? 400).json({ error: result.error || "Could not activate referral code." });
      return;
    }
    const status = await db.getReferralStatus(auth.player.walletAddress);
    res.json({
      ok: true,
      profile: result.profile,
      referrerNickname: result.referrerNickname,
      referredByCode: result.referredByCode,
      referralStatus: status
    });
  });
}

// src/server/walletAuth.ts
import crypto3 from "node:crypto";
import { getAddress, isAddress, verifyMessage } from "ethers";
var NONCE_TTL_MS = 5 * 60 * 1e3;
var SESSION_TTL_MS = 24 * 60 * 60 * 1e3;
function normalizeWalletAddress(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!isAddress(trimmed)) return null;
  return getAddress(trimmed);
}
function buildWalletSignInMessage(params) {
  return [
    `${params.domain} wants you to sign in with your EVM wallet:`,
    params.address,
    "",
    "Sign this one-time cryptographic challenge to access your Slime Defense P2E account.",
    "",
    `Nonce: ${params.nonce}`,
    `Chain ID: ${params.chainId}`,
    `Issued At: ${params.issuedAtIso}`
  ].join("\n");
}
function resolveSigningSecret(explicitSecret) {
  if (explicitSecret && explicitSecret.length >= 32) {
    return explicitSecret;
  }
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret) {
    return crypto3.createHash("sha256").update(envSecret).digest();
  }
  return crypto3.randomBytes(32);
}
function base64UrlEncode(input) {
  return Buffer.from(input).toString("base64url");
}
function base64UrlDecode(input) {
  return Buffer.from(input, "base64url");
}
function createWalletAuthService(options) {
  let signingKey = resolveSigningSecret(options?.secret);
  let nonceTtlMs = NONCE_TTL_MS;
  let sessionTtlMs = SESSION_TTL_MS;
  const now = options?.now ?? (() => Date.now());
  const nonces = /* @__PURE__ */ new Map();
  const consumedNonces = /* @__PURE__ */ new Set();
  const activeSessions = /* @__PURE__ */ new Map();
  const revokedJtis = /* @__PURE__ */ new Set();
  let revokedBeforeMs = 0;
  const pruneExpired = (ts) => {
    for (const [key, rec] of nonces.entries()) {
      if (rec.expiresAt <= ts) nonces.delete(key);
    }
    for (const [jti, info] of activeSessions.entries()) {
      if (info.expiresAt <= ts) activeSessions.delete(jti);
    }
    if (consumedNonces.size > 5e3) consumedNonces.clear();
    if (revokedJtis.size > 5e3) revokedJtis.clear();
  };
  const computeNonceMac = (address, tsHex, randHex, chainHex) => crypto3.createHmac("sha256", signingKey).update(`${address.toLowerCase()}:${tsHex}:${randHex}:${chainHex}`).digest("hex").slice(0, 24);
  const signToken = (payload) => {
    const encodedPayload = base64UrlEncode(JSON.stringify(payload));
    const sig = crypto3.createHmac("sha256", signingKey).update(encodedPayload).digest("base64url");
    return `${encodedPayload}.${sig}`;
  };
  const verifySignedToken = (rawToken) => {
    const dotIdx = rawToken.indexOf(".");
    if (dotIdx <= 0 || dotIdx === rawToken.length - 1) return null;
    const encodedPayload = rawToken.slice(0, dotIdx);
    const providedSig = rawToken.slice(dotIdx + 1);
    const expectedSig = crypto3.createHmac("sha256", signingKey).update(encodedPayload).digest("base64url");
    const providedBuf = Buffer.from(providedSig, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (providedBuf.length !== expectedBuf.length) return null;
    if (!crypto3.timingSafeEqual(providedBuf, expectedBuf)) return null;
    try {
      const parsed = JSON.parse(base64UrlDecode(encodedPayload).toString("utf8"));
      if (!parsed || typeof parsed.jti !== "string" || typeof parsed.address !== "string" || typeof parsed.exp !== "number") {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  };
  const issueNonce = (params) => {
    const address = normalizeWalletAddress(params.address);
    if (!address) {
      return { ok: false, status: 400, error: "Invalid EVM wallet address." };
    }
    const chainId = typeof params.chainId === "number" && Number.isInteger(params.chainId) && params.chainId > 0 ? params.chainId : 1;
    const domain = typeof params.domain === "string" && params.domain.trim() ? params.domain.trim().slice(0, 120) : "Slime Defense";
    const ts = now();
    pruneExpired(ts);
    const tsHex = ts.toString(16).padStart(12, "0").slice(-12);
    const randHex = crypto3.randomBytes(6).toString("hex");
    const chainHex = chainId.toString(16).padStart(8, "0").slice(-8);
    const macHex = computeNonceMac(address, tsHex, randHex, chainHex);
    const nonce = `${tsHex}${randHex}${chainHex}${macHex}`;
    const expiresAt = ts + nonceTtlMs;
    const message = buildWalletSignInMessage({
      address,
      nonce,
      chainId,
      issuedAtIso: new Date(ts).toISOString(),
      domain
    });
    nonces.set(address.toLowerCase(), {
      address,
      chainId,
      nonce,
      message,
      expiresAt
    });
    return { ok: true, address, nonce, message, expiresAt };
  };
  const verifyAndIssueSession = (params) => {
    const address = normalizeWalletAddress(params.address);
    if (!address) {
      return { ok: false, status: 400, error: "Invalid wallet address." };
    }
    if (typeof params.signature !== "string" || params.signature.length < 64 || params.signature.length > 512) {
      return { ok: false, status: 400, error: "Invalid signature format." };
    }
    if (typeof params.nonce !== "string" || !/^[a-f0-9]{16,64}$/i.test(params.nonce)) {
      return { ok: false, status: 400, error: "Invalid challenge nonce." };
    }
    const ts = now();
    pruneExpired(ts);
    const key = address.toLowerCase();
    const record = nonces.get(key);
    let challengeMessage = record?.message ?? null;
    let challengeChainId = record?.chainId ?? 1;
    if (record) {
      if (record.nonce !== params.nonce || record.expiresAt <= ts) {
        nonces.delete(key);
        return { ok: false, status: 401, error: "Login challenge expired or invalid. Please sign again." };
      }
      nonces.delete(key);
      consumedNonces.add(params.nonce);
    } else {
      if (consumedNonces.has(params.nonce) || params.nonce.length !== 56) {
        return { ok: false, status: 401, error: "Login challenge expired or invalid. Please sign again." };
      }
      const tsHex = params.nonce.slice(0, 12);
      const randHex = params.nonce.slice(12, 24);
      const chainHex = params.nonce.slice(24, 32);
      const macHex = params.nonce.slice(32, 56);
      const issuedTs = Number.parseInt(tsHex, 16);
      const parsedChainId = Number.parseInt(chainHex, 16);
      const expectedMac = computeNonceMac(address, tsHex, randHex, chainHex);
      if (!Number.isFinite(issuedTs) || !Number.isFinite(parsedChainId) || parsedChainId <= 0 || issuedTs + nonceTtlMs <= ts || macHex.toLowerCase() !== expectedMac.toLowerCase()) {
        return { ok: false, status: 401, error: "Login challenge expired or invalid. Please sign again." };
      }
      consumedNonces.add(params.nonce);
      const domain = typeof params.domain === "string" && params.domain.trim() ? params.domain.trim().slice(0, 120) : "Slime Defense";
      challengeChainId = parsedChainId;
      challengeMessage = buildWalletSignInMessage({
        address,
        nonce: params.nonce,
        chainId: challengeChainId,
        issuedAtIso: new Date(issuedTs).toISOString(),
        domain
      });
    }
    if (!challengeMessage) {
      return { ok: false, status: 401, error: "Login challenge expired or invalid. Please sign again." };
    }
    let recoveredAddress;
    try {
      recoveredAddress = getAddress(verifyMessage(challengeMessage, params.signature));
    } catch {
      return { ok: false, status: 401, error: "Invalid wallet signature." };
    }
    if (recoveredAddress !== address) {
      return { ok: false, status: 401, error: "Signature does not match wallet address." };
    }
    const providerName = typeof params.providerName === "string" && params.providerName.trim() ? params.providerName.trim().slice(0, 48) : "Web3 Wallet";
    const resolvedMode = params.mode === "farcaster" ? "farcaster" : params.mode === "walletconnect" ? "walletconnect" : "injected";
    return {
      ok: true,
      ...createSessionRecord({
        address,
        chainId: challengeChainId,
        providerName,
        mode: resolvedMode
      })
    };
  };
  const createSessionRecord = (params) => {
    const ts = now();
    pruneExpired(ts);
    const mode = params.mode === "farcaster" ? "farcaster" : params.mode === "walletconnect" ? "walletconnect" : "injected";
    const jti = crypto3.randomBytes(16).toString("hex");
    const expiresAt = ts + sessionTtlMs;
    const payload = {
      jti,
      address: params.address,
      chainId: params.chainId,
      providerName: params.providerName,
      mode,
      iat: ts,
      exp: expiresAt
    };
    const sessionInfo = {
      jti,
      address: params.address,
      chainId: params.chainId,
      providerName: params.providerName,
      mode,
      issuedAt: ts,
      expiresAt
    };
    activeSessions.set(jti, sessionInfo);
    const token = signToken(payload);
    return {
      token,
      session: {
        address: params.address,
        chainId: params.chainId,
        providerName: params.providerName,
        mode,
        issuedAt: ts,
        expiresAt
      }
    };
  };
  const verifyBearerHeader = (authHeader) => {
    if (typeof authHeader !== "string") return null;
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) return null;
    const payload = verifySignedToken(match[1].trim());
    if (!payload) return null;
    const ts = now();
    if (payload.exp <= ts || payload.iat < revokedBeforeMs || revokedJtis.has(payload.jti)) {
      activeSessions.delete(payload.jti);
      return null;
    }
    return {
      address: payload.address,
      chainId: payload.chainId,
      providerName: payload.providerName,
      mode: payload.mode,
      issuedAt: payload.iat,
      expiresAt: payload.exp
    };
  };
  const revokeBearerHeader = (authHeader) => {
    if (typeof authHeader !== "string") return false;
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) return false;
    const payload = verifySignedToken(match[1].trim());
    if (!payload) return false;
    revokedJtis.add(payload.jti);
    activeSessions.delete(payload.jti);
    return true;
  };
  const listActiveSessions = () => {
    const ts = now();
    pruneExpired(ts);
    return Array.from(activeSessions.values());
  };
  const revokeSessionById = (jti) => {
    revokedJtis.add(jti);
    return activeSessions.delete(jti);
  };
  const revokeAllSessions = () => {
    const count = activeSessions.size;
    revokedBeforeMs = now() + 1;
    activeSessions.clear();
    return count;
  };
  const rotateSigningSecret = () => {
    signingKey = crypto3.randomBytes(32);
    activeSessions.clear();
    return crypto3.createHash("sha256").update(signingKey).digest("hex").slice(0, 12);
  };
  const setAuthConfig = (cfg) => {
    if (typeof cfg.nonceTtlMinutes === "number" && cfg.nonceTtlMinutes >= 1) {
      nonceTtlMs = cfg.nonceTtlMinutes * 60 * 1e3;
    }
    if (typeof cfg.sessionTtlHours === "number" && cfg.sessionTtlHours >= 1) {
      sessionTtlMs = cfg.sessionTtlHours * 60 * 60 * 1e3;
    }
  };
  const getSecretFingerprint = () => crypto3.createHash("sha256").update(signingKey).digest("hex").slice(0, 12);
  return {
    issueNonce,
    verifyAndIssueSession,
    verifyBearerHeader,
    revokeBearerHeader,
    listActiveSessions,
    revokeSessionById,
    revokeAllSessions,
    rotateSigningSecret,
    setAuthConfig,
    getSecretFingerprint
  };
}

// server.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path3.dirname(__filename);
var PORT = 3e3;
function createExpressApp() {
  const app2 = express();
  app2.disable("x-powered-by");
  app2.set("trust proxy", 1);
  app2.use(securityHeadersMiddleware);
  app2.use(express.json({ limit: "2mb" }));
  const generalApiLimiter = createRateLimiter({
    windowMs: 60 * 1e3,
    max: 120,
    name: "api-general"
  });
  const authEndpointLimiter = createRateLimiter({
    windowMs: 60 * 1e3,
    max: 15,
    name: "api-auth"
  });
  app2.use("/api/", generalApiLimiter);
  const walletAuth = createWalletAuthService();
  const db = createDatabaseService(walletAuth.getSecretFingerprint);
  const startedAt = Date.now();
  let totalRequests = 0;
  let errorCount = 0;
  let totalLatencyMs = 0;
  app2.use("/api/", (req, res, next) => {
    const t0 = Date.now();
    totalRequests += 1;
    res.on("finish", () => {
      totalLatencyMs += Date.now() - t0;
      if (res.statusCode >= 500) errorCount += 1;
    });
    next();
  });
  app2.post("/api/auth/nonce", authEndpointLimiter, (req, res) => {
    const body = req.body ?? {};
    if (typeof body.address === "string" && db.isWalletBlacklisted(body.address)) {
      res.status(403).json({ error: "Wallet address is blacklisted by administrator." });
      return;
    }
    const hostHeader = typeof req.headers.host === "string" ? req.headers.host : "Slime Defense";
    const result = walletAuth.issueNonce({
      address: body.address,
      chainId: body.chainId,
      domain: `Slime Defense (${hostHeader})`
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({
      address: result.address,
      nonce: result.nonce,
      message: result.message,
      expiresAt: result.expiresAt
    });
  });
  app2.post("/api/auth/verify", authEndpointLimiter, async (req, res) => {
    const body = req.body ?? {};
    const hostHeader = typeof req.headers.host === "string" ? req.headers.host : "Slime Defense";
    const result = walletAuth.verifyAndIssueSession({
      address: body.address,
      signature: body.signature,
      nonce: body.nonce,
      providerName: body.providerName,
      mode: body.mode,
      domain: `Slime Defense (${hostHeader})`
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    if (db.isWalletBlacklisted(result.session.address)) {
      res.status(403).json({ error: "Wallet address is blacklisted." });
      return;
    }
    const player = await db.ensurePlayerLoaded(result.session.address);
    if (player.isBanned) {
      res.status(403).json({ error: player.banReason || "Account is suspended." });
      return;
    }
    res.json({
      token: result.token,
      session: result.session
    });
  });
  app2.get("/api/auth/session", async (req, res) => {
    const session = walletAuth.verifyBearerHeader(req.headers.authorization);
    if (!session) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }
    if (db.isWalletBlacklisted(session.address)) {
      res.status(403).json({ error: "Wallet address is blacklisted." });
      return;
    }
    const player = await db.ensurePlayerLoaded(session.address);
    if (player.isBanned) {
      res.status(403).json({ error: player.banReason || "Account is suspended." });
      return;
    }
    res.json({ authenticated: true, session });
  });
  app2.post("/api/auth/logout", (req, res) => {
    walletAuth.revokeBearerHeader(req.headers.authorization);
    res.json({ ok: true });
  });
  registerPlayerRoutes(app2, db, walletAuth);
  registerAdminRoutes(app2, db, walletAuth, () => ({
    totalRequests,
    errorCount,
    avgLatencyMs: totalRequests > 0 ? Number((totalLatencyMs / totalRequests).toFixed(1)) : 0,
    uptimeSec: Math.floor((Date.now() - startedAt) / 1e3)
  }));
  return { app: app2, db, startedAt };
}
async function startServer() {
  const { app: app2, db } = createExpressApp();
  if (process.env.NODE_ENV !== "production" && !process.env.VERCEL) {
    const vitePkg = "vite";
    const { createServer: createViteServer } = await import(vitePkg);
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app2.use(vite.middlewares);
  } else {
    const distDir = path3.resolve(__dirname, "dist");
    app2.use(express.static(distDir));
    app2.get("*", (req, res, next) => {
      if (req.path.startsWith("/api/")) {
        next();
        return;
      }
      const indexHtml = path3.join(distDir, "index.html");
      if (fs3.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("App build not found.");
      }
    });
  }
  app2.listen(PORT, "0.0.0.0", () => {
    const mode = db.getLastStatus().mode;
    console.log(`Slime Defense server listening on http://0.0.0.0:${PORT} [db=${mode}]`);
  });
}
if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}

// src/server/vercelHandler.ts
var { app } = createExpressApp();
var vercelHandler_default = app;
export {
  vercelHandler_default as default
};
