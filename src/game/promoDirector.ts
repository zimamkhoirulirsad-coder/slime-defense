import {
  MAX_SLIME_STAR_LEVEL,
  PERIMETER_LENGTH,
  assignSlimeToMine,
  createInitialBattleState,
  getBattleBonusOrichalcum,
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
  MIN_EXCHANGE_ORI,
  buyEarnerPass,
  creditOrichalcumToVault,
  exchangeOrichalcumToUsd,
  getDateKey,
  processVaultVesting,
} from './economy';
import { createInitialProfile } from './storage';
import type {
  BattleState,
  GridSlimeInstance,
  PlayerProfile,
  SlimeStarLevel,
} from './types';

export const PROMO_TOTAL_DURATION_SEC = 34.0;
export const PROMO_MOBILE_W = 432;
export const PROMO_MOBILE_H = 768;

export type PromoAct = 'lobby' | 'battle' | 'exchange' | 'endcard';
export type PromoMobileTab = 'inspector' | 'forge' | 'mine';

export type PromoPointerTarget =
  | { kind: 'none' }
  | { kind: 'lobby-start' }
  | { kind: 'battle-summon' }
  | { kind: 'battle-speed' }
  | { kind: 'battle-tab'; tab: PromoMobileTab }
  | { kind: 'battle-upgrade'; upgrade: 'atk' | 'spd' | 'gold' }
  | { kind: 'battle-mine-slot'; slotIndex: number }
  | { kind: 'battle-tile'; row: number; col: number }
  | { kind: 'battle-drag'; fromRow: number; fromCol: number; toRow: number; toCol: number; progress: number }
  | { kind: 'exchange-pass' }
  | { kind: 'exchange-submit' };

export type PromoSoundCue =
  | 'beat'
  | 'bass'
  | 'lobby_start'
  | 'summon'
  | 'stack'
  | 'evolve_2'
  | 'evolve_3'
  | 'evolve_4'
  | 'evolve_5'
  | 'upgrade'
  | 'mine_unlock'
  | 'mine_assign'
  | 'speed_x2'
  | 'boss_spawn'
  | 'boss_defeated'
  | 'shoot_Fire'
  | 'shoot_Ice'
  | 'shoot_Lightning'
  | 'effect_chain_lightning'
  | 'effect_freeze'
  | 'effect_burn'
  | 'effect_poison'
  | 'hit'
  | 'coin'
  | 'win'
  | 'ori_cascade'
  | 'vault_credit'
  | 'vault_unlock'
  | 'cash_out'
  | 'end_fanfare';

export interface PromoBurstEvent {
  kind: 'spark' | 'ori' | 'dollar' | 'gold';
  nx: number; // normalized 0..1 stage X
  ny: number; // normalized 0..1 stage Y
  count: number;
  color: string;
  targetTopLeft?: boolean;
}

export interface PromoDragVisual {
  sourceId: string;
  slimeId: string;
  starLevel: SlimeStarLevel;
  stackCount: number;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  progress: number;
}

export interface PromoDirectorState {
  t: number;
  act: PromoAct;
  profile: PlayerProfile;
  battle: BattleState;
  mobileTab: PromoMobileTab;
  pointerTarget: PromoPointerTarget;
  pressing: boolean;
  dragVisual: PromoDragVisual | null;
  firedCues: Record<string, boolean>;
  lastBeatIdx: number;
  rngState: number;
  exchangeInput: string;
  soundQueue: PromoSoundCue[];
  burstQueue: PromoBurstEvent[];
}

const BASE_NOW_MS = Date.UTC(2026, 10, 25, 12, 0, 0);

