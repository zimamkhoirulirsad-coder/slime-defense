import {
  BATTLE_UPGRADE_MAX_LEVEL,
  MAX_SLIME_STAR_LEVEL,
  MINE_STATS_BY_STAR,
  STAR_ATK_MULT,
  assignSlimeToMine,
  createInitialBattleState,
  getPerimeterPosition,
  isBossEnemyVariant,
  mergeSlimes,
  purchaseBattleUpgrade,
  spawnEnemyForRound,
  stepBattleSimulation,
  summonRandomSlime,
  unlockMineSlot,
} from './battleEngine';
import {
  ARENA_DAILY_LIMIT,
  ARENA_ORICHALCUM_BY_TIER,
  EARNER_PASS_PRICE_USD,
  MIN_EXCHANGE_ORI,
  OPERATOR_BUFF_COST_ORI,
  OPERATOR_BUFF_MAX_LEVEL,
  ORI_PER_USD,
  ROULETTE_SLICES,
  SLIME_PRICE_BY_RARITY,
  WITHDRAW_FEE_RATE,
  buyEarnerPass,
  buyOperatorAtkBuff,
  buyOperatorGoldBuff,
  creditOrichalcumToVault,
  exchangeOrichalcumToUsd,
  getDateKey,
  processVaultVesting,
  requestUsdWithdrawal,
} from './economy';
import { SLIME_CATALOG, SLIME_MAP } from './slimeCatalog';
import { createInitialProfile } from './storage';
import type { BattleState, GridSlimeInstance, PlayerProfile, SlimeStarLevel } from './types';

export const PROMO2_TOTAL_DURATION_SEC = 40.0;

export type FeatureChapterId =
  | 'intro'
  | 'roster'
  | 'merge'
  | 'battle'
  | 'mine'
  | 'arena_roulette'
  | 'shop_buffs'
  | 'exchange'
  | 'endcard';

export interface FeatureChapterMeta {
  id: FeatureChapterId;
  indexLabel: string;
  title: string;
  subtitle: string;
  startSec: number;
  endSec: number;
  accentHex: string;
}

export const FEATURE_CHAPTERS: FeatureChapterMeta[] = [
  {
    id: 'intro',
    indexLabel: '00',
    title: 'SLIME DEFENSE',
    subtitle: 'Full Feature Showcase',
    startSec: 0,
    endSec: 2.6,
    accentHex: '#facc15',
  },
  {
    id: 'roster',
    indexLabel: '01',
    title: '12+ GUARDIANS',
    subtitle: '4 Elements · Element Advantage ×1.2 · Crits',
    startSec: 2.6,
    endSec: 7.8,
    accentHex: '#38bdf8',
  },
  {
    id: 'merge',
    indexLabel: '02',
    title: '3-STACK MERGE → 5★',
    subtitle: '3× Tier Up · Up to ×21 ATK Multiplier',
    startSec: 7.8,
    endSec: 13.4,
    accentHex: '#fbbf24',
  },
  {
    id: 'battle',
    indexLabel: '03',
    title: 'INFINITE WAVE & FORGE',
    subtitle: '8×4 Grid · Lv.10 Upgrades · Boss ×10 HP',
    startSec: 13.4,
    endSec: 19.2,
    accentHex: '#fb7185',
  },
  {
    id: 'mine',
    indexLabel: '04',
    title: 'CRYSTAL GOLD MINE',
    subtitle: '5 Mining Bays · Passive Gold + Bonus Ori',
    startSec: 19.2,
    endSec: 23.6,
    accentHex: '#f59e0b',
  },
  {
    id: 'arena_roulette',
    indexLabel: '05',
    title: 'ARENA & ROULETTE',
    subtitle: '±20% PvP Leagues · Daily Free Ori Spin',
    startSec: 23.6,
    endSec: 28.4,
    accentHex: '#c084fc',
  },
  {
    id: 'shop_buffs',
    indexLabel: '06',
    title: 'SHOP & OPERATOR BUFFS',
    subtitle: 'Permanent +ATK / +Gold · Daily Quests',
    startSec: 28.4,
    endSec: 32.6,
    accentHex: '#2dd4bf',
  },
  {
    id: 'exchange',
    indexLabel: '07',
    title: 'OPERATOR EXCHANGE',
    subtitle: 'Vault Vesting → Earner Pass → USD Cashout',
    startSec: 32.6,
    endSec: 37.0,
    accentHex: '#4ade80',
  },
  {
    id: 'endcard',
    indexLabel: '08',
    title: 'PLAY NOW',
    subtitle: '100% Offline · Infinite Strategy',
    startSec: 37.0,
    endSec: PROMO2_TOTAL_DURATION_SEC,
    accentHex: '#fde047',
  },
];