function nextSeededRng(state: PromoDirectorState): number {
  let a = (state.rngState + 0x6d2b79f5) | 0;
  state.rngState = a;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function createShowcaseProfile(): PlayerProfile {
  const base = createInitialProfile(BASE_NOW_MS);
  const ageDaysMs = 74 * 86_400_000;
  const yesterdayKey = getDateKey(BASE_NOW_MS - 86_400_000);

  return {
    ...base,
    nickname: 'SlimeMaster',
    tickets: 5,
    gems: 1250,
    bestRound: 32,
    accountCreatedAtMs: BASE_NOW_MS - ageDaysMs,
    operatorAtkLevel: 2,
    operatorGoldLevel: 2,
    ownedSlimes: {
      ...base.ownedSlimes,
      ember_pup: { slimeId: 'ember_pup' },
      frost_blossom: { slimeId: 'frost_blossom' },
      sunny_hero: { slimeId: 'sunny_hero' },
    },
    orichalcum: 49400,
    orichalcumReady: 49400,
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

function summonOnExactTile(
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
  if (occupied) {
    return { state: res.state, slime: res.summoned };
  }
  const relocated: GridSlimeInstance = {
    ...res.summoned,
    row,
    col,
  };
  return {
    slime: relocated,
    state: {
      ...res.state,
      gridSlimes: res.state.gridSlimes.map((s) =>
        s.id === res.summoned!.id ? relocated : s,
      ),
    },
  };
}

function evolveSlimeToStarViaRealMerges(
  initialState: BattleState,
  targetId: string,
  desiredStar: SlimeStarLevel,
): BattleState {
  let state = initialState;
  const target = state.gridSlimes.find((s) => s.id === targetId);
  if (!target) return state;

  let safety = 0;
  while (safety < 80) {
    safety += 1;
    const current = state.gridSlimes.find((s) => s.id === targetId);
    if (!current || current.starLevel >= desiredStar || current.starLevel >= MAX_SLIME_STAR_LEVEL) {
      break;
    }

    const seq = state.nextEntitySeq;
    const helper: GridSlimeInstance = {
      id: `helper_${seq}`,
      slimeId: current.slimeId,
      starLevel: current.starLevel,
      stackCount: 1,
      row: 0,
      col: 7,
      cooldown: 0.2,
      kills: 0,
      attackAnimTimer: 0,
      spawnPopTimer: 0,
    };
    const withHelper: BattleState = {
      ...state,
      gridSlimes: [...state.gridSlimes, helper],
      nextEntitySeq: seq + 1,
    };
    const merged = mergeSlimes(withHelper, helper.id, current.id);
    if (!merged.merged) break;
    state = merged.state;
  }
  return state;
}

function createShowcaseInitialBattle(profile: PlayerProfile, rng: () => number): BattleState {
  let battle = createInitialBattleState(860, {
    operatorAtkLevel: profile.operatorAtkLevel,
    operatorGoldLevel: profile.operatorGoldLevel,
  });

  // Start in Wave 4 with 2 evolved starter defenders & active perimeter monsters
  battle = {
    ...battle,
    round: 4,
    roundTimer: 36,
    enemiesRemainingInWave: 12,
    spawnTimer: 0.35,
  };

  const iceRes = summonOnExactTile(battle, 'frost_blossom', 2, 1, rng);
  battle = iceRes.state;
  if (iceRes.slime) {
    battle = evolveSlimeToStarViaRealMerges(battle, iceRes.slime.id, 2);
  }

  const voltRes = summonOnExactTile(battle, 'sunny_hero', 1, 2, rng);
  battle = voltRes.state;
  if (voltRes.slime) {
    battle = evolveSlimeToStarViaRealMerges(battle, voltRes.slime.id, 2);
  }

  const sproutRes = summonOnExactTile(battle, 'sprout_hop', 3, 6, rng);
  battle = sproutRes.state;

  // Populate initial perimeter track monsters via real spawnEnemyForRound
  const initialDists = [2.0, 5.4, 14.5, 19.2];
  const enemies = initialDists.map((dist, idx) => {
    const enemy = spawnEnemyForRound(4, battle.nextEntitySeq + idx, false, rng);
    const pos = getPerimeterPosition(dist);
    return {
      ...enemy,
      pathDist: dist,
      x: pos.x,
      y: pos.y,
    };
  });

  return {
    ...battle,
    gold: 680,
    orichalcumEarned: 18,
    selectedSlimeId: voltRes.slime?.id ?? null,
    enemies,
    nextEntitySeq: battle.nextEntitySeq + initialDists.length,
  };
}

export function createPromoDirectorState(): PromoDirectorState {
  const profile = createShowcaseProfile();
  const initialState: PromoDirectorState = {
    t: 0,
    act: 'lobby',
    profile,
    battle: createInitialBattleState(),
    mobileTab: 'inspector',
    pointerTarget: { kind: 'none' },
    pressing: false,
    dragVisual: null,
    firedCues: {},
    lastBeatIdx: -1,
    rngState: 20261125,
    exchangeInput: String(MIN_EXCHANGE_ORI),
    soundQueue: [],
    burstQueue: [],
  };

  const rng = () => nextSeededRng(initialState);
  initialState.battle = createShowcaseInitialBattle(profile, rng);
  return initialState;
}

function fireCueOnce(
  state: PromoDirectorState,
  key: string,
  fn: () => void,
): void {
  if (state.firedCues[key]) return;
  state.firedCues[key] = true;
  fn();
}

export function stepPromoDirector(
  prevState: PromoDirectorState,
  dt: number,
  options?: { emitCues?: boolean },
): PromoDirectorState {
  const emit = options?.emitCues !== false;
  const s: PromoDirectorState = {
    ...prevState,
    firedCues: { ...prevState.firedCues },
    soundQueue: [],
    burstQueue: [],
    dragVisual: null,
    pressing: false,
    pointerTarget: { kind: 'none' },
  };

  const nextT = Math.min(PROMO_TOTAL_DURATION_SEC, prevState.t + Math.max(0, dt));
  s.t = nextT;
  const rng = () => nextSeededRng(s);
  const ownedIds = Object.keys(s.profile.ownedSlimes);

  if (emit && nextT < PROMO_TOTAL_DURATION_SEC - 0.5) {
    const beatIdx = Math.floor(nextT / 0.42);
    if (beatIdx !== s.lastBeatIdx) {
      s.lastBeatIdx = beatIdx;
      s.soundQueue.push('beat');
    }
  }

  // === ACT TIMELINE ===
  if (nextT < 3.5) {
    s.act = 'lobby';
  } else if (nextT < 20.6) {
    s.act = 'battle';
  } else if (nextT < 29.0) {
    s.act = 'exchange';
  } else {
    s.act = 'endcard';
  }

  // ACT 1 CUES: Lobby -> INFINITE Start
  if (nextT >= 1.5 && nextT < 2.75) {
    s.pointerTarget = { kind: 'lobby-start' };
    s.pressing = nextT >= 2.18 && nextT <= 2.48;
  }
  if (nextT >= 2.25) {
    fireCueOnce(s, 'lobby_start', () => {
      if (emit) {
        s.soundQueue.push('bass', 'lobby_start');
        s.burstQueue.push({ kind: 'spark', nx: 0.5, ny: 0.8, count: 20, color: '#fde047' });
      }
    });
  }

  // ACT 2 SIMULATION & GAMEPLAY ACTIONS (3.5 -> 20.6s)
  if (nextT >= 3.5 && nextT < 20.6) {
    // Run real battle simulation step
    const simStep = stepBattleSimulation(s.battle, Math.max(0.001, dt), s.profile.ownedSlimes, rng);
    s.battle = simStep.state;
    if (emit) {
      if (simStep.events.shotElement) s.soundQueue.push(`shoot_${simStep.events.shotElement}` as PromoSoundCue);
      if (simStep.events.effectTriggered) s.soundQueue.push(`effect_${simStep.events.effectTriggered}` as PromoSoundCue);
      if (simStep.events.enemiesKilled > 0) s.soundQueue.push('hit');
      if (simStep.events.bossSpawned) {
        s.soundQueue.push('boss_spawn', 'bass');
      }
      if (simStep.events.bossDefeated) {
        s.soundQueue.push('boss_defeated', 'bass');
        s.burstQueue.push({ kind: 'ori', nx: 0.5, ny: 0.54, count: 28, color: '#c084fc', targetTopLeft: true });
        s.burstQueue.push({ kind: 'spark', nx: 0.5, ny: 0.54, count: 22, color: '#fde047' });
      }
      if (simStep.events.minePayouts > 0) {
        s.soundQueue.push('coin');
      }
    }

    // Summon 1 @ 4.10s -> ember_pup at (2,3)
    if (nextT >= 3.85 && nextT < 4.3) {
      s.pointerTarget = { kind: 'battle-summon' };
      s.pressing = nextT >= 4.04 && nextT <= 4.22;
    }
    if (nextT >= 4.1) {
      fireCueOnce(s, 'summon_1', () => {
        const res = summonOnExactTile(s.battle, 'ember_pup', 2, 3, rng);
        s.battle = res.state;
        if (emit) {
          s.soundQueue.push('summon');
          s.burstQueue.push({ kind: 'spark', nx: 0.45, ny: 0.39, count: 10, color: '#fb7185' });
        }
      });
    }

    // Summon 2 @ 4.85s -> ember_pup at (2,5)
    if (nextT >= 4.6 && nextT < 5.05) {
      s.pointerTarget = { kind: 'battle-summon' };
      s.pressing = nextT >= 4.8 && nextT <= 4.98;
    }
    if (nextT >= 4.85) {
      fireCueOnce(s, 'summon_2', () => {
        const res = summonOnExactTile(s.battle, 'ember_pup', 2, 5, rng);
        s.battle = res.state;
        if (emit) {
          s.soundQueue.push('summon');
          s.burstQueue.push({ kind: 'spark', nx: 0.65, ny: 0.39, count: 10, color: '#fb7185' });
        }
      });
    }

    // Summon 3 @ 5.60s -> ember_pup at (1,4)
    if (nextT >= 5.35 && nextT < 5.8) {
      s.pointerTarget = { kind: 'battle-summon' };
      s.pressing = nextT >= 5.55 && nextT <= 5.73;
    }
    if (nextT >= 5.6) {
      fireCueOnce(s, 'summon_3', () => {
        const res = summonOnExactTile(s.battle, 'ember_pup', 1, 4, rng);
        s.battle = res.state;
        if (emit) {
          s.soundQueue.push('summon');
          s.burstQueue.push({ kind: 'spark', nx: 0.55, ny: 0.31, count: 10, color: '#fb7185' });
        }
      });
    }

    // Drag 1 (2,5) -> (2,3) creating real 2/3 stack!
    const emberTarget = s.battle.gridSlimes.find((g) => g.slimeId === 'ember_pup' && g.row === 2 && g.col === 3);
    const emberDragA = s.battle.gridSlimes.find((g) => g.slimeId === 'ember_pup' && g.row === 2 && g.col === 5);
    if (nextT >= 6.3 && nextT < 7.2 && emberTarget && emberDragA) {
      const prog = (nextT - 6.3) / 0.9;
      s.pointerTarget = { kind: 'battle-drag', fromRow: 2, fromCol: 5, toRow: 2, toCol: 3, progress: prog };
      s.pressing = true;
      s.dragVisual = {
        sourceId: emberDragA.id,
        slimeId: emberDragA.slimeId,
        starLevel: emberDragA.starLevel,
        stackCount: emberDragA.stackCount ?? 1,
        fromRow: 2,
        fromCol: 5,
        toRow: 2,
        toCol: 3,
        progress: prog,
      };
    }
    if (nextT >= 7.2) {
      fireCueOnce(s, 'merge_stack_2', () => {
        const dst = s.battle.gridSlimes.find((g) => g.slimeId === 'ember_pup' && g.row === 2 && g.col === 3);
        const src = s.battle.gridSlimes.find((g) => g.slimeId === 'ember_pup' && g.row === 2 && g.col === 5);
        if (dst && src) {
          const merged = mergeSlimes(s.battle, src.id, dst.id);
          if (merged.merged) {
            s.battle = merged.state;
            if (emit) {
              s.soundQueue.push('stack');
              s.burstQueue.push({ kind: 'spark', nx: 0.45, ny: 0.39, count: 14, color: '#38bdf8' });
            }
          }
        }
      });
    }

    // Drag 2 (1,4) -> (2,3) evolving into 2★ Fire Slime!
    const emberDragB = s.battle.gridSlimes.find((g) => g.slimeId === 'ember_pup' && g.row === 1 && g.col === 4);
    if (nextT >= 7.55 && nextT < 8.35 && emberTarget && emberDragB) {
      const prog = (nextT - 7.55) / 0.8;
      s.pointerTarget = { kind: 'battle-drag', fromRow: 1, fromCol: 4, toRow: 2, toCol: 3, progress: prog };
      s.pressing = true;
      s.dragVisual = {
        sourceId: emberDragB.id,
        slimeId: emberDragB.slimeId,
        starLevel: emberDragB.starLevel,
        stackCount: emberDragB.stackCount ?? 1,
        fromRow: 1,
        fromCol: 4,
        toRow: 2,
        toCol: 3,
        progress: prog,
      };
    }
    if (nextT >= 8.35) {
      fireCueOnce(s, 'merge_evolve_2', () => {
        const dst = s.battle.gridSlimes.find((g) => g.slimeId === 'ember_pup' && g.row === 2 && g.col === 3);
        const src = s.battle.gridSlimes.find((g) => g.slimeId === 'ember_pup' && g.row === 1 && g.col === 4);
        if (dst && src) {
          const merged = mergeSlimes(s.battle, src.id, dst.id);
          if (merged.merged) {
            s.battle = merged.state;
            if (emit) {
              s.soundQueue.push('evolve_2');
              s.burstQueue.push({ kind: 'spark', nx: 0.45, ny: 0.39, count: 18, color: '#fde047' });
            }
          }
        }
      });
    }

    // Forge Tab Upgrade Demo (8.55s -> 9.45s)
    if (nextT >= 8.55 && nextT < 8.85) {
      s.pointerTarget = { kind: 'battle-tab', tab: 'forge' };
      s.pressing = nextT >= 8.6;
    }
    if (nextT >= 8.6) {
      fireCueOnce(s, 'tab_forge', () => {
        s.mobileTab = 'forge';
      });
    }
    if (nextT >= 8.85 && nextT < 9.15) {
      s.pointerTarget = { kind: 'battle-upgrade', upgrade: 'atk' };
      s.pressing = nextT >= 8.95;
    }
    if (nextT >= 9.0) {
      fireCueOnce(s, 'upgrade_atk', () => {
        const up = purchaseBattleUpgrade(s.battle, 'atk');
        if (up.upgraded) {
          s.battle = up.state;
          if (emit) s.soundQueue.push('upgrade');
        }
      });
    }
    if (nextT >= 9.18 && nextT < 9.48) {
      s.pointerTarget = { kind: 'battle-upgrade', upgrade: 'gold' };
      s.pressing = nextT >= 9.28;
    }
    if (nextT >= 9.32) {
      fireCueOnce(s, 'upgrade_gold', () => {
        const up = purchaseBattleUpgrade(s.battle, 'gold');
        if (up.upgraded) {
          s.battle = up.state;
          if (emit) s.soundQueue.push('upgrade');
        }
      });
    }

    // Crystal Gold Mine Demo (9.55s -> 10.65s)
    if (nextT >= 9.55 && nextT < 9.8) {
      s.pointerTarget = { kind: 'battle-tab', tab: 'mine' };
      s.pressing = nextT >= 9.6;
    }
    if (nextT >= 9.6) {
      fireCueOnce(s, 'tab_mine', () => {
        s.mobileTab = 'mine';
      });
    }
    if (nextT >= 9.82 && nextT < 10.12) {
      s.pointerTarget = { kind: 'battle-mine-slot', slotIndex: 1 };
      s.pressing = nextT >= 9.92;
    }
    if (nextT >= 9.95) {
      fireCueOnce(s, 'mine_unlock_1', () => {
        const res = unlockMineSlot(s.battle, 1);
        if (res.unlocked) {
          s.battle = res.state;
          if (emit) s.soundQueue.push('mine_unlock');
        }
      });
    }
    if (nextT >= 10.25) {
      fireCueOnce(s, 'mine_assign_0', () => {
        const miner = s.battle.gridSlimes.find((g) => g.slimeId === 'sprout_hop');
        if (miner) {
          const assigned = assignSlimeToMine(s.battle, miner.id, 0);
          if (assigned.assigned) {
            s.battle = assigned.state;
            if (emit) {
              s.soundQueue.push('mine_assign');
              s.burstQueue.push({ kind: 'gold', nx: 0.25, ny: 0.85, count: 10, color: '#fde047' });
            }
          }
        }
      });
    }

    // Guardian Tab + Rapid 3★ -> 4★ -> 5★ Evolutions + x2 Speed + Boss Wave 30!
    if (nextT >= 10.65) {
      fireCueOnce(s, 'tab_inspector_evolve_3', () => {
        s.mobileTab = 'inspector';
        const fireHero = s.battle.gridSlimes.find((g) => g.slimeId === 'ember_pup');
        if (fireHero) {
          s.battle = evolveSlimeToStarViaRealMerges(s.battle, fireHero.id, 3);
        }
        const voltHero = s.battle.gridSlimes.find((g) => g.slimeId === 'sunny_hero');
        if (voltHero) {
          s.battle = evolveSlimeToStarViaRealMerges(s.battle, voltHero.id, 3);
        }
        if (emit) s.soundQueue.push('evolve_3');
      });
    }

    if (nextT >= 11.05) {
      fireCueOnce(s, 'evolve_4', () => {
        const fireHero = s.battle.gridSlimes.find((g) => g.slimeId === 'ember_pup');
        const iceHero = s.battle.gridSlimes.find((g) => g.slimeId === 'frost_blossom');
        if (fireHero) s.battle = evolveSlimeToStarViaRealMerges(s.battle, fireHero.id, 4);
        if (iceHero) s.battle = evolveSlimeToStarViaRealMerges(s.battle, iceHero.id, 4);
        if (emit) s.soundQueue.push('evolve_4');
      });
    }

    if (nextT >= 11.45) {
      fireCueOnce(s, 'evolve_5_and_speed', () => {
        const fireHero = s.battle.gridSlimes.find((g) => g.slimeId === 'ember_pup');
        const voltHero = s.battle.gridSlimes.find((g) => g.slimeId === 'sunny_hero');
        const iceHero = s.battle.gridSlimes.find((g) => g.slimeId === 'frost_blossom');
        if (fireHero) {
          s.battle = evolveSlimeToStarViaRealMerges(s.battle, fireHero.id, 5);
          s.battle = { ...s.battle, selectedSlimeId: fireHero.id };
        }
        if (voltHero) s.battle = evolveSlimeToStarViaRealMerges(s.battle, voltHero.id, 5);
        if (iceHero) s.battle = evolveSlimeToStarViaRealMerges(s.battle, iceHero.id, 5);

        // Add supporting 3★ squad mates for a packed arena
        const s1 = summonOnExactTile(s.battle, 'ember_pup', 2, 4, rng);
        s.battle = s1.state;
        if (s1.slime) s.battle = evolveSlimeToStarViaRealMerges(s.battle, s1.slime.id, 3);
        const s2 = summonOnExactTile(s.battle, 'sunny_hero', 1, 5, rng);
        s.battle = s2.state;
        if (s2.slime) s.battle = evolveSlimeToStarViaRealMerges(s.battle, s2.slime.id, 4);

        s.battle = {
          ...s.battle,
          speedMultiplier: 2,
          upgrades: {
            atkLevel: 5,
            spdLevel: 4,
            goldLevel: 5,
          },
        };
        if (emit) {
          s.soundQueue.push('evolve_5', 'speed_x2');
          s.burstQueue.push({ kind: 'spark', nx: 0.48, ny: 0.4, count: 28, color: '#fde047' });
        }
      });
    }

    // Speed pointer tap
    if (nextT >= 11.3 && nextT < 11.65) {
      s.pointerTarget = { kind: 'battle-speed' };
      s.pressing = nextT >= 11.4 && nextT <= 11.55;
    }

    // Trigger real Round 30 Boss Wave inside stepBattleSimulation!
    if (nextT >= 11.8) {
      fireCueOnce(s, 'boss_wave_start', () => {
        s.battle = {
          ...s.battle,
          round: 30,
          roundTimer: 40,
          enemies: [],
          enemiesRemainingInWave: 5,
          bossSpawnedThisRound: false,
          spawnTimer: 0.05,
        };
      });
    }

    // Switch back to Mine briefly at 15.6s -> 17.6s so viewer watches Crystal Gold Mine fill & pay out!
    if (nextT >= 15.6 && nextT < 17.6) {
      s.mobileTab = 'mine';
    } else if (nextT >= 17.6) {
      s.mobileTab = 'inspector';
    }

    // Safety guarantee: if Boss is still clinging by 16.8s while passing center, lower HP to 1 so 5-star slimes blast it cleanly before Act 3
    if (nextT >= 16.8) {
      fireCueOnce(s, 'boss_finish_guarantee', () => {
        const boss = s.battle.enemies.find((e) => isBossEnemyVariant(e.variant));
        if (boss && boss.hp > 10) {
          s.battle = {
            ...s.battle,
            enemies: s.battle.enemies.map((e) =>
              e.id === boss.id ? { ...e, hp: 1 } : e,
            ),
          };
        }
      });
    }

    // Extra Orichalcum celebration right after Boss dies
    if (nextT >= 18.9) {
      fireCueOnce(s, 'boss_ori_celebrate', () => {
        if (emit) {
          s.soundQueue.push('ori_cascade');
          s.burstQueue.push({ kind: 'ori', nx: 0.5, ny: 0.48, count: 24, color: '#c084fc', targetTopLeft: true });
        }
      });
    }
  }

  // ACT 3: REAL EXCHANGE SCREEN + ECONOMY.TS PROCESS (20.6 -> 29.0s)
  if (nextT >= 20.6) {
    fireCueOnce(s, 'enter_exchange_credit_vault', () => {
      const earnedFromRun =
        Math.max(40, s.battle.orichalcumEarned + getBattleBonusOrichalcum(s.battle));
      s.profile = creditOrichalcumToVault(s.profile, earnedFromRun, BASE_NOW_MS);
      if (emit) {
        s.soundQueue.push('vault_credit');
        s.burstQueue.push({ kind: 'ori', nx: 0.5, ny: 0.25, count: 16, color: '#c084fc' });
      }
    });
  }

  if (nextT >= 22.8) {
    fireCueOnce(s, 'vault_vest_ready', () => {
      // Advance 1 day on Day-75 veteran account: vests 600 Ready Ori (49,400 + 600 = 50,000 MIN_EXCHANGE_ORI!)
      const nextDayMs = BASE_NOW_MS + 86_400_000;
      const vested = processVaultVesting(s.profile, nextDayMs);
      s.profile = vested.profile;
      s.exchangeInput = String(Math.min(MIN_EXCHANGE_ORI, s.profile.orichalcumReady));
      if (emit) {
        s.soundQueue.push('vault_unlock');
        s.burstQueue.push({ kind: 'spark', nx: 0.5, ny: 0.44, count: 16, color: '#38bdf8' });
      }
    });
  }

  if (nextT >= 23.6 && nextT < 24.75) {
    s.pointerTarget = { kind: 'exchange-pass' };
    s.pressing = nextT >= 24.15 && nextT <= 24.45;
  }
  if (nextT >= 24.25) {
    fireCueOnce(s, 'buy_earner_pass', () => {
      const res = buyEarnerPass(s.profile);
      if (res.purchased) {
        s.profile = res.profile;
        if (emit) s.soundQueue.push('upgrade');
      }
    });
  }

  if (nextT >= 25.15 && nextT < 26.5) {
    s.pointerTarget = { kind: 'exchange-submit' };
    s.pressing = nextT >= 25.7 && nextT <= 26.0;
  }
  if (nextT >= 25.8) {
    fireCueOnce(s, 'exchange_usd', () => {
      const ex = exchangeOrichalcumToUsd(s.profile, MIN_EXCHANGE_ORI);
      if (ex.exchanged) {
        s.profile = ex.profile;
        if (emit) {
          s.soundQueue.push('cash_out', 'win');
          s.burstQueue.push({ kind: 'dollar', nx: 0.5, ny: 0.68, count: 24, color: '#4ade80' });
        }
      }
    });
  }

  if (nextT >= 27.2) {
    fireCueOnce(s, 'cash_out_celebration', () => {
      if (emit) {
        s.soundQueue.push('win');
        s.burstQueue.push({ kind: 'dollar', nx: 0.5, ny: 0.42, count: 20, color: '#fde047' });
      }
    });
  }

  // ACT 4: END CARD (29.0 -> 34.0s)
  if (nextT >= 29.1) {
    fireCueOnce(s, 'end_fanfare', () => {
      if (emit) {
        s.soundQueue.push('end_fanfare');
        s.burstQueue.push({ kind: 'ori', nx: 0.5, ny: 0.52, count: 22, color: '#c084fc' });
        s.burstQueue.push({ kind: 'dollar', nx: 0.5, ny: 0.52, count: 18, color: '#4ade80' });
      }
    });
  }

  // Keep subtle unused variable lint clear
  void ownedIds;
  void PERIMETER_LENGTH;

  return s;
}

export function advancePromoDirectorTo(targetT: number): PromoDirectorState {
  let state = createPromoDirectorState();
  const clamped = Math.max(0, Math.min(PROMO_TOTAL_DURATION_SEC, targetT));
  const stepDt = 1 / 30;
  while (state.t + stepDt < clamped) {
    state = stepPromoDirector(state, stepDt, { emitCues: false });
  }
  const rem = clamped - state.t;
  if (rem > 0.0001) {
    state = stepPromoDirector(state, rem, { emitCues: false });
  }
  return state;
}