export type PromoFeatureSoundCue =
  | 'beat'
  | 'whoosh'
  | 'title_slam'
  | 'card_pop_0'
  | 'card_pop_1'
  | 'card_pop_2'
  | 'card_pop_3'
  | 'sparkle'
  | 'stack'
  | 'evolve_2'
  | 'evolve_3'
  | 'evolve_4'
  | 'evolve_5'
  | 'summon'
  | 'upgrade'
  | 'boss_spawn'
  | 'boss_defeated'
  | 'mine_unlock'
  | 'mine_assign'
  | 'coin'
  | 'roulette_tick'
  | 'win'
  | 'ori_cascade'
  | 'unlock'
  | 'cash_out'
  | 'end_fanfare';

export interface PromoFeatureBurst {
  kind: 'spark' | 'ori' | 'dollar' | 'gold';
  nx: number;
  ny: number;
  count: number;
  color: string;
}

export interface PromoFeatureState {
  t: number;
  chapter: FeatureChapterMeta;
  chapterLocalT: number; // 0 .. duration of chapter
  chapterProgress: number; // 0 .. 1
  profile: PlayerProfile;
  battle: BattleState;
  mergeShowcaseStar: SlimeStarLevel;
  mergeShowcaseStack: number;
  mergeShowcaseMult: number;
  rouletteAngleDeg: number;
  rouletteWonSliceIndex: number | null;
  exchangeStep: 0 | 1 | 2 | 3; // 0=vault, 1=vested ready, 2=pass unlocked, 3=cashed out & queued
  firedCues: Record<string, boolean>;
  lastBeatIdx: number;
  rngState: number;
  soundQueue: PromoFeatureSoundCue[];
  burstQueue: PromoFeatureBurst[];
}

const BASE_NOW_MS = Date.UTC(2026, 10, 25, 12, 0, 0);

function nextRng(state: PromoFeatureState): number {
  let a = (state.rngState + 0x6d2b79f5) | 0;
  state.rngState = a;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function createShowcaseProfile(): PlayerProfile {
  const base = createInitialProfile(BASE_NOW_MS);
  const yesterdayKey = getDateKey(BASE_NOW_MS - 86_400_000);
  const ownedSlimes: PlayerProfile['ownedSlimes'] = { ...base.ownedSlimes };
  for (const s of SLIME_CATALOG) {
    ownedSlimes[s.id] = { slimeId: s.id };
  }

  return {
    ...base,
    nickname: 'SlimeMaster',
    tickets: 5,
    gems: 1650,
    bestRound: 35,
    leaguePoints: 1620,
    accountCreatedAtMs: BASE_NOW_MS - 74 * 86_400_000,
    operatorAtkLevel: 2,
    operatorGoldLevel: 2,
    ownedSlimes,
    orichalcum: 53400,
    orichalcumReady: 53400,
    usdBalance: 45.0,
    hasEarnerPass: false,
    orichalcumVaultBatches: [
      {
        dateKey: yesterdayKey,
        originalAmount: 8400,
        remainingAmount: 600,
        lastVestedDate: yesterdayKey,
      },
    ],
  };
}

function summonOnTile(
  state: BattleState,
  slimeId: string,
  row: number,
  col: number,
  rng: () => number,
): { state: BattleState; slime: GridSlimeInstance | null } {
  const res = summonRandomSlime(state, [slimeId], rng);
  if (!res.summoned) return { state: res.state, slime: null };
  const occupied = res.state.gridSlimes.some(
    (s) => s.id !== res.summoned!.id && s.row === row && s.col === col,
  );
  if (occupied) return { state: res.state, slime: res.summoned };
  const moved = { ...res.summoned, row, col };
  return {
    slime: moved,
    state: {
      ...res.state,
      gridSlimes: res.state.gridSlimes.map((s) => (s.id === res.summoned!.id ? moved : s)),
    },
  };
}

function evolveToStar(
  initialState: BattleState,
  targetId: string,
  desiredStar: SlimeStarLevel,
): BattleState {
  let state = initialState;
  let guard = 0;
  while (guard < 80) {
    guard += 1;
    const cur = state.gridSlimes.find((s) => s.id === targetId);
    if (!cur || cur.starLevel >= desiredStar || cur.starLevel >= MAX_SLIME_STAR_LEVEL) break;
    const seq = state.nextEntitySeq;
    const helper: GridSlimeInstance = {
      id: `f2_helper_${seq}`,
      slimeId: cur.slimeId,
      starLevel: cur.starLevel,
      stackCount: 1,
      row: 0,
      col: 7,
      cooldown: 0.2,
      kills: 0,
      attackAnimTimer: 0,
      spawnPopTimer: 0,
    };
    const res = mergeSlimes(
      { ...state, gridSlimes: [...state.gridSlimes, helper], nextEntitySeq: seq + 1 },
      helper.id,
      cur.id,
    );
    if (!res.merged) break;
    state = res.state;
  }
  return state;
}

function createInitialShowcaseBattle(profile: PlayerProfile, rng: () => number): BattleState {
  let battle = createInitialBattleState(1400, {
    operatorAtkLevel: profile.operatorAtkLevel,
    operatorGoldLevel: profile.operatorGoldLevel,
  });

  const fire = summonOnTile(battle, 'ember_pup', 2, 3, rng);
  battle = fire.state;
  if (fire.slime) battle = evolveToStar(battle, fire.slime.id, 5);

  const bolt = summonOnTile(battle, 'sunny_hero', 1, 2, rng);
  battle = bolt.state;
  if (bolt.slime) battle = evolveToStar(battle, bolt.slime.id, 5);

  const ice = summonOnTile(battle, 'frost_blossom', 2, 1, rng);
  battle = ice.state;
  if (ice.slime) battle = evolveToStar(battle, ice.slime.id, 4);

  const sprout = summonOnTile(battle, 'sprout_hop', 3, 5, rng);
  battle = sprout.state;

  const boss = spawnEnemyForRound(20, battle.nextEntitySeq, true, rng);
  const pos = getPerimeterPosition(15.2);
  const fast1 = spawnEnemyForRound(20, battle.nextEntitySeq + 1, false, rng);
  const pos2 = getPerimeterPosition(19.5);

  return {
    ...battle,
    round: 20,
    roundTimer: 36,
    speedMultiplier: 2,
    gold: 1250,
    orichalcumEarned: 34,
    upgrades: { atkLevel: 6, spdLevel: 5, goldLevel: 5 },
    selectedSlimeId: fire.slime?.id ?? null,
    bossSpawnedThisRound: true,
    enemiesRemainingInWave: 4,
    enemies: [
      { ...boss, pathDist: 15.2, x: pos.x, y: pos.y },
      { ...fast1, pathDist: 19.5, x: pos2.x, y: pos2.y },
    ],
    nextEntitySeq: battle.nextEntitySeq + 2,
  };
}

function findChapterAt(t: number): FeatureChapterMeta {
  for (const ch of FEATURE_CHAPTERS) {
    if (t < ch.endSec) return ch;
  }
  return FEATURE_CHAPTERS[FEATURE_CHAPTERS.length - 1];
}

function fireOnce(state: PromoFeatureState, key: string, fn: () => void) {
  if (state.firedCues[key]) return;
  state.firedCues[key] = true;
  fn();
}

export function createPromoFeatureState(): PromoFeatureState {
  const profile = createShowcaseProfile();
  const state: PromoFeatureState = {
    t: 0,
    chapter: FEATURE_CHAPTERS[0],
    chapterLocalT: 0,
    chapterProgress: 0,
    profile,
    battle: createInitialBattleState(),
    mergeShowcaseStar: 1,
    mergeShowcaseStack: 1,
    mergeShowcaseMult: STAR_ATK_MULT[1],
    rouletteAngleDeg: 0,
    rouletteWonSliceIndex: null,
    exchangeStep: 0,
    firedCues: {},
    lastBeatIdx: -1,
    rngState: 20261126,
    soundQueue: [],
    burstQueue: [],
  };
  const rng = () => nextRng(state);
  state.battle = createInitialShowcaseBattle(profile, rng);
  return state;
}

export function stepPromoFeature(
  prevState: PromoFeatureState,
  dt: number,
  options?: { emitCues?: boolean },
): PromoFeatureState {
  const emit = options?.emitCues !== false;
  const s: PromoFeatureState = {
    ...prevState,
    firedCues: { ...prevState.firedCues },
    soundQueue: [],
    burstQueue: [],
  };

  const nextT = Math.min(PROMO2_TOTAL_DURATION_SEC, prevState.t + Math.max(0, dt));
  s.t = nextT;
  const ch = findChapterAt(nextT);
  s.chapter = ch;
  const chDur = Math.max(0.01, ch.endSec - ch.startSec);
  s.chapterLocalT = Math.max(0, nextT - ch.startSec);
  s.chapterProgress = Math.max(0, Math.min(1, s.chapterLocalT / chDur));
  const rng = () => nextRng(s);

  // Subtle rhythmic pulse track
  if (emit && nextT < PROMO2_TOTAL_DURATION_SEC - 0.5) {
    const beatIdx = Math.floor(nextT / 0.44);
    if (beatIdx !== s.lastBeatIdx) {
      s.lastBeatIdx = beatIdx;
      s.soundQueue.push('beat');
    }
  }

  // Chapter entry sound cues
  fireOnce(s, `ch_enter_${ch.id}`, () => {
    if (!emit) return;
    if (ch.id !== 'intro') s.soundQueue.push('whoosh');
    s.soundQueue.push('title_slam');
    s.burstQueue.push({ kind: 'spark', nx: 0.5, ny: 0.16, count: 14, color: ch.accentHex });
  });

  // === CHAPTER 0: INTRO (0 -> 2.6s) ===
  if (nextT >= 0.4) {
    fireOnce(s, 'intro_pop', () => {
      if (emit) {
        s.soundQueue.push('sparkle');
        s.burstQueue.push({ kind: 'spark', nx: 0.5, ny: 0.46, count: 22, color: '#fde047' });
      }
    });
  }

  // === CHAPTER 1: 12+ ELEMENTAL GUARDIANS & COMBAT (2.6 -> 7.8s) ===
  if (nextT >= 3.0) {
    fireOnce(s, 'roster_card_0', () => {
      if (emit) s.soundQueue.push('card_pop_0');
    });
  }
  if (nextT >= 3.45) {
    fireOnce(s, 'roster_card_1', () => {
      if (emit) s.soundQueue.push('card_pop_1');
    });
  }
  if (nextT >= 3.9) {
    fireOnce(s, 'roster_card_2', () => {
      if (emit) s.soundQueue.push('card_pop_2');
    });
  }
  if (nextT >= 4.35) {
    fireOnce(s, 'roster_card_3', () => {
      if (emit) s.soundQueue.push('card_pop_3');
    });
  }
  if (nextT >= 5.2) {
    fireOnce(s, 'roster_triangle', () => {
      if (emit) {
        s.soundQueue.push('sparkle');
        s.burstQueue.push({ kind: 'spark', nx: 0.5, ny: 0.72, count: 18, color: '#38bdf8' });
      }
    });
  }

  // === CHAPTER 2: 3-STACK MERGE -> 5★ (7.8 -> 13.4s) ===
  if (nextT >= 7.8 && nextT < 13.4) {
    if (nextT < 8.75) {
      s.mergeShowcaseStar = 1;
      s.mergeShowcaseStack = 1;
    } else if (nextT < 9.55) {
      s.mergeShowcaseStar = 1;
      s.mergeShowcaseStack = 2;
      fireOnce(s, 'm_stack_2', () => {
        if (emit) {
          s.soundQueue.push('stack');
          s.burstQueue.push({ kind: 'spark', nx: 0.5, ny: 0.42, count: 12, color: '#38bdf8' });
        }
      });
    } else if (nextT < 10.45) {
      s.mergeShowcaseStar = 2;
      s.mergeShowcaseStack = 1;
      fireOnce(s, 'm_star_2', () => {
        if (emit) {
          s.soundQueue.push('evolve_2');
          s.burstQueue.push({ kind: 'spark', nx: 0.5, ny: 0.42, count: 16, color: '#fde047' });
        }
      });
    } else if (nextT < 11.35) {
      s.mergeShowcaseStar = 3;
      s.mergeShowcaseStack = 1;
      fireOnce(s, 'm_star_3', () => {
        if (emit) {
          s.soundQueue.push('evolve_3');
          s.burstQueue.push({ kind: 'spark', nx: 0.5, ny: 0.42, count: 20, color: '#f97316' });
        }
      });
    } else if (nextT < 12.2) {
      s.mergeShowcaseStar = 4;
      s.mergeShowcaseStack = 1;
      fireOnce(s, 'm_star_4', () => {
        if (emit) {
          s.soundQueue.push('evolve_4');
          s.burstQueue.push({ kind: 'spark', nx: 0.5, ny: 0.42, count: 24, color: '#c084fc' });
        }
      });
    } else {
      s.mergeShowcaseStar = 5;
      s.mergeShowcaseStack = 1;
      fireOnce(s, 'm_star_5', () => {
        if (emit) {
          s.soundQueue.push('evolve_5');
          s.burstQueue.push({ kind: 'spark', nx: 0.5, ny: 0.42, count: 32, color: '#fde047' });
        }
      });
    }
    s.mergeShowcaseMult = STAR_ATK_MULT[s.mergeShowcaseStar];
  }

  // === CHAPTER 3: INFINITE DEFENSE, FORGE & BOSS WAVES (13.4 -> 19.2s) ===
  if (nextT >= 13.4 && nextT < 19.2) {
    const sim = stepBattleSimulation(s.battle, Math.max(0.001, dt), s.profile.ownedSlimes, rng);
    s.battle = sim.state;

    fireOnce(s, 'battle_summon_demo', () => {
      const res = summonOnTile(s.battle, 'crimson_spark', 1, 5, rng);
      s.battle = res.state;
      if (emit) s.soundQueue.push('summon');
    });

    if (nextT >= 14.8) {
      fireOnce(s, 'battle_forge_demo', () => {
        const up = purchaseBattleUpgrade(s.battle, 'atk');
        if (up.upgraded) s.battle = up.state;
        if (emit) s.soundQueue.push('upgrade');
      });
    }
    if (nextT >= 16.0) {
      fireOnce(s, 'battle_boss_callout', () => {
        if (emit) s.soundQueue.push('boss_spawn');
      });
    }
    if (nextT >= 18.2) {
      fireOnce(s, 'battle_boss_clear', () => {
        const boss = s.battle.enemies.find((e) => isBossEnemyVariant(e.variant));
        if (boss) {
          s.battle = {
            ...s.battle,
            enemies: s.battle.enemies.map((e) => (e.id === boss.id ? { ...e, hp: 1 } : e)),
          };
        }
        if (emit) {
          s.soundQueue.push('boss_defeated');
          s.burstQueue.push({ kind: 'ori', nx: 0.5, ny: 0.45, count: 22, color: '#c084fc' });
        }
      });
    }
  }

  // === CHAPTER 4: CRYSTAL GOLD MINE (19.2 -> 23.6s) ===
  if (nextT >= 19.8) {
    fireOnce(s, 'mine_unlock_1', () => {
      const u1 = unlockMineSlot(s.battle, 1);
      if (u1.unlocked) s.battle = u1.state;
      const miner = s.battle.gridSlimes.find((g) => g.slimeId === 'sprout_hop') ?? s.battle.gridSlimes[0];
      if (miner) {
        const a0 = assignSlimeToMine(s.battle, miner.id, 0);
        if (a0.assigned) s.battle = a0.state;
      }
      if (emit) {
        s.soundQueue.push('mine_unlock', 'mine_assign');
        s.burstQueue.push({ kind: 'gold', nx: 0.35, ny: 0.55, count: 14, color: '#fde047' });
      }
    });
  }
  if (nextT >= 21.4) {
    fireOnce(s, 'mine_payout_ori', () => {
      if (emit) {
        s.soundQueue.push('coin', 'ori_cascade');
        s.burstQueue.push({ kind: 'ori', nx: 0.65, ny: 0.52, count: 16, color: '#c084fc' });
      }
    });
  }

  // === CHAPTER 5: RANKED ARENA & LUCKY ROULETTE (23.6 -> 28.4s) ===
  if (nextT >= 23.6 && nextT < 28.4) {
    // Smooth decelerating spin from 24.3s -> 27.0s landing cleanly on Slice 7 (120 Orichalcum Jackpot!)
    const spinStart = 24.3;
    const spinEnd = 27.0;
    const sliceCount = ROULETTE_SLICES.length;
    const targetSlice = 7; // 120 Orichalcum
    const targetAngle = 360 * 4 + (360 - (targetSlice * 360) / sliceCount);
    if (nextT < spinStart) {
      s.rouletteAngleDeg = 0;
    } else if (nextT < spinEnd) {
      const p = (nextT - spinStart) / (spinEnd - spinStart);
      const eased = 1 - Math.pow(1 - p, 3);
      s.rouletteAngleDeg = targetAngle * eased;
      const tickSlot = Math.floor(s.rouletteAngleDeg / 60);
      fireOnce(s, `roulette_tick_${tickSlot}`, () => {
        if (emit) s.soundQueue.push('roulette_tick');
      });
    } else {
      s.rouletteAngleDeg = targetAngle;
      s.rouletteWonSliceIndex = targetSlice;
      fireOnce(s, 'roulette_win', () => {
        if (emit) {
          s.soundQueue.push('win', 'ori_cascade');
          s.burstQueue.push({ kind: 'ori', nx: 0.5, ny: 0.64, count: 20, color: '#c084fc' });
        }
      });
    }
  }

  // === CHAPTER 6: GEM SHOP, OPERATOR BUFFS & QUESTS (28.4 -> 32.6s) ===
  if (nextT >= 29.0) {
    fireOnce(s, 'shop_buff_atk', () => {
      const res = buyOperatorAtkBuff(s.profile);
      if (res.purchased) s.profile = res.profile;
      if (emit) s.soundQueue.push('card_pop_0', 'upgrade');
    });
  }
  if (nextT >= 30.0) {
    fireOnce(s, 'shop_buff_gold', () => {
      const res = buyOperatorGoldBuff(s.profile);
      if (res.purchased) s.profile = res.profile;
      if (emit) {
        s.soundQueue.push('card_pop_1', 'sparkle');
        s.burstQueue.push({ kind: 'gold', nx: 0.5, ny: 0.54, count: 16, color: '#fde047' });
      }
    });
  }
  if (nextT >= 31.1) {
    fireOnce(s, 'shop_quests_pop', () => {
      if (emit) s.soundQueue.push('card_pop_2');
    });
  }

  // === CHAPTER 7: OPERATOR EXCHANGE ORI -> USD (32.6 -> 37.0s) ===
  if (nextT >= 32.6) {
    fireOnce(s, 'ex_vault_credit', () => {
      s.profile = creditOrichalcumToVault(s.profile, 40, BASE_NOW_MS);
      s.exchangeStep = 0;
      if (emit) s.soundQueue.push('ori_cascade');
    });
  }
  if (nextT >= 33.7) {
    fireOnce(s, 'ex_vest_ready', () => {
      const vested = processVaultVesting(s.profile, BASE_NOW_MS + 86_400_000);
      s.profile = vested.profile;
      s.exchangeStep = 1;
      if (emit) {
        s.soundQueue.push('unlock');
        s.burstQueue.push({ kind: 'spark', nx: 0.5, ny: 0.42, count: 16, color: '#38bdf8' });
      }
    });
  }
  if (nextT >= 34.7) {
    fireOnce(s, 'ex_pass_buy', () => {
      const res = buyEarnerPass(s.profile);
      if (res.purchased) s.profile = res.profile;
      s.exchangeStep = 2;
      if (emit) s.soundQueue.push('upgrade');
    });
  }
  if (nextT >= 35.6) {
    fireOnce(s, 'ex_cashout', () => {
      const ex = exchangeOrichalcumToUsd(s.profile, MIN_EXCHANGE_ORI);
      if (ex.exchanged) s.profile = ex.profile;
      const wd = requestUsdWithdrawal(s.profile, 5, BASE_NOW_MS + 86_400_000);
      if (wd.requested) {
        // Keep visible $50 milestone showcase or show queued withdrawal cleanly
        s.profile = { ...wd.profile, usdBalance: ex.profile.usdBalance };
      }
      s.exchangeStep = 3;
      if (emit) {
        s.soundQueue.push('cash_out', 'win');
        s.burstQueue.push({ kind: 'dollar', nx: 0.5, ny: 0.55, count: 26, color: '#4ade80' });
      }
    });
  }

  // === CHAPTER 8: FINALE END CARD (37.0 -> 40.0s) ===
  if (nextT >= 37.1) {
    fireOnce(s, 'f2_end_fanfare', () => {
      if (emit) {
        s.soundQueue.push('end_fanfare');
        s.burstQueue.push({ kind: 'ori', nx: 0.35, ny: 0.48, count: 18, color: '#c084fc' });
        s.burstQueue.push({ kind: 'dollar', nx: 0.65, ny: 0.48, count: 18, color: '#4ade80' });
      }
    });
  }

  // Keep exported project constant references alive for UI/renderer consistency
  void SLIME_MAP;
  void BATTLE_UPGRADE_MAX_LEVEL;
  void MINE_STATS_BY_STAR;
  void ARENA_DAILY_LIMIT;
  void ARENA_ORICHALCUM_BY_TIER;
  void SLIME_PRICE_BY_RARITY;
  void OPERATOR_BUFF_COST_ORI;
  void OPERATOR_BUFF_MAX_LEVEL;
  void ORI_PER_USD;
  void EARNER_PASS_PRICE_USD;
  void WITHDRAW_FEE_RATE;

  return s;
}

export function advancePromoFeatureTo(targetT: number): PromoFeatureState {
  let state = createPromoFeatureState();
  const clamped = Math.max(0, Math.min(PROMO2_TOTAL_DURATION_SEC, targetT));
  const stepDt = 1 / 30;
  while (state.t + stepDt < clamped) {
    state = stepPromoFeature(state, stepDt, { emitCues: false });
  }
  const rem = clamped - state.t;
  if (rem > 0.0001) {
    state = stepPromoFeature(state, rem, { emitCues: false });
  }
  return state;
}
