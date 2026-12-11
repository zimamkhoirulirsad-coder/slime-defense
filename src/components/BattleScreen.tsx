import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  FastForward,
  Home,
  Hourglass,
  Info,
  Lock,
  Pause,
  Pickaxe,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  X,
} from './PixelIcons';
import {
  BATTLE_UPGRADE_MAX_LEVEL,
  ENEMY_ARCHETYPES,
  GRID_COLS,
  GRID_ROWS,
  MINE_STATS_BY_STAR,
  SUMMON_COST,
  TRACK_MAX_X,
  TRACK_MAX_Y,
  TRACK_MIN_X,
  TRACK_MIN_Y,
  UPGRADE_ATK_PCT_PER_LV,
  UPGRADE_GOLD_PCT_PER_LV,
  UPGRADE_SPD_PCT_PER_LV,
  assignSlimeToMine,
  canMergeSlimes,
  createInitialBattleState,
  getBattleBonusOrichalcum,
  getBattleUpgradeCost,
  getBattleUpgradePurchasedLevel,
  getEffectiveSlimeRange,
  getEffectiveSlimeStats,
  getRoundBaseEnemyHp,
  getRoundGoldScale,
  getRoundStatsSummary,
  getSellValue,
  isBattleUpgradeMaxed,
  isBossEnemyVariant,
  mergeSlimes,
  moveSlimeToEmptyTile,
  purchaseBattleUpgrade,
  sellSlime,
  stepBattleSimulation,
  summonRandomSlime,
  unlockMineSlot,
} from '../game/battleEngine';
import battleMapUrl from '../assets/images/battle_map.png';
import {
  clampEnemyToPerimeterLane,
  drawEnemySpriteOnCanvas,
  preloadAllEnemySpriteSheets,
} from '../game/enemySprites';
import {
  drawGuardianSlimeOnCanvas,
  getSlimeGhostPreviewUrl,
  preloadAllGuardianSlimeSheets,
} from '../game/slimeSpritesCanvas';
import { getEffectiveBattleSpeed } from '../game/economy';
import { ELEMENT_META, SLIME_CATALOG, SLIME_MAP, getEffectiveSlimeEffect } from '../game/slimeCatalog';
import { soundFx } from '../game/sound';
import type { BattleState, GridSlimeInstance, PlayerProfile, SlimeStarLevel } from '../game/types';
import { CoinIcon, DarkSlimeSprite, HeartIcon, OrichalcumIcon, SlimeSprite, TicketIcon } from './SlimeSprite';

export interface BattleScreenDemoProps {
  battle: BattleState;
  mobileTab: MobileDockTab;
  dragHoverTile?: { row: number; col: number } | null;
  dragHoverMine?: number | null;
  dragSourceId?: string | null;
  promoSummonPress?: boolean;
  promoSpeedPress?: boolean;
  promoUpgradePress?: 'atk' | 'spd' | 'gold' | null;
  promoMineSlotPress?: number | null;
  compactMobileLayout?: boolean;
}

interface BattleScreenProps {
  profile: PlayerProfile;
  onFinishBattle: (summary: {
    roundsSurvived: number;
    kills: number;
    orichalcumEarned: number;
    summonsUsed: number;
    mergesDone: number;
  }) => void;
  onRestartBattle: () => boolean;
  onExitToLobby: () => void;
  onStateAttrChange: (stateAttr: 'playing' | 'paused' | 'gameover') => void;
  demo?: BattleScreenDemoProps;
}

type MobileDockTab = 'inspector' | 'forge' | 'mine';

interface DragSlimeState {
  sourceId: string;
  slimeId: string;
  starLevel: SlimeStarLevel;
  stackCount: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  isDragging: boolean;
}

interface ArenaMetrics {
  w: number;
  h: number;
  dpr: number;
  borderInset: number;
  gridLeft: number;
  gridTop: number;
  gridWidth: number;
  gridHeight: number;
  gridRight: number;
  gridBottom: number;
  wallLeft: number;
  wallTop: number;
  wallRight: number;
  wallBottom: number;
  laneLeft: number;
  laneRight: number;
  laneTop: number;
  laneBottom: number;
  trenchHalf: number;
  cellW: number;
  cellH: number;
  gridPad: number;
  gridGap: number;
  tileW: number;
  tileH: number;
}

export const BattleScreen: React.FC<BattleScreenProps> = ({
  profile,
  onFinishBattle,
  onRestartBattle,
  onExitToLobby,
  onStateAttrChange,
  demo,
}) => {
  const [internalBattle, setBattle] = useState<BattleState>(() => {
    if (demo?.battle) return demo.battle;
    const init = createInitialBattleState(undefined, {
      operatorAtkLevel: profile.operatorAtkLevel,
      operatorGoldLevel: profile.operatorGoldLevel,
    });
    return {
      ...init,
      speedMultiplier: getEffectiveBattleSpeed(profile),
    };
  });
  const battle = demo ? demo.battle : internalBattle;
  const battleRef = useRef<BattleState>(battle);
  if (demo) {
    battleRef.current = demo.battle;
  }

  const ownedSlimesRef = useRef(profile.ownedSlimes);
  ownedSlimesRef.current = profile.ownedSlimes;
  const settingsRef = useRef(profile.settings);
  settingsRef.current = profile.settings;
  const demoRef = useRef(demo);
  demoRef.current = demo;
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [bpSpeedNotice, setBpSpeedNotice] = useState<string | null>(null);
  const bpNoticeTimerRef = useRef<number | null>(null);
  const [showQuickGuide, setShowQuickGuide] = useState<boolean>(() => {
    if (demo || profile.totalBattles > 0 || typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('slime_defense_tutorial_seen') !== '1';
    } catch {
      return false;
    }
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const arenaBoxRef = useRef<HTMLDivElement | null>(null);
  const stoneWallRef = useRef<HTMLDivElement | null>(null);
  const gridBoxRef = useRef<HTMLDivElement | null>(null);
  const arenaMetricsRef = useRef<ArenaMetrics | null>(null);

  const [dragState, setDragState] = useState<DragSlimeState | null>(null);
  const dragStateRef = useRef<DragSlimeState | null>(null);
  const dragGhostRef = useRef<HTMLDivElement | null>(null);
  const dragRafRef = useRef<number>(0);
  const activeDragSourceRef = useRef<string | null>(null);
  const arenaSectionRef = useRef<HTMLElement | null>(null);
  const timerBoxRef = useRef<HTMLDivElement | null>(null);
  const timerTextRef = useRef<HTMLSpanElement | null>(null);
  const roundLeftTextRef = useRef<HTMLDivElement | null>(null);
  const goldTextRef = useRef<HTMLSpanElement | null>(null);
  const orichalcumTextRef = useRef<HTMLSpanElement | null>(null);
  const selectedKillsTextRef = useRef<HTMLSpanElement | null>(null);
  const bubbleWidthCacheRef = useRef<Map<string, number>>(new Map());
  const gridTileRefs = useRef<Array<HTMLButtonElement | null>>(new Array(GRID_ROWS * GRID_COLS).fill(null));
  const mineSlotRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const mineProgressRefs = useRef<Array<HTMLDivElement | null>>([]);
  const sellZoneRef = useRef<HTMLDivElement | null>(null);
  const sellLabelRef = useRef<HTMLSpanElement | null>(null);
  const dragBoundsRef = useRef<{
    gridRect: DOMRect | null;
    mines: Array<{ slotIndex: number; rect: DOMRect }>;
    sellRect: DOMRect | null;
  } | null>(null);
  const dragHoverRef = useRef<{
    tile: { row: number; col: number } | null;
    mine: number | null;
    sell: boolean;
  }>({ tile: null, mine: null, sell: false });
  const lastUiSnapshotRef = useRef({
    round: battle.round,
    hearts: battle.hearts,
    gridCount: battle.gridSlimes.length,
    maxSlimes: battle.maxSlimes,
    mineBubbleCount: 0,
    bonusOrichalcumEarned: battle.bonusOrichalcumEarned,
    canSummon:
      battle.gold >= SUMMON_COST && battle.gridSlimes.length < battle.maxSlimes && !battle.isGameOver,
    canUpgradeAtk: false,
    canUpgradeSpd: false,
    canUpgradeGold: false,
    canAffordAnyUpgrade: false,
    isTimerUrgent: false,
  });
  const suppressClickUntilRef = useRef<number>(0);

  const [mobileTabState, setMobileTab] = useState<MobileDockTab>('inspector');
  const [showInfoModal, setShowInfoModal] = useState(false);

  const mobileTab = demo ? demo.mobileTab : mobileTabState;
  const dragHoverTile = demo ? demo.dragHoverTile ?? null : null;
  const dragHoverMine = demo ? demo.dragHoverMine ?? null : null;
  const activeDragSourceId = demo ? demo.dragSourceId ?? null : dragState?.isDragging ? dragState.sourceId : null;
  activeDragSourceRef.current = activeDragSourceId;
  const isDraggingVisual = demo ? Boolean(demo.dragSourceId) : Boolean(dragState?.isDragging);
  const isCompactMobile = Boolean(demo?.compactMobileLayout);

  const runMetricsRef = useRef({
    summonsUsed: 0,
    mergesDone: 0,
    finalized: false,
  });

  useEffect(() => {
    if (demo) return;
    if (battle.isGameOver) {
      onStateAttrChange('gameover');
    } else if (battle.paused || showInfoModal) {
      onStateAttrChange('paused');
    } else {
      onStateAttrChange('playing');
    }
  }, [demo, battle.isGameOver, battle.paused, showInfoModal, onStateAttrChange]);

  useEffect(() => {
    if (demo) return;
    if (battle.isGameOver && !runMetricsRef.current.finalized) {
      runMetricsRef.current.finalized = true;
      soundFx.playGameOver();
      const cur = battleRef.current;
      const bonusOrichalcum = getBattleBonusOrichalcum(cur);
      onFinishBattle({
        roundsSurvived: cur.round,
        kills: cur.kills,
        orichalcumEarned: cur.orichalcumEarned + bonusOrichalcum,
        summonsUsed: Math.max(cur.summonedCount, runMetricsRef.current.summonsUsed),
        mergesDone: Math.max(cur.combinedCount, runMetricsRef.current.mergesDone),
      });
    }
  }, [demo, battle.isGameOver, onFinishBattle]);

  useEffect(() => {
    if (demo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (showInfoModal) {
          soundFx.playModalClose();
          setShowInfoModal(false);
          return;
        }
        if (!battleRef.current.isGameOver) {
          const cur = battleRef.current;
          const nextPaused = !cur.paused;
          soundFx.playPause(nextPaused);
          const next = { ...cur, paused: nextPaused };
          battleRef.current = next;
          setBattle(next);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (bpNoticeTimerRef.current !== null) {
        window.clearTimeout(bpNoticeTimerRef.current);
      }
    };
  }, [demo, showInfoModal]);

  const renderArenaCanvas = useCallback((state: BattleState) => {
    const canvas = canvasRef.current;
    const m = arenaMetricsRef.current;
    if (!canvas || !m) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const {
      w,
      h,
      dpr,
      borderInset,
      gridLeft,
      gridTop,
      gridWidth,
      gridHeight,
      gridRight,
      gridBottom,
      wallLeft,
      wallTop,
      wallRight,
      wallBottom,
      laneLeft,
      laneRight,
      laneTop,
      laneBottom,
      trenchHalf,
      cellW,
      cellH,
    } = m;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);

    // Pure piecewise-linear mapping from logical coordinates onto exact lane/grid pixels
    // (C1 rounded-box corner traversal is handled smoothly by clampEnemyToPerimeterLane)
    const toArenaPx = (lx: number, ly: number) => {
      const px =
        lx < 0
          ? gridLeft + (lx / TRACK_MIN_X) * (laneLeft - gridLeft)
          : lx > GRID_COLS
            ? gridRight + ((lx - GRID_COLS) / (TRACK_MAX_X - GRID_COLS)) * (laneRight - gridRight)
            : gridLeft + (lx / GRID_COLS) * gridWidth;

      const py =
        ly < 0
          ? gridTop + (ly / TRACK_MIN_Y) * (laneTop - gridTop)
          : ly > GRID_ROWS
            ? gridBottom + ((ly - GRID_ROWS) / (TRACK_MAX_Y - GRID_ROWS)) * (laneBottom - gridBottom)
            : gridTop + (ly / GRID_ROWS) * gridHeight;

      return { x: px, y: py };
    };

    const toTileCenterPx = (row: number, col: number) => ({
      x: m.gridLeft + m.gridPad + col * (m.tileW + m.gridGap) + m.tileW * 0.5,
      y: m.gridTop + m.gridPad + row * (m.tileH + m.gridGap) + m.tileH * 0.5,
    });

    // 0. Draw Shooting Range Radius Ring for the selected slime (thin white outline)
    if (demoRef.current || settingsRef.current.showRangeRing) {
      for (const gs of state.gridSlimes) {
        if (gs.id !== state.selectedSlimeId) continue;
        const slimeDef = SLIME_MAP[gs.slimeId];
        if (!slimeDef) continue;

        const rangeTiles = getEffectiveSlimeRange(slimeDef, gs.starLevel);
        const center = toTileCenterPx(gs.row, gs.col);
        const rxRange = rangeTiles * cellW;
        const ryRange = rangeTiles * cellH;

        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.ellipse(Math.round(center.x), Math.round(center.y), Math.round(rxRange), Math.round(ryRange), 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#67e8f9';
        ctx.globalAlpha = 0.82;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 0a. Draw ALL 14 Guardian Slimes directly on 60fps canvas (zero SVG/DOM composite stalls)
    for (const gs of state.gridSlimes) {
      const slimeDef = SLIME_MAP[gs.slimeId];
      if (!slimeDef) continue;
      const center = toTileCenterPx(gs.row, gs.col);
      drawGuardianSlimeOnCanvas(
        ctx,
        gs,
        slimeDef,
        center.x,
        center.y,
        m.tileW,
        m.tileH,
        state.elapsedSeconds,
        gs.id === activeDragSourceRef.current,
      );
    }

    // 0b. Draw lightweight 60fps muzzle pulse ring on shooting guardian slimes (zero DOM re-renders)
    for (const gs of state.gridSlimes) {
      if (gs.attackAnimTimer <= 0) continue;
      const slimeDef = SLIME_MAP[gs.slimeId];
      if (!slimeDef) continue;
      const t = Math.min(1, gs.attackAnimTimer / 0.18);
      const center = toTileCenterPx(gs.row, gs.col);
      const pulseR = Math.min(m.tileW, m.tileH) * (0.28 + (1 - t) * 0.22);
      ctx.save();
      ctx.globalAlpha = t * 0.65;
      ctx.strokeStyle = ELEMENT_META[slimeDef.element].projectileColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(center.x, center.y, pulseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 1. Draw Dark Slimes circling strictly inside the perimeter lane using uploaded spritesheets
    for (const enemy of state.enemies) {
      const lateralScale = enemy.x >= 0 && enemy.x <= GRID_COLS ? 0.25 : 0.5;
      const pos = toArenaPx(enemy.x, enemy.y + enemy.yOffset * lateralScale);
      const isBoss = isBossEnemyVariant(enemy.variant);
      const rawR =
        enemy.variant === 'boss_titan'
          ? Math.min(cellW, cellH) * 0.62
          : enemy.variant === 'boss_overlord'
            ? Math.min(cellW, cellH) * 0.6
            : isBoss
              ? Math.min(cellW, cellH) * 0.56
              : enemy.variant === 'berserker'
                ? Math.min(cellW, cellH) * 0.4
                : enemy.variant === 'armored'
                  ? Math.min(cellW, cellH) * 0.38
                  : enemy.variant === 'swarm'
                    ? Math.min(cellW, cellH) * 0.27
                    : enemy.variant === 'fast'
                      ? Math.min(cellW, cellH) * 0.31
                      : Math.min(cellW, cellH) * 0.34;
      const laneCapR = trenchHalf * (isBoss ? 0.92 : 0.78);
      const baseR = Math.max(10, Math.min(rawR, laneCapR));

      const { cx, cy } = clampEnemyToPerimeterLane(
        pos.x,
        pos.y,
        baseR,
        enemy.x,
        enemy.y,
        GRID_COLS,
        GRID_ROWS,
        {
          minX: borderInset,
          minY: borderInset,
          maxX: w - borderInset,
          maxY: h - borderInset,
          wallLeft,
          wallTop,
          wallRight,
          wallBottom,
        },
      );

      drawEnemySpriteOnCanvas(
        ctx,
        enemy.variant,
        cx,
        cy,
        baseR,
        state.elapsedSeconds,
        enemy.element,
        enemy.hp,
        enemy.maxHp,
        {
          pathDist: enemy.pathDist,
          frozen: enemy.freezeTimer > 0,
          burning: enemy.burnTimer > 0,
          shocked: enemy.shockTimer > 0,
          slowed: enemy.slowTimer > 0,
          hitFlashTimer: enemy.hitFlashTimer,
          showBossHpNumber: true,
          arenaTopY: borderInset,
        },
      );
    }

    const lowFx = !demoRef.current && settingsRef.current.lowFxMode;

    // 2. Draw Elemental Projectiles as crisp stepped pixel-art bolts
    if (state.projectiles.length > 0) {
      for (const proj of state.projectiles) {
        const p = toArenaPx(proj.x, proj.y);
        const px = Math.round(p.x);
        const py = Math.round(p.y);
        if (!lowFx) {
          ctx.globalAlpha = 0.32;
          ctx.fillStyle = proj.color;
          ctx.fillRect(px - 7, py - 5, 14, 10);
          ctx.fillRect(px - 5, py - 7, 10, 14);
          ctx.globalAlpha = 1;
        }
        // Dark pixel outline
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(px - 5, py - 3, 10, 6);
        ctx.fillRect(px - 3, py - 5, 6, 10);
        // Elemental pixel core
        ctx.fillStyle = proj.color;
        ctx.fillRect(px - 4, py - 2, 8, 4);
        ctx.fillRect(px - 2, py - 4, 4, 8);
        // Bright pixel highlight
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 2, py - 2, 3, 3);
      }
    }

    // 2b. Draw Chain Lightning Arcs (two-pass glow instead of shadowBlur)
    if (state.lightningArcs.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const arc of state.lightningArcs) {
        if (arc.points.length < 2) continue;
        const alpha = Math.max(0, Math.min(1, arc.ttl / arc.maxTtl));
        const pts = arc.points.map((pt) => toArenaPx(pt.x, pt.y));

        const traceBoltPath = () => {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) {
            const prevP = pts[i - 1];
            const curP = pts[i];
            const midX = (prevP.x + curP.x) * 0.5 + (i % 2 === 0 ? 7 : -7);
            const midY = (prevP.y + curP.y) * 0.5 + (i % 2 === 0 ? -6 : 6);
            ctx.lineTo(midX, midY);
            ctx.lineTo(curP.x, curP.y);
          }
        };

        if (!lowFx) {
          ctx.globalAlpha = alpha * 0.34;
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 7.5;
          traceBoltPath();
          ctx.stroke();
        }

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 4;
        traceBoltPath();
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        traceBoltPath();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Draw Floating Gold / Orichalcum / Fast-Clear / Penalty Bubbles clamped safely inside arena
    ctx.textAlign = 'center';
    const showCombatNumbers = Boolean(demoRef.current) || settingsRef.current.showDamageNumbers;
    for (const bub of state.floatingBubbles) {
      if (bub.x > GRID_COLS + 1.0) continue;
      const isBanner =
        bub.text.includes('CLEAR') ||
        bub.text.includes('ROUND') ||
        bub.text.includes('BOSS') ||
        bub.text.includes('TIME UP') ||
        bub.text.includes('LEAK');
      if (!isBanner && !showCombatNumbers) continue;
      const alpha = Math.max(0, Math.min(1, bub.ttl / bub.maxTtl));
      const rise = (1 - alpha) * (isBanner ? 18 : 22);
      const rawP = toArenaPx(bub.x, bub.y);

      ctx.save();
      const fontSpec = isBanner
        ? "700 15px 'Pixelify Sans', sans-serif"
        : "700 12px 'Pixelify Sans', sans-serif";
      ctx.font = fontSpec;
      const widthKey = `${isBanner ? 'B' : 'S'}:${bub.text}`;
      let tw = bubbleWidthCacheRef.current.get(widthKey);
      if (tw === undefined) {
        tw = ctx.measureText(bub.text).width;
        if (bubbleWidthCacheRef.current.size > 140) {
          bubbleWidthCacheRef.current.clear();
        }
        bubbleWidthCacheRef.current.set(widthKey, tw);
      }
      const padX = Math.min(w * 0.45, tw * 0.5 + 14);
      const bx = Math.max(padX, Math.min(w - padX, rawP.x));
      const by = Math.max(isBanner ? 26 : 20, Math.min(h - 10, rawP.y - rise));

      ctx.globalAlpha = alpha;
      if (isBanner) {
        const pillW = tw + 20;
        const pillH = 24;
        ctx.fillStyle = 'rgba(13, 8, 34, 0.86)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bx - pillW / 2, by - 17, pillW, pillH, 999);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3.5;
        ctx.strokeText(bub.text, bx, by);
      }
      ctx.fillStyle = bub.color;
      ctx.fillText(bub.text, bx, by);
      ctx.restore();
    }
  }, []);

  useEffect(() => {
    const rerender = () => renderArenaCanvas(battleRef.current);
    preloadAllEnemySpriteSheets(rerender);
    preloadAllGuardianSlimeSheets(rerender);
  }, [renderArenaCanvas]);

  useEffect(() => {
    const syncCanvasSize = () => {
      const box = arenaBoxRef.current;
      const gridEl = gridBoxRef.current;
      const stoneEl = stoneWallRef.current;
      const canvas = canvasRef.current;
      if (!box || !gridEl || !canvas) return;
      const arenaRect = box.getBoundingClientRect();
      if (arenaRect.width <= 0 || arenaRect.height <= 0) return;

      const stoneRect = stoneEl ? stoneEl.getBoundingClientRect() : gridEl.getBoundingClientRect();
      const gridRect = gridEl.getBoundingClientRect();

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.round(arenaRect.width * dpr));
      const targetH = Math.max(1, Math.round(arenaRect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = Math.max(1, arenaRect.width);
      const h = Math.max(1, arenaRect.height);
      const gridLeft = gridRect.left - arenaRect.left;
      const gridTop = gridRect.top - arenaRect.top;
      const gridWidth = Math.max(80, gridRect.width);
      const gridHeight = Math.max(60, gridRect.height);
      const wallLeft = stoneEl ? Math.max(8, stoneRect.left - arenaRect.left) : w * 0.2313;
      const wallTop = stoneEl ? Math.max(8, stoneRect.top - arenaRect.top) : h * 0.3156;
      const wallRight = stoneEl ? Math.min(w - 8, wallLeft + stoneRect.width) : w * 0.6005;
      const wallBottom = stoneEl ? Math.min(h - 8, wallTop + stoneRect.height) : h * 0.71;
      const borderInset = 2;

      const t0Rect = gridTileRefs.current[0]?.getBoundingClientRect();
      const t1Rect = gridTileRefs.current[1]?.getBoundingClientRect();
      const gridPad =
        t0Rect && t0Rect.width > 0 ? Math.max(0, t0Rect.left - gridRect.left) : 0;
      const gridGap =
        t0Rect && t1Rect && t1Rect.left > t0Rect.right
          ? Math.max(0, t1Rect.left - t0Rect.right)
          : 0;
      const tileW =
        t0Rect && t0Rect.width > 0
          ? t0Rect.width
          : Math.max(8, (gridWidth - gridPad * 2 - gridGap * (GRID_COLS - 1)) / GRID_COLS);
      const tileH =
        t0Rect && t0Rect.height > 0
          ? t0Rect.height
          : Math.max(8, (gridHeight - gridPad * 2 - gridGap * (GRID_ROWS - 1)) / GRID_ROWS);

      const laneLeft = w * 0.2015;
      const laneRight = w * 0.6296;
      const laneTop = h * 0.2644;
      const laneBottom = h * 0.7722;

      arenaMetricsRef.current = {
        w,
        h,
        dpr: canvas.width / w,
        borderInset,
        gridLeft,
        gridTop,
        gridWidth,
        gridHeight,
        gridRight: gridLeft + gridWidth,
        gridBottom: gridTop + gridHeight,
        wallLeft,
        wallTop,
        wallRight,
        wallBottom,
        laneLeft,
        laneRight,
        laneTop,
        laneBottom,
        trenchHalf: Math.max(
          10,
          Math.min(
            wallLeft - laneLeft,
            laneRight - wallRight,
            wallTop - laneTop,
            laneBottom - wallBottom,
          ) * 0.9,
        ),
        cellW: gridWidth / GRID_COLS,
        cellH: gridHeight / GRID_ROWS,
        gridPad,
        gridGap,
        tileW,
        tileH,
      };

      renderArenaCanvas(battleRef.current);
    };
    syncCanvasSize();
    const ro = new ResizeObserver(syncCanvasSize);
    if (arenaBoxRef.current) ro.observe(arenaBoxRef.current);
    if (stoneWallRef.current) ro.observe(stoneWallRef.current);
    if (gridBoxRef.current) ro.observe(gridBoxRef.current);
    window.addEventListener('resize', syncCanvasSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncCanvasSize);
    };
  }, [renderArenaCanvas]);

  useEffect(() => {
    renderArenaCanvas(battleRef.current);
  }, [renderArenaCanvas, battle.selectedSlimeId, battle.gridSlimes.length, demo?.battle]);

  const syncHudRefs = useCallback((state: BattleState) => {
    for (let i = 0; i < state.mineSlots.length; i++) {
      const barEl = mineProgressRefs.current[i];
      if (barEl) {
        const nextScale = `scaleX(${Math.max(0, Math.min(1, state.mineSlots[i].progress)).toFixed(3)})`;
        if (barEl.style.transform !== nextScale) {
          barEl.style.transform = nextScale;
        }
      }
    }

    const timerWhole = Math.max(0, Math.ceil(state.roundTimer));
    const remainingTotal = state.enemies.length + state.enemiesRemainingInWave;
    if (timerTextRef.current) {
      const nextText = `0:${String(timerWhole).padStart(2, '0')}`;
      if (timerTextRef.current.textContent !== nextText) {
        timerTextRef.current.textContent = nextText;
      }
    }
    if (timerBoxRef.current) {
      const urgentNow = timerWhole <= 8 && remainingTotal > 0;
      const isCurrentlyUrgent = timerBoxRef.current.dataset.urgent === '1';
      if (urgentNow !== isCurrentlyUrgent) {
        timerBoxRef.current.dataset.urgent = urgentNow ? '1' : '0';
        timerBoxRef.current.className = `px-2 py-1 rounded-xl text-xs sm:text-sm font-black tabular-nums min-w-[44px] text-center shrink-0 ${
          urgentNow ? 'bg-rose-500 text-white' : 'bg-slate-950/70 text-amber-300'
        }`;
      }
    }

    if (arenaSectionRef.current) {
      const enemyStr = String(state.enemies.length);
      if (arenaSectionRef.current.dataset.enemies !== enemyStr) {
        arenaSectionRef.current.dataset.enemies = enemyStr;
      }
    }

    if (roundLeftTextRef.current) {
      const leftStr = `${remainingTotal} Left`;
      if (roundLeftTextRef.current.textContent !== leftStr) {
        roundLeftTextRef.current.textContent = leftStr;
      }
    }

    if (goldTextRef.current) {
      const goldStr = String(state.gold);
      if (goldTextRef.current.textContent !== goldStr) {
        goldTextRef.current.textContent = goldStr;
      }
    }

    if (orichalcumTextRef.current) {
      const oriStr = String(state.orichalcumEarned);
      if (orichalcumTextRef.current.textContent !== oriStr) {
        orichalcumTextRef.current.textContent = oriStr;
      }
    }

    if (selectedKillsTextRef.current && state.selectedSlimeId) {
      let selectedKills = 0;
      for (let i = 0; i < state.gridSlimes.length; i++) {
        if (state.gridSlimes[i].id === state.selectedSlimeId) {
          selectedKills = state.gridSlimes[i].kills;
          break;
        }
      }
      const killsStr = `${selectedKills} Kills`;
      if (selectedKillsTextRef.current.textContent !== killsStr) {
        selectedKillsTextRef.current.textContent = killsStr;
      }
    }
  }, []);

  useLayoutEffect(() => {
    syncHudRefs(demo ? demo.battle : battleRef.current);
  });

  useEffect(() => {
    if (demo) {
      renderArenaCanvas(demo.battle);
      return;
    }
    if (showInfoModal || battle.paused || battle.isGameOver) {
      renderArenaCanvas(battleRef.current);
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;

      const { state: nextState, events } = stepBattleSimulation(
        battleRef.current,
        rawDt,
        ownedSlimesRef.current,
      );
      battleRef.current = nextState;

      if (events.shotElement) soundFx.playShoot(events.shotElement);
      if (events.effectTriggered) soundFx.playElementEffect(events.effectTriggered);
      if (events.enemiesKilled > 0) soundFx.playHit();
      if (events.bossSpawned) soundFx.playBossSpawn();
      if (events.bossDefeated) soundFx.playBossDefeated();
      if (events.mineBonusOrichalcum > 0) {
        soundFx.playWin();
      } else if (events.minePayouts > 0) {
        soundFx.playCoin();
      }
      if (events.heartsLost > 0) soundFx.playHurt();
      if (events.roundCleared && !events.gameOverTriggered) {
        soundFx.playRoundClear(events.fastCleared);
      }

      renderArenaCanvas(nextState);
      syncHudRefs(nextState);

      let mineBubbleCount = 0;
      for (let i = 0; i < nextState.floatingBubbles.length; i++) {
        if (nextState.floatingBubbles[i].x > GRID_COLS + 1.0) mineBubbleCount++;
      }

      const atkMax = isBattleUpgradeMaxed(nextState.upgrades.atkLevel);
      const spdMax = isBattleUpgradeMaxed(nextState.upgrades.spdLevel);
      const goldMax = isBattleUpgradeMaxed(nextState.upgrades.goldLevel);
      const atkCost = getBattleUpgradeCost(nextState.upgrades.atkLevel);
      const spdCost = getBattleUpgradeCost(nextState.upgrades.spdLevel);
      const goldCost = getBattleUpgradeCost(nextState.upgrades.goldLevel);
      const minUpCost = Math.min(
        atkMax ? Infinity : atkCost,
        spdMax ? Infinity : spdCost,
        goldMax ? Infinity : goldCost,
      );

      const canSummon =
        nextState.gold >= SUMMON_COST &&
        nextState.gridSlimes.length < nextState.maxSlimes &&
        !nextState.isGameOver;
      const canUpgradeAtk = !atkMax && nextState.gold >= atkCost;
      const canUpgradeSpd = !spdMax && nextState.gold >= spdCost;
      const canUpgradeGold = !goldMax && nextState.gold >= goldCost;
      const canAffordAnyUpgrade = nextState.gold >= minUpCost;
      const timerWhole = Math.max(0, Math.ceil(nextState.roundTimer));
      const remainingTotal = nextState.enemies.length + nextState.enemiesRemainingInWave;
      const isTimerUrgent = timerWhole <= 8 && remainingTotal > 0;

      const prevSnap = lastUiSnapshotRef.current;
      const structuralOrButtonChanged =
        nextState.round !== prevSnap.round ||
        nextState.hearts !== prevSnap.hearts ||
        nextState.gridSlimes.length !== prevSnap.gridCount ||
        nextState.maxSlimes !== prevSnap.maxSlimes ||
        mineBubbleCount !== prevSnap.mineBubbleCount ||
        nextState.bonusOrichalcumEarned !== prevSnap.bonusOrichalcumEarned ||
        canSummon !== prevSnap.canSummon ||
        canUpgradeAtk !== prevSnap.canUpgradeAtk ||
        canUpgradeSpd !== prevSnap.canUpgradeSpd ||
        canUpgradeGold !== prevSnap.canUpgradeGold ||
        canAffordAnyUpgrade !== prevSnap.canAffordAnyUpgrade ||
        isTimerUrgent !== prevSnap.isTimerUrgent;

      const criticalEvent =
        events.heartsLost > 0 ||
        events.roundCleared ||
        events.bossSpawned ||
        events.bossDefeated ||
        events.minePayouts > 0 ||
        events.mineBonusOrichalcum > 0 ||
        events.gameOverTriggered;

      const isDraggingNow = Boolean(dragStateRef.current?.isDragging);
      if (criticalEvent || (!isDraggingNow && structuralOrButtonChanged)) {
        lastUiSnapshotRef.current = {
          round: nextState.round,
          hearts: nextState.hearts,
          gridCount: nextState.gridSlimes.length,
          maxSlimes: nextState.maxSlimes,
          mineBubbleCount,
          bonusOrichalcumEarned: nextState.bonusOrichalcumEarned,
          canSummon,
          canUpgradeAtk,
          canUpgradeSpd,
          canUpgradeGold,
          canAffordAnyUpgrade,
          isTimerUrgent,
        };
        setBattle(nextState);
      }

      if (!nextState.paused && !nextState.isGameOver) {
        rafId = requestAnimationFrame(loop);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [demo, renderArenaCanvas, syncHudRefs, showInfoModal, battle.paused, battle.isGameOver]);

  const executeDropOnTile = useCallback((sourceId: string, row: number, col: number) => {
    const cur = battleRef.current;
    if (cur.isGameOver || cur.paused) return;
    const source = cur.gridSlimes.find((s) => s.id === sourceId);
    if (!source) return;

    const occupant = cur.gridSlimes.find((s) => s.row === row && s.col === col);
    if (occupant) {
      if (occupant.id === source.id) return;
      if (canMergeSlimes(source, occupant)) {
        const merged = mergeSlimes(cur, source.id, occupant.id);
        if (merged.merged) {
          if (merged.evolved) {
            soundFx.playMerge();
            runMetricsRef.current.mergesDone += 1;
          } else {
            soundFx.playStack();
          }
          battleRef.current = merged.state;
          setBattle(merged.state);
        }
      }
      return;
    }

    const moved = moveSlimeToEmptyTile(cur, source.id, row, col);
    if (moved !== cur) {
      soundFx.playMove();
    }
    battleRef.current = moved;
    setBattle(moved);
  }, []);

  const executeDropOnMineSlot = useCallback((sourceId: string, slotIndex: number) => {
    const cur = battleRef.current;
    if (cur.isGameOver || cur.paused) return;
    const assigned = assignSlimeToMine(cur, sourceId, slotIndex);
    if (assigned.assigned) {
      soundFx.playMineAssign();
      battleRef.current = assigned.state;
      setBattle(assigned.state);
    }
  }, []);

  const executeDropOnSell = useCallback((sourceId: string) => {
    const cur = battleRef.current;
    if (cur.isGameOver || cur.paused) return;
    const res = sellSlime(cur, sourceId);
    if (res.goldGained > 0) {
      soundFx.playSell();
      battleRef.current = res.state;
      setBattle(res.state);
    }
  }, []);

  useEffect(() => {
    if (demo || battle.paused || battle.isGameOver) return;

    const captureDragBounds = () => {
      const gridRect = gridBoxRef.current?.getBoundingClientRect() ?? null;
      const mines: Array<{ slotIndex: number; rect: DOMRect }> = [];
      for (let i = 0; i < mineSlotRefs.current.length; i++) {
        const el = mineSlotRefs.current[i];
        if (el) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            mines.push({ slotIndex: i, rect: r });
          }
        }
      }
      const sellRect = sellZoneRef.current?.getBoundingClientRect() ?? null;
      dragBoundsRef.current = { gridRect, mines, sellRect };
    };

    const findDropTarget = (clientX: number, clientY: number) => {
      const bounds = dragBoundsRef.current;
      let hoverTile: { row: number; col: number } | null = null;
      let hoverMine: number | null = null;
      let hoverSell = false;

      if (bounds) {
        const gr = bounds.gridRect;
        if (
          gr &&
          clientX >= gr.left &&
          clientX <= gr.right &&
          clientY >= gr.top &&
          clientY <= gr.bottom
        ) {
          const col = Math.min(
            GRID_COLS - 1,
            Math.max(0, Math.floor(((clientX - gr.left) / gr.width) * GRID_COLS)),
          );
          const row = Math.min(
            GRID_ROWS - 1,
            Math.max(0, Math.floor(((clientY - gr.top) / gr.height) * GRID_ROWS)),
          );
          hoverTile = { row, col };
        } else {
          for (let i = 0; i < bounds.mines.length; i++) {
            const mr = bounds.mines[i].rect;
            if (
              clientX >= mr.left &&
              clientX <= mr.right &&
              clientY >= mr.top &&
              clientY <= mr.bottom
            ) {
              hoverMine = bounds.mines[i].slotIndex;
              break;
            }
          }
          if (hoverMine === null && bounds.sellRect) {
            const sr = bounds.sellRect;
            if (
              clientX >= sr.left &&
              clientX <= sr.right &&
              clientY >= sr.top &&
              clientY <= sr.bottom
            ) {
              hoverSell = true;
            }
          }
        }
      }
      return { hoverTile, hoverMine, hoverSell };
    };

    const clearHoverDom = () => {
      const prev = dragHoverRef.current;
      if (prev.tile) {
        gridTileRefs.current[prev.tile.row * GRID_COLS + prev.tile.col]?.removeAttribute(
          'data-drag-hover',
        );
        prev.tile = null;
      }
      if (prev.mine !== null) {
        mineSlotRefs.current[prev.mine]?.removeAttribute('data-drag-hover');
        prev.mine = null;
      }
      if (prev.sell) {
        sellZoneRef.current?.removeAttribute('data-drag-hover');
        prev.sell = false;
      }
    };

    const applyDragFrame = () => {
      dragRafRef.current = 0;
      const prev = dragStateRef.current;
      if (!prev || !prev.isDragging) return;

      const cx = prev.currentX;
      const cy = prev.currentY;
      if (dragGhostRef.current) {
        dragGhostRef.current.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
      }

      const { hoverTile, hoverMine, hoverSell } = findDropTarget(cx, cy);
      const prevHover = dragHoverRef.current;

      if (
        prevHover.tile?.row !== hoverTile?.row ||
        prevHover.tile?.col !== hoverTile?.col
      ) {
        if (prevHover.tile) {
          gridTileRefs.current[
            prevHover.tile.row * GRID_COLS + prevHover.tile.col
          ]?.removeAttribute('data-drag-hover');
        }
        if (hoverTile) {
          const curGrid = battleRef.current.gridSlimes;
          let occupant: GridSlimeInstance | undefined;
          let sourceObj: GridSlimeInstance | undefined;
          for (let i = 0; i < curGrid.length; i++) {
            const gs = curGrid[i];
            if (gs.id === prev.sourceId) sourceObj = gs;
            if (gs.row === hoverTile.row && gs.col === hoverTile.col) occupant = gs;
          }
          const tileEl = gridTileRefs.current[hoverTile.row * GRID_COLS + hoverTile.col];
          if (tileEl) {
            if (!occupant) {
              tileEl.setAttribute('data-drag-hover', 'empty');
            } else if (sourceObj && canMergeSlimes(sourceObj, occupant)) {
              tileEl.setAttribute('data-drag-hover', 'merge');
            }
          }
        }
        prevHover.tile = hoverTile;
      }

      if (prevHover.mine !== hoverMine) {
        if (prevHover.mine !== null) {
          mineSlotRefs.current[prevHover.mine]?.removeAttribute('data-drag-hover');
        }
        if (hoverMine !== null) {
          const slot = battleRef.current.mineSlots[hoverMine];
          if (slot && slot.unlocked && !slot.assignedSlimeId) {
            mineSlotRefs.current[hoverMine]?.setAttribute('data-drag-hover', 'mine');
          }
        }
        prevHover.mine = hoverMine;
      }

      if (prevHover.sell !== hoverSell) {
        if (hoverSell) {
          sellZoneRef.current?.setAttribute('data-drag-hover', 'sell');
          if (sellLabelRef.current) {
            sellLabelRef.current.textContent = `DROP +${getSellValue(prev.starLevel, prev.stackCount)}G`;
          }
        } else {
          sellZoneRef.current?.removeAttribute('data-drag-hover');
          if (sellLabelRef.current) {
            sellLabelRef.current.textContent = `SELL +${getSellValue(prev.starLevel, prev.stackCount)}G`;
          }
        }
        prevHover.sell = hoverSell;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const prev = dragStateRef.current;
      if (!prev) return;
      prev.currentX = e.clientX;
      prev.currentY = e.clientY;

      if (!prev.isDragging) {
        const dist = Math.hypot(e.clientX - prev.startX, e.clientY - prev.startY);
        if (dist <= 8) return;
        prev.isDragging = true;
        activeDragSourceRef.current = prev.sourceId;
        captureDragBounds();
        setDragState({ ...prev });
      }

      if (!dragRafRef.current) {
        dragRafRef.current = requestAnimationFrame(applyDragFrame);
      }
    };

    const finishDrag = (e: PointerEvent, cancelled: boolean) => {
      const curDrag = dragStateRef.current;
      if (!curDrag) return;
      dragStateRef.current = null;
      activeDragSourceRef.current = null;
      if (dragRafRef.current) {
        cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = 0;
      }
      const dropTargets = curDrag.isDragging && !cancelled ? findDropTarget(e.clientX, e.clientY) : null;
      dragBoundsRef.current = null;
      clearHoverDom();
      if (curDrag.isDragging) {
        setDragState(null);
      }
      if (!curDrag.isDragging || cancelled || !dropTargets) return;

      suppressClickUntilRef.current = performance.now() + 200;
      const { hoverTile, hoverMine, hoverSell } = dropTargets;
      if (hoverTile) {
        executeDropOnTile(curDrag.sourceId, hoverTile.row, hoverTile.col);
      } else if (hoverMine !== null) {
        executeDropOnMineSlot(curDrag.sourceId, hoverMine);
      } else if (hoverSell) {
        executeDropOnSell(curDrag.sourceId);
      } else {
        // Flush any HUD counters deferred during drag
        setBattle(battleRef.current);
      }
    };

    const onPointerUp = (e: PointerEvent) => finishDrag(e, false);
    const onPointerCancel = (e: PointerEvent) => finishDrag(e, true);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    return () => {
      if (dragRafRef.current) {
        cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = 0;
      }
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [demo, battle.paused, battle.isGameOver, executeDropOnTile, executeDropOnMineSlot, executeDropOnSell]);

  const handleTilePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    occupant?: GridSlimeInstance,
  ) => {
    if (!occupant || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const cur = battleRef.current;
    if (cur.isGameOver || cur.paused) return;

    dragStateRef.current = {
      sourceId: occupant.id,
      slimeId: occupant.slimeId,
      starLevel: occupant.starLevel,
      stackCount: occupant.stackCount ?? 1,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      isDragging: false,
    };
  };

  const handleSummon = () => {
    const deckIds = (profile.equippedDeckIds ?? [])
      .filter((id) => Boolean(profile.ownedSlimes[id]))
      .slice(0, 3);
    const summonPool =
      deckIds.length > 0 ? deckIds : Object.keys(profile.ownedSlimes).slice(0, 3);
    const res = summonRandomSlime(battleRef.current, summonPool);
    if (res.summoned) {
      soundFx.playSummon();
      runMetricsRef.current.summonsUsed += 1;
      battleRef.current = res.state;
      setBattle(res.state);
    } else {
      soundFx.playError();
    }
  };

  const handleTileClick = (_row: number, _col: number, occupant?: GridSlimeInstance) => {
    if (performance.now() < suppressClickUntilRef.current) return;
    const cur = battleRef.current;
    if (cur.isGameOver || cur.paused) return;

    // Tap only selects/inspects a slime (or clears selection); moving & merging require slide/drag
    const nextSelectedId = occupant
      ? cur.selectedSlimeId === occupant.id
        ? null
        : occupant.id
      : null;

    if (nextSelectedId !== cur.selectedSlimeId) {
      if (nextSelectedId) {
        soundFx.playSelect();
      } else {
        soundFx.playClick();
      }
      const nextState = { ...cur, selectedSlimeId: nextSelectedId };
      battleRef.current = nextState;
      setBattle(nextState);
    }
  };

  const handleUpgrade = (kind: 'atk' | 'spd' | 'gold') => {
    const res = purchaseBattleUpgrade(battleRef.current, kind);
    if (res.upgraded) {
      soundFx.playUpgrade();
      battleRef.current = res.state;
      setBattle(res.state);
    } else {
      soundFx.playError();
    }
  };

  const handleMineSlotClick = (slotIndex: number) => {
    const cur = battleRef.current;
    const slot = cur.mineSlots[slotIndex];
    if (!slot || slot.unlocked) return;

    const unlocked = unlockMineSlot(cur, slotIndex);
    if (unlocked.unlocked) {
      soundFx.playUnlock();
      battleRef.current = unlocked.state;
      setBattle(unlocked.state);
    } else {
      soundFx.playError();
    }
  };

  const handlePlayAgain = () => {
    if (!onRestartBattle()) {
      soundFx.playError();
      return;
    }
    soundFx.playSummon();
    runMetricsRef.current = { summonsUsed: 0, mergesDone: 0, finalized: false };
    setShowLeaveConfirm(false);
    const baseFresh = createInitialBattleState(undefined, {
      operatorAtkLevel: profile.operatorAtkLevel,
      operatorGoldLevel: profile.operatorGoldLevel,
    });
    const fresh: BattleState = {
      ...baseFresh,
      speedMultiplier: getEffectiveBattleSpeed(profile),
    };
    battleRef.current = fresh;
    setBattle(fresh);
  };

  const handleConfirmLeaveMidRun = () => {
    if (!runMetricsRef.current.finalized) {
      runMetricsRef.current.finalized = true;
      const cur = battleRef.current;
      const bonusOrichalcum = getBattleBonusOrichalcum(cur);
      onFinishBattle({
        roundsSurvived: cur.round,
        kills: cur.kills,
        orichalcumEarned: cur.orichalcumEarned + bonusOrichalcum,
        summonsUsed: Math.max(cur.summonedCount, runMetricsRef.current.summonsUsed),
        mergesDone: Math.max(cur.combinedCount, runMetricsRef.current.mergesDone),
      });
    }
    soundFx.playClick();
    setShowLeaveConfirm(false);
    onExitToLobby();
  };

  const selectedSlime = battle.gridSlimes.find((s) => s.id === battle.selectedSlimeId) ?? null;
  const selectedDef = selectedSlime ? SLIME_MAP[selectedSlime.slimeId] : null;
  const selectedStats =
    selectedSlime && selectedDef
      ? getEffectiveSlimeStats(
          selectedDef,
          selectedSlime.starLevel,
          profile.ownedSlimes[selectedSlime.slimeId],
          battle.upgrades,
          selectedSlime.stackCount ?? 1,
          battle.operatorAtkBonusPct,
        )
      : null;

  const mineFloatingBubbles = battle.floatingBubbles.filter((b) => b.x > GRID_COLS + 1.0);
  const activeMonsterCount = battle.enemies.length;
  const isBossRound = battle.round % 10 === 0;
  const nextBossRound = Math.ceil(battle.round / 10) * 10;
  const remainingTotal = activeMonsterCount + battle.enemiesRemainingInWave;

  const timerWhole = Math.max(0, Math.ceil(battle.roundTimer));
  const timerFormatted = `0:${String(timerWhole).padStart(2, '0')}`;
  const isTimerUrgent = timerWhole <= 8 && remainingTotal > 0;

  const atkMaxed = isBattleUpgradeMaxed(battle.upgrades.atkLevel);
  const spdMaxed = isBattleUpgradeMaxed(battle.upgrades.spdLevel);
  const goldMaxed = isBattleUpgradeMaxed(battle.upgrades.goldLevel);
  const atkUpgradeCost = getBattleUpgradeCost(battle.upgrades.atkLevel);
  const spdUpgradeCost = getBattleUpgradeCost(battle.upgrades.spdLevel);
  const goldUpgradeCost = getBattleUpgradeCost(battle.upgrades.goldLevel);
  const minUpgradeCost = Math.min(
    atkMaxed ? Infinity : atkUpgradeCost,
    spdMaxed ? Infinity : spdUpgradeCost,
    goldMaxed ? Infinity : goldUpgradeCost,
  );

  // Shared sub-panels rendered in desktop drawer or mobile active tab (always fits without scroll)
  const inspectorCard = (
    <div className="lobby-hud-panel h-full rounded-md p-2 flex flex-col justify-between gap-1 overflow-hidden">
      <div className="flex items-center justify-between gap-2 h-4 shrink-0">
        <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300 truncate">
          Selected Guardian
        </span>
        {selectedSlime ? (
          <span
            ref={selectedKillsTextRef}
            className="text-[10px] font-black text-amber-300 tabular-nums whitespace-nowrap text-right"
          >
            {selectedSlime.kills} Kills
          </span>
        ) : (
          <span className="text-[10px] font-bold text-indigo-200/70 tabular-nums whitespace-nowrap text-right">
            Squad {battle.gridSlimes.length}/{battle.maxSlimes}
          </span>
        )}
      </div>

      {selectedSlime && selectedDef && selectedStats ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-1">
          <div className="flex items-center gap-2 min-w-0 shrink-0">
            <div className="w-10 h-10 rounded-md bg-[#0b1026] border border-indigo-300/40 flex items-center justify-center shrink-0">
              <SlimeSprite
                slime={selectedDef}
                size={34}
                starLevel={selectedSlime.starLevel}
                stackCount={selectedSlime.stackCount ?? 1}
                glow
                staticMode
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display text-sm font-bold text-white leading-tight truncate">
                {selectedDef.name}
              </div>
              <div className="text-[10px] font-bold flex items-center gap-1 whitespace-nowrap overflow-hidden">
                <span className={ELEMENT_META[selectedDef.element].textClass}>
                  {ELEMENT_META[selectedDef.element].label}
                </span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-amber-300 tabular-nums">{selectedSlime.starLevel}★</span>
                {selectedSlime.starLevel < 5 && (
                  <>
                    <span aria-hidden="true" className="text-slate-500">·</span>
                    <span className="text-sky-300 tabular-nums">
                      {selectedSlime.stackCount ?? 1}/3
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 text-center bg-[#0b1026]/85 rounded-md py-1 px-1.5 border border-indigo-500/20 shrink-0">
            <div className="min-w-0">
              <div className="text-[8px] font-bold text-indigo-300 leading-none">ATK</div>
              <div className="text-xs font-black text-rose-300 tabular-nums truncate mt-0.5">
                {selectedStats.atk}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[8px] font-bold text-indigo-300 leading-none">SPD</div>
              <div className="text-xs font-black text-teal-300 tabular-nums truncate mt-0.5">
                {selectedStats.spd}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[8px] font-bold text-indigo-300 leading-none">RNG</div>
              <div className="text-xs font-black text-sky-300 tabular-nums truncate mt-0.5">
                {selectedStats.range.toFixed(1)}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[8px] font-bold text-indigo-300 leading-none">CRIT</div>
              <div className="text-xs font-black text-amber-300 tabular-nums truncate mt-0.5">
                {selectedStats.critChance}%
              </div>
            </div>
          </div>

          {(() => {
            const fx = getEffectiveSlimeEffect(selectedDef, selectedSlime.starLevel);
            if (fx.type === 'none') {
              return (
                <div className="rounded-md bg-[#0b1026]/85 border border-emerald-400/30 px-2 py-1 text-[10px] font-bold text-emerald-200 shrink-0">
                  <div className="truncate">Plain Attacker</div>
                </div>
              );
            }
            const label =
              fx.type === 'chain_lightning'
                ? `Chain (${fx.targets} foes)`
                : fx.type === 'burn'
                  ? 'Fire Burn'
                  : fx.type === 'poison'
                    ? 'Nature Poison'
                    : 'Ice Freeze';
            const tone =
              fx.type === 'chain_lightning'
                ? 'border-amber-300/40 text-amber-200'
                : fx.type === 'burn'
                  ? 'border-rose-400/40 text-rose-200'
                  : fx.type === 'poison'
                    ? 'border-emerald-400/40 text-emerald-200'
                    : 'border-cyan-400/40 text-cyan-200';
            return (
              <div className={`rounded-md bg-[#0b1026]/85 border px-2 py-1 text-[10px] shrink-0 ${tone}`}>
                <div className="font-black flex items-center justify-between gap-2 whitespace-nowrap">
                  <span className="truncate">{label}</span>
                  <span className="tabular-nums shrink-0">
                    {fx.chancePct}% · {fx.durationSec}s
                  </span>
                </div>
              </div>
            );
          })()}
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-center gap-1.5">
          <div className="flex items-center gap-2 rounded-md bg-[#0b1026]/85 border border-indigo-400/25 px-2 py-2">
            <div className="w-10 h-10 rounded bg-[#141d3f] border border-indigo-400/30 flex items-center justify-center shrink-0">
              <SlimeSprite slime={SLIME_MAP.frost_blossom} size={30} staticMode />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold text-indigo-100 leading-tight">
                Tap any Guardian
              </div>
              <div className="text-[9px] font-semibold text-slate-400 leading-snug mt-0.5">
                Inspect stats, or drag to Merge / Mine / Sell.
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 text-center bg-[#0b1026]/85 rounded-md p-1.5 border border-indigo-500/20 shrink-0">
            <div>
              <div className="text-[8px] font-bold text-slate-400">ATK</div>
              <div className="text-[11px] font-black text-rose-300 tabular-nums">
                {atkMaxed ? 'MAX' : `Lv.${getBattleUpgradePurchasedLevel(battle.upgrades.atkLevel)}`}
              </div>
            </div>
            <div>
              <div className="text-[8px] font-bold text-slate-400">SPD</div>
              <div className="text-[11px] font-black text-sky-300 tabular-nums">
                {spdMaxed ? 'MAX' : `Lv.${getBattleUpgradePurchasedLevel(battle.upgrades.spdLevel)}`}
              </div>
            </div>
            <div>
              <div className="text-[8px] font-bold text-slate-400">GOLD</div>
              <div className="text-[11px] font-black text-amber-300 tabular-nums">
                {goldMaxed ? 'MAX' : `Lv.${getBattleUpgradePurchasedLevel(battle.upgrades.goldLevel)}`}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const forgeCard = (
    <div className="lobby-hud-panel h-full rounded-md p-2 flex flex-col justify-between gap-1 overflow-hidden">
      <div className="flex items-center justify-between gap-2 h-4 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Swords className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <h2 className="font-display text-xs font-bold text-amber-200 tracking-wide truncate">
            Citadel Forge
          </h2>
        </div>
        <span className="text-[10px] font-black text-indigo-200/75 tabular-nums whitespace-nowrap shrink-0">
          Max Lv.{BATTLE_UPGRADE_MAX_LEVEL}
        </span>
      </div>

      <div className="flex-1 min-h-0 flex flex-col justify-between gap-1">
        <button
          type="button"
          data-promo-target="battle-upgrade-atk"
          onClick={() => handleUpgrade('atk')}
          disabled={atkMaxed || battle.gold < atkUpgradeCost}
          aria-label={
            atkMaxed
              ? 'Attack Power Maxed'
              : `Upgrade Attack Power to Level ${battle.upgrades.atkLevel} for ${atkUpgradeCost} Gold`
          }
          className={`lobby-cmd-btn flex-1 min-h-0 flex flex-row items-center justify-between gap-1.5 px-2 py-1 rounded-md bg-rose-600/25 hover:bg-rose-500/35 border border-rose-400/55 disabled:opacity-55 disabled:saturate-50 cursor-pointer disabled:cursor-not-allowed transition min-w-0 ${
            demo?.promoUpgradePress === 'atk' ? 'scale-95 ring-2 ring-white brightness-125' : ''
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="w-5 h-5 rounded bg-rose-500 border border-[#090d1e] flex items-center justify-center shadow shrink-0">
              <ArrowUp className="w-3 h-3 text-white stroke-[3]" />
            </div>
            <div className="text-left min-w-0">
              <div className="text-[11px] font-black text-white leading-none whitespace-nowrap">
                ATK Power
              </div>
              <div className="text-[9px] font-semibold text-rose-200/85 mt-0.5 whitespace-nowrap leading-none">
                +{UPGRADE_ATK_PCT_PER_LV}% Squad DMG
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center gap-1 shrink-0 whitespace-nowrap">
            <span className="px-1.5 py-0.5 rounded bg-slate-950/85 text-[9px] font-black text-emerald-300 tabular-nums text-center">
              Lv.{getBattleUpgradePurchasedLevel(battle.upgrades.atkLevel)}
            </span>
            <span
              className={`px-1.5 py-0.5 rounded text-[9px] font-black tabular-nums border text-center ${
                atkMaxed
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                  : battle.gold >= atkUpgradeCost
                    ? 'bg-amber-400/20 text-amber-300 border-amber-400/45'
                    : 'bg-slate-950/85 text-slate-400 border-slate-700/60'
              }`}
            >
              {atkMaxed ? 'MAX' : `${atkUpgradeCost}G`}
            </span>
          </div>
        </button>

        <button
          type="button"
          data-promo-target="battle-upgrade-spd"
          onClick={() => handleUpgrade('spd')}
          disabled={spdMaxed || battle.gold < spdUpgradeCost}
          aria-label={
            spdMaxed
              ? 'Attack Speed Maxed'
              : `Upgrade Attack Speed to Level ${battle.upgrades.spdLevel} for ${spdUpgradeCost} Gold`
          }
          className={`lobby-cmd-btn flex-1 min-h-0 flex flex-row items-center justify-between gap-1.5 px-2 py-1 rounded-md bg-teal-600/25 hover:bg-teal-500/35 border border-teal-400/55 disabled:opacity-55 disabled:saturate-50 cursor-pointer disabled:cursor-not-allowed transition min-w-0 ${
            demo?.promoUpgradePress === 'spd' ? 'scale-95 ring-2 ring-white brightness-125' : ''
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="w-5 h-5 rounded bg-teal-500 border border-[#090d1e] flex items-center justify-center shadow shrink-0">
              <ArrowUp className="w-3 h-3 text-white stroke-[3]" />
            </div>
            <div className="text-left min-w-0">
              <div className="text-[11px] font-black text-white leading-none whitespace-nowrap">
                ATK Speed
              </div>
              <div className="text-[9px] font-semibold text-teal-200/85 mt-0.5 whitespace-nowrap leading-none">
                +{UPGRADE_SPD_PCT_PER_LV}% Fire Rate
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center gap-1 shrink-0 whitespace-nowrap">
            <span className="px-1.5 py-0.5 rounded bg-slate-950/85 text-[9px] font-black text-emerald-300 tabular-nums text-center">
              Lv.{getBattleUpgradePurchasedLevel(battle.upgrades.spdLevel)}
            </span>
            <span
              className={`px-1.5 py-0.5 rounded text-[9px] font-black tabular-nums border text-center ${
                spdMaxed
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                  : battle.gold >= spdUpgradeCost
                    ? 'bg-amber-400/20 text-amber-300 border-amber-400/45'
                    : 'bg-slate-950/85 text-slate-400 border-slate-700/60'
              }`}
            >
              {spdMaxed ? 'MAX' : `${spdUpgradeCost}G`}
            </span>
          </div>
        </button>

        <button
          type="button"
          data-promo-target="battle-upgrade-gold"
          onClick={() => handleUpgrade('gold')}
          disabled={goldMaxed || battle.gold < goldUpgradeCost}
          aria-label={
            goldMaxed
              ? 'Gold Rush Maxed'
              : `Upgrade Gold Gain to Level ${battle.upgrades.goldLevel} for ${goldUpgradeCost} Gold`
          }
          className={`lobby-cmd-btn flex-1 min-h-0 flex flex-row items-center justify-between gap-1.5 px-2 py-1 rounded-md bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/60 disabled:opacity-55 disabled:saturate-50 cursor-pointer disabled:cursor-not-allowed transition min-w-0 ${
            demo?.promoUpgradePress === 'gold' ? 'scale-95 ring-2 ring-white brightness-125' : ''
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="w-5 h-5 rounded bg-amber-400 border border-[#090d1e] flex items-center justify-center shadow shrink-0">
              <ArrowUp className="w-3 h-3 text-amber-950 stroke-[3]" />
            </div>
            <div className="text-left min-w-0">
              <div className="text-[11px] font-black text-white leading-none whitespace-nowrap">
                Gold Rush
              </div>
              <div className="text-[9px] font-semibold text-amber-200/85 mt-0.5 whitespace-nowrap leading-none">
                +{UPGRADE_GOLD_PCT_PER_LV}% Gold &amp; Mine
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center gap-1 shrink-0 whitespace-nowrap">
            <span className="px-1.5 py-0.5 rounded bg-slate-950/85 text-[9px] font-black text-emerald-300 tabular-nums text-center">
              Lv.{getBattleUpgradePurchasedLevel(battle.upgrades.goldLevel)}
            </span>
            <span
              className={`px-1.5 py-0.5 rounded text-[9px] font-black tabular-nums border text-center ${
                goldMaxed
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                  : battle.gold >= goldUpgradeCost
                    ? 'bg-amber-400/20 text-amber-300 border-amber-400/45'
                    : 'bg-slate-950/85 text-slate-400 border-slate-700/60'
              }`}
            >
              {goldMaxed ? 'MAX' : `${goldUpgradeCost}G`}
            </span>
          </div>
        </button>
      </div>
    </div>
  );

  const activeMineGoldPerCycle = battle.mineSlots.reduce(
    (sum, s) => sum + (s.assignedSlimeId ? MINE_STATS_BY_STAR[s.assignedStarLevel].payoutAmount : 0),
    0,
  );

  const mineCard = (
    <div className="lobby-hud-panel h-full lg:h-[106px] mobile-landscape:h-auto relative rounded-md p-2 sm:p-2.5 flex flex-col justify-between gap-1.5">
      <div className="flex items-center justify-between gap-1.5 h-4 shrink-0">
        <div className="flex items-center gap-1 min-w-0">
          <Pickaxe className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <h2 className="font-display text-xs font-bold text-indigo-100 tracking-wide truncate">
            Gold Mine
          </h2>
        </div>
        <div className="text-[10px] font-bold text-amber-300 flex items-center gap-1 whitespace-nowrap shrink-0">
          {battle.bonusOrichalcumEarned > 0 && (
            <span className="px-1 py-0.5 rounded bg-purple-500/25 border border-purple-300/50 text-purple-200 text-[9px] font-black tabular-nums">
              +{battle.bonusOrichalcumEarned} Crystal
            </span>
          )}
          <span className="tabular-nums">
            {isDraggingVisual
              ? 'Drop here'
              : activeMineGoldPerCycle > 0
                ? `+${activeMineGoldPerCycle}G/cyc`
                : '0G/cyc'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-1 my-auto">
        {battle.mineSlots.map((slot) => {
          const minerDef = slot.assignedSlimeId ? SLIME_MAP[slot.assignedSlimeId] : null;
          return (
            <button
              key={slot.slotIndex}
              ref={(el) => {
                mineSlotRefs.current[slot.slotIndex] = el;
              }}
              type="button"
              data-mine-slot={slot.slotIndex}
              onClick={() => handleMineSlotClick(slot.slotIndex)}
              aria-label={
                !slot.unlocked
                  ? `Unlock Mine Slot ${slot.slotIndex + 1} for ${slot.unlockCost} Gold`
                  : minerDef
                    ? `Mine Slot ${slot.slotIndex + 1} with ${minerDef.name}`
                    : `Slide a slime here to Mine Slot ${slot.slotIndex + 1}`
              }
              className={`relative h-12 ${isCompactMobile ? '' : 'lg:h-12 mobile-landscape:h-10'} rounded-md border flex flex-col items-center justify-center p-0.5 transition cursor-pointer ${
                dragHoverMine === slot.slotIndex && slot.unlocked && !minerDef
                  ? 'bg-amber-500/35 border-amber-300 ring-2 ring-amber-300'
                  : demo?.promoMineSlotPress === slot.slotIndex
                    ? 'scale-95 ring-2 ring-white bg-amber-500/35 border-amber-300'
                    : !slot.unlocked
                      ? 'bg-slate-950/80 border-slate-700 hover:border-amber-400/70'
                      : minerDef
                        ? 'bg-amber-950/45 border-amber-400/65'
                        : 'bg-[#170f38] border-indigo-400/45 hover:border-amber-300'
              }`}
            >
              {!slot.unlocked ? (
                <>
                  <Lock className="w-3.5 h-3.5 mobile-landscape:w-3 mobile-landscape:h-3 text-amber-300" />
                  <span className="text-[10px] mobile-landscape:text-[9px] font-black text-amber-200 tabular-nums mt-0.5 leading-none">
                    {slot.unlockCost}G
                  </span>
                </>
              ) : minerDef ? (
                <>
                  <SlimeSprite
                    slime={minerDef}
                    size={22}
                    visualTier={slot.assignedStarLevel}
                    glow
                    staticMode
                  />
                  <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden mt-0.5">
                    <div
                      ref={(el) => {
                        mineProgressRefs.current[slot.slotIndex] = el;
                      }}
                      className="w-full h-full bg-amber-400 origin-left will-change-transform"
                      style={{ transform: `scaleX(${Math.max(0, Math.min(1, slot.progress)).toFixed(3)})` }}
                    />
                  </div>
                </>
              ) : (
                <span className="text-[10px] mobile-landscape:text-[9px] font-extrabold text-indigo-200">+Mine</span>
              )}
            </button>
          );
        })}
      </div>

      <div className={`${isCompactMobile ? 'text-[10px]' : 'lg:hidden mobile-landscape:hidden text-[11px]'} font-semibold text-indigo-200/75 text-center`}>
        Unlock bays here, then slide any guardian slime onto an open crystal bay to earn gold.
      </div>

      <div className="pointer-events-none absolute inset-x-0 -top-3 flex justify-center gap-2">
        {mineFloatingBubbles.slice(-3).map((b) => (
          <span
            key={b.id}
            className="px-2 py-0.5 rounded-full bg-amber-400 text-amber-950 text-xs font-black shadow-md animate-float-bubble"
          >
            {b.text}
          </span>
        ))}
      </div>
    </div>
  );

  const arenaStageContent = (
    <div
      ref={arenaBoxRef}
      className={
        isCompactMobile
          ? 'arena-aspect-box relative overflow-hidden rounded-lg bg-[#2f4520] border-2 border-[#090d1e] shadow-[0_4px_0_#050814]'
          : 'relative shrink-0 -translate-x-[7.5%]'
      }
      style={
        isCompactMobile
          ? undefined
          : {
              width: 'min(calc(100cqw / 0.57), calc(100cqh * 2.65))',
              minWidth: '108%',
              aspectRatio: '1747 / 900',
            }
      }
    >
      {/* Full Uncropped Pixel-Art Castle Bastion & Cobblestone Loop Map (1747x900) */}
      <img
        src={battleMapUrl}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0 [image-rendering:pixelated]"
      />

      {/* Outer Gold Wall Measurement Frame (matches map.png wall bounds) */}
      <div
        ref={stoneWallRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-[31.56%] bottom-[29.00%] left-[23.13%] right-[39.95%] z-[1]"
      />

      {/* Inner 8x4 Interactive Hit-Target Grid (aligned directly to stone tiles in map.png) */}
      <div
        ref={gridBoxRef}
        className="absolute top-[33.33%] bottom-[32.44%] left-[24.04%] right-[40.87%] z-[2] grid grid-cols-8 grid-rows-4 gap-0 p-0"
        role="grid"
        aria-label="8 by 4 Guardian Slime Grid"
      >
        {(() => {
          const gridLookup: Array<GridSlimeInstance | undefined> = new Array(
            GRID_ROWS * GRID_COLS,
          );
          let dragSourceObj: GridSlimeInstance | null = null;
          for (const gs of battle.gridSlimes) {
            gridLookup[gs.row * GRID_COLS + gs.col] = gs;
            if (isDraggingVisual && gs.id === activeDragSourceId) {
              dragSourceObj = gs;
            }
          }
          return Array.from({ length: GRID_ROWS }).map((_, r) =>
            Array.from({ length: GRID_COLS }).map((__, c) => {
              const occupant = gridLookup[r * GRID_COLS + c];
              const isSelected = occupant && occupant.id === battle.selectedSlimeId;
              const isMergeCandidate =
                occupant && dragSourceObj ? canMergeSlimes(dragSourceObj, occupant) : false;
              const isHoveredTile =
                isDraggingVisual &&
                dragHoverTile?.row === r &&
                dragHoverTile?.col === c;
              const isDraggedSource =
                isDraggingVisual && occupant?.id === activeDragSourceId;
              const slimeDef = occupant ? SLIME_MAP[occupant.slimeId] : null;

              return (
                <button
                  key={`${r}-${c}`}
                  ref={(el) => {
                    gridTileRefs.current[r * GRID_COLS + c] = el;
                  }}
                  type="button"
                  draggable={false}
                  onDragStart={(e) => e.preventDefault()}
                  data-grid-row={r}
                  data-grid-col={c}
                  onPointerDown={(e) => handleTilePointerDown(e, occupant)}
                  onClick={() => handleTileClick(r, c, occupant)}
                  aria-label={
                    occupant && slimeDef
                      ? `${slimeDef.name} ${occupant.starLevel} star${
                          (occupant.stackCount ?? 1) > 1
                            ? ` (${occupant.stackCount} of 3 stacked)`
                            : ''
                        } at row ${r + 1} column ${c + 1}`
                      : `Empty tile row ${r + 1} column ${c + 1}`
                  }
                  className={`relative w-full h-full min-h-0 min-w-0 rounded sm:rounded-md flex items-center justify-center cursor-pointer select-none ${
                    occupant ? 'touch-none' : ''
                  } ${
                    isDraggedSource
                      ? 'opacity-40 scale-95 bg-transparent'
                      : isHoveredTile && isMergeCandidate
                        ? 'ring-2 ring-emerald-300 bg-emerald-500/35 scale-[1.06]'
                        : isHoveredTile && !occupant
                          ? 'ring-2 ring-amber-300 bg-teal-400/25'
                          : isSelected
                            ? 'ring-2 ring-amber-300 bg-[#27b8c4]/25 scale-[1.03]'
                            : isMergeCandidate
                              ? 'ring-2 ring-emerald-300 bg-emerald-600/30'
                              : 'bg-transparent hover:bg-amber-200/15'
                  }`}
                >
                  {occupant && slimeDef && (
                    <span
                      data-slime-model={slimeDef.id}
                      aria-hidden="true"
                      className="sr-only"
                    />
                  )}
                </button>
              );
            }),
          );
        })()}
      </div>

      {/* Single Unified 60Hz Pixel-Art Canvas (Guardians + Dark Slimes + Projectiles + FX) */}
      <canvas
        ref={canvasRef}
        data-testid="battle-canvas"
        className="absolute inset-0 w-full h-full pointer-events-none z-10 [image-rendering:pixelated]"
      />
    </div>
  );

  return (
    <div
      className={`relative w-full text-white flex flex-col bg-[#2b421c] ${
        isCompactMobile
          ? 'h-full overflow-hidden'
          : 'h-[100dvh] min-h-0 overflow-hidden'
      }`}
    >
      {/* TOP CITADEL HUD (Crisp Full-Width Pixel Bar) */}
      <header
        className={`relative z-20 w-full bg-[#131d47] border-b-2 border-[#060916] shadow-[0_3px_0_#050814] flex flex-col gap-1.5 ${
          isCompactMobile
            ? 'px-2 py-1.5'
            : 'safe-px py-1.5 md:flex-row md:items-center md:justify-between md:gap-2 mobile-landscape:flex-row mobile-landscape:items-center mobile-landscape:justify-between mobile-landscape:py-1 mobile-landscape:gap-2'
        }`}
      >
        {/* Left Cluster: Royal Crest + Round, Timer, Hearts, Squad */}
        <div
          className={`flex items-center gap-1.5 w-full ${
            isCompactMobile ? '' : 'sm:gap-2 md:w-auto mobile-landscape:w-auto'
          }`}
        >
          <div
            className={`flex-1 min-w-0 flex items-center justify-between gap-2 px-2 h-9 rounded-md border-2 border-[#060916] shadow-[inset_1px_1px_0_rgba(255,255,255,0.2)] ${
              isCompactMobile ? '' : 'sm:h-10 sm:px-2.5 md:flex-none md:min-w-[200px] mobile-landscape:h-8 mobile-landscape:flex-none mobile-landscape:min-w-[175px]'
            } ${
              isBossRound
                ? 'bg-gradient-to-r from-[#7f1d1d] to-[#92400e]'
                : 'bg-[#1c285c]'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-6 h-6 rounded bg-[#b91c1c] border border-[#060916] flex items-center justify-center shrink-0">
                <Shield className="w-3.5 h-3.5 text-amber-300" />
              </span>
              <div className="min-w-0">
                <div className="font-display text-xs sm:text-sm mobile-landscape:text-xs font-bold text-white tracking-wide leading-none whitespace-nowrap flex items-center gap-1">
                  <span className="tabular-nums">ROUND {battle.round}</span>
                  {isBossRound && (
                    <span className="px-1 py-0.5 rounded bg-amber-300 text-amber-950 text-[8px] font-black leading-none">
                      BOSS
                    </span>
                  )}
                </div>
                <div className="text-[9px] font-extrabold text-indigo-200/85 tabular-nums mt-0.5 leading-none whitespace-nowrap truncate">
                  <span ref={roundLeftTextRef}>{remainingTotal} Left</span>
                </div>
              </div>
            </div>
            <div
              ref={timerBoxRef}
              data-urgent={isTimerUrgent ? '1' : '0'}
              className={`px-2 py-0.5 rounded border border-[#060916] text-xs font-black tabular-nums inline-flex items-center gap-1 shrink-0 ${
                isTimerUrgent
                  ? 'bg-rose-600 text-white'
                  : 'bg-[#0b1026] text-amber-300'
              }`}
            >
              <Hourglass className="w-3 h-3 shrink-0" />
              <span ref={timerTextRef}>{timerFormatted}</span>
            </div>
          </div>

          <div
            className={`h-9 ${isCompactMobile ? '' : 'sm:h-10 mobile-landscape:h-8 mobile-landscape:px-2'} flex items-center justify-center gap-1 px-2 rounded-md bg-[#1c285c] border-2 border-[#060916] min-w-[50px] shrink-0`}
            aria-label={`Lives: ${battle.hearts} of ${battle.maxHearts}`}
          >
            <HeartIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="text-xs font-black text-rose-200 tabular-nums whitespace-nowrap">
              x{battle.hearts}
            </span>
          </div>

          <div
            className={`h-9 ${isCompactMobile ? '' : 'sm:h-10 mobile-landscape:h-8 mobile-landscape:px-2'} flex items-center justify-center gap-1 px-2 rounded-md bg-[#1c285c] border-2 border-[#060916] min-w-[52px] shrink-0`}
            aria-label={`Deployed slimes: ${battle.gridSlimes.length} of ${battle.maxSlimes}`}
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span className="text-xs font-black text-sky-100 tabular-nums whitespace-nowrap">
              {battle.gridSlimes.length}/{battle.maxSlimes}
            </span>
          </div>
        </div>

        {/* Row 2 (Mobile/Portrait Full-Width) / Right Cluster (Desktop & Mobile Landscape): Economy + Controls */}
        <div
          className={`flex items-center justify-between gap-1.5 w-full ${
            isCompactMobile ? '' : 'sm:gap-2 md:w-auto md:justify-end mobile-landscape:w-auto mobile-landscape:justify-end'
          }`}
        >
          <div className={`flex items-center gap-1.5 flex-1 min-w-0 ${isCompactMobile ? '' : 'md:flex-none mobile-landscape:flex-none'}`}>
            <div
              className={`flex-1 ${isCompactMobile ? '' : 'md:flex-none sm:h-10 sm:min-w-[64px] mobile-landscape:flex-none mobile-landscape:h-8 mobile-landscape:min-w-[56px] mobile-landscape:px-2'} h-9 flex items-center justify-between gap-1.5 px-2.5 rounded-xl bg-slate-900/90 border border-purple-400/45 min-w-0`}
              aria-label={`Crystal earned: ${battle.orichalcumEarned}`}
            >
              <OrichalcumIcon className="w-4 h-4 shrink-0" />
              <span
                ref={orichalcumTextRef}
                className="text-xs sm:text-sm mobile-landscape:text-xs font-black text-purple-100 tabular-nums text-right truncate"
              >
                {battle.orichalcumEarned}
              </span>
            </div>

            <div
              className={`flex-1 ${isCompactMobile ? '' : 'md:flex-none sm:h-10 sm:min-w-[84px] mobile-landscape:flex-none mobile-landscape:h-8 mobile-landscape:min-w-[74px] mobile-landscape:px-2'} h-9 flex items-center justify-between gap-1.5 px-2.5 rounded-xl bg-slate-900/90 border border-amber-400/55 shrink-0`}
              aria-label={`Battle Gold: ${battle.gold}`}
            >
              <CoinIcon className="w-4 h-4 shrink-0" />
              <span
                ref={goldTextRef}
                className="text-xs sm:text-sm mobile-landscape:text-xs font-black text-amber-200 tabular-nums text-right whitespace-nowrap"
              >
                {battle.gold}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundFx.playModalOpen();
                setShowInfoModal(true);
              }}
              aria-label="Battle Info"
              className={`w-9 h-9 ${isCompactMobile ? '' : 'sm:w-10 sm:h-10 mobile-landscape:w-8 mobile-landscape:h-8'} rounded-xl bg-sky-600/85 hover:bg-sky-500 border border-sky-200/45 text-white flex items-center justify-center cursor-pointer shrink-0 transition`}
            >
              <Info className="w-4 h-4" />
            </button>

            <button
              type="button"
              data-promo-target="battle-speed"
              onClick={() => {
                if (!demo && !profile.hasEarnerPass) {
                  soundFx.playError();
                  setBpSpeedNotice('×2 Battle Speed requires SlimePass — unlock in Exchange.');
                  if (bpNoticeTimerRef.current !== null) {
                    window.clearTimeout(bpNoticeTimerRef.current);
                  }
                  bpNoticeTimerRef.current = window.setTimeout(() => {
                    setBpSpeedNotice(null);
                  }, 2800);
                  return;
                }
                const cur = battleRef.current;
                const nextSpeed: 1 | 2 = cur.speedMultiplier === 1 ? 2 : 1;
                soundFx.playSpeedToggle(nextSpeed);
                const next: BattleState = { ...cur, speedMultiplier: nextSpeed };
                battleRef.current = next;
                setBattle(next);
              }}
              aria-label={
                !demo && !profile.hasEarnerPass
                  ? 'Battle Speed x1 (x2 Requires SlimePass)'
                  : `Battle Speed x${battle.speedMultiplier}`
              }
              className={`px-2.5 h-9 min-w-[50px] justify-center shrink-0 ${isCompactMobile ? '' : 'sm:h-10 mobile-landscape:h-8 mobile-landscape:px-2'} rounded-xl border font-black text-xs flex items-center gap-1 cursor-pointer transition ${
                !demo && !profile.hasEarnerPass
                  ? 'bg-slate-800/90 text-slate-300 border-amber-400/45 hover:border-amber-300'
                  : battle.speedMultiplier === 2
                    ? 'bg-amber-400 text-amber-950 border-amber-200'
                    : 'bg-emerald-600/85 text-white border-emerald-200/45 hover:bg-emerald-500'
              } ${demo?.promoSpeedPress ? 'scale-95 ring-2 ring-white brightness-125' : ''}`}
            >
              {!demo && !profile.hasEarnerPass ? (
                <Lock className="w-3 h-3 text-amber-300 shrink-0" />
              ) : (
                <FastForward className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="tabular-nums">x{battle.speedMultiplier}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const cur = battleRef.current;
                const nextPaused = !cur.paused;
                soundFx.playPause(nextPaused);
                const next = { ...cur, paused: nextPaused };
                battleRef.current = next;
                setBattle(next);
              }}
              aria-label={battle.paused ? 'Resume Battle' : 'Pause Battle'}
              className={`w-9 h-9 shrink-0 ${isCompactMobile ? '' : 'sm:w-10 sm:h-10 mobile-landscape:w-8 mobile-landscape:h-8'} rounded-xl bg-indigo-600/85 hover:bg-indigo-500 border border-indigo-200/45 text-white flex items-center justify-center cursor-pointer transition`}
            >
              {battle.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {bpSpeedNotice && (
        <div
          role="alert"
          className="fixed top-12 sm:top-14 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-md bg-[#2a1506]/95 border-2 border-amber-400 text-amber-200 text-xs font-extrabold text-center max-w-[90vw] sm:max-w-md shadow-[0_4px_0_#050814] pointer-events-none"
        >
          {bpSpeedNotice}
        </div>
      )}

      {showQuickGuide && (
        <div className="fixed top-12 sm:top-14 left-1/2 -translate-x-1/2 z-40 px-3 py-1 rounded-md bg-[#10193a]/95 border-2 border-amber-300/80 text-[10px] sm:text-[11px] font-bold text-amber-100 flex items-center justify-between gap-2 max-w-[92vw] sm:max-w-xl shadow-[0_4px_0_#050814]">
          <span>
            <strong className="text-amber-300">Guide:</strong> SUMMON → Drag 3 matching to <strong>Merge ★</strong> → Drag to <strong>Mine / SELL</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              setShowQuickGuide(false);
              try {
                window.localStorage.setItem('slime_defense_tutorial_seen', '1');
              } catch {
                // Ignore storage errors
              }
            }}
            className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black cursor-pointer shrink-0"
          >
            Got It
          </button>
        </div>
      )}

      {/* MAIN WORKSPACE: PURE UNOBSTRUCTED LEFT MAP STAGE | DOCKED RIGHT PIXEL CONSOLE */}
      <main
        className={`relative z-10 flex-1 min-h-0 w-full flex ${
          isCompactMobile
            ? 'flex-col justify-between px-2 py-2 gap-2'
            : 'flex-col sm:flex-row mobile-landscape:flex-row items-stretch'
        }`}
      >
        {/* LEFT PLAYFIELD: Pure Map (Zero buttons blocking roads!) */}
        <section
          ref={arenaSectionRef}
          aria-label="Slime Defense Arena"
          data-round={battle.round}
          data-enemies={activeMonsterCount}
          className={`relative flex-1 min-w-0 min-h-0 overflow-hidden flex items-center ${
            isCompactMobile
              ? 'justify-center w-full max-w-[820px] mx-auto'
              : 'justify-start'
          }`}
          style={isCompactMobile ? undefined : { containerType: 'size' }}
        >
          {isCompactMobile ? (
            <div className="arena-stage-wrap" data-compact="true">
              {arenaStageContent}
            </div>
          ) : (
            arenaStageContent
          )}
        </section>

        {/* RIGHT DOCKED PIXEL CONSOLE (Tabs + Selected Guardian/Upgrade + Gold Mine + SELL/SUMMON) */}
        <aside
          className={`flex flex-col gap-1.5 ${
            isCompactMobile
              ? 'w-full flex-1 min-h-0'
              : 'relative z-20 w-full sm:w-[258px] md:w-[276px] lg:w-[324px] mobile-landscape:w-[244px] shrink-0 bg-[#101838]/96 border-t-2 sm:border-t-0 sm:border-l-2 mobile-landscape:border-t-0 mobile-landscape:border-l-2 border-[#060916] p-2 sm:p-2.5 h-[42%] sm:h-full mobile-landscape:h-full min-h-0'
          }`}
        >
          {/* Tab Switcher: Guardian | Forge (plus Mine tab on compact portrait) */}
          <div className={`grid ${isCompactMobile ? 'grid-cols-3' : 'grid-cols-2'} gap-1 p-1 rounded-md bg-[#090e24] border-2 border-[#060916] shrink-0`}>
            <button
              type="button"
              data-promo-target="battle-tab-inspector"
              onClick={() => {
                soundFx.playTab();
                setMobileTab('inspector');
              }}
              className={`py-1.5 px-2 rounded text-xs font-black cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap transition ${
                mobileTab === 'inspector' || (!isCompactMobile && mobileTab === 'mine')
                  ? 'bg-[#2563eb] text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)]'
                  : 'text-indigo-200/75 hover:text-white'
              }`}
            >
              <span>Guardian</span>
              <span className="inline-block w-2 text-center text-amber-300">
                {selectedSlime ? '•' : ''}
              </span>
            </button>
            <button
              type="button"
              data-promo-target="battle-tab-forge"
              onClick={() => {
                soundFx.playTab();
                setMobileTab('forge');
              }}
              className={`py-1.5 px-2 rounded text-xs font-black cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap transition ${
                mobileTab === 'forge'
                  ? 'bg-[#2563eb] text-white shadow-[inset_1px_1px_0_rgba(255,255,255,0.35)]'
                  : 'text-indigo-200/75 hover:text-white'
              }`}
            >
              <span>Forge</span>
              <span className="inline-block w-2.5 text-center text-amber-300">
                {battle.gold >= minUpgradeCost ? '↑' : ''}
              </span>
            </button>
            {isCompactMobile && (
              <button
                type="button"
                data-promo-target="battle-tab-mine"
                onClick={() => {
                  soundFx.playTab();
                  setMobileTab('mine');
                }}
                className={`py-1.5 px-2 rounded text-xs font-black cursor-pointer tabular-nums whitespace-nowrap ${
                  mobileTab === 'mine'
                    ? 'bg-[#2563eb] text-white shadow'
                    : 'text-indigo-200/75 hover:text-white'
                }`}
              >
                Mine ({battle.mineSlots.filter((m) => m.assignedSlimeId).length}/5)
              </button>
            )}
          </div>

          <div
            className={
              mobileTab === 'forge'
                ? 'hidden'
                : isCompactMobile && mobileTab === 'mine'
                  ? 'hidden'
                  : 'flex-1 min-h-0 flex flex-col'
            }
          >
            {inspectorCard}
          </div>

          <div className={mobileTab === 'forge' ? 'flex-1 min-h-0 flex flex-col' : 'hidden'}>
            {forgeCard}
          </div>

          <div
            className={
              isCompactMobile
                ? mobileTab === 'mine'
                  ? 'flex-1 min-h-0'
                  : 'hidden'
                : 'shrink-0'
            }
          >
            {mineCard}
          </div>

          {/* BOTTOM ACTION ROW: SELL | SUMMON 100 */}
          <div className="shrink-0 grid grid-cols-[1fr_1.45fr] gap-1.5">
            <div
              ref={sellZoneRef}
              role="region"
              data-sell-zone="true"
              aria-label="Drag any slime here to sell"
              className={`h-10 sm:h-11 mobile-landscape:h-9 px-2 rounded-md border-2 flex items-center justify-center gap-1.5 select-none ${
                isDraggingVisual
                  ? 'btn-gloss-rose border-amber-200/85 border-dashed'
                  : 'btn-gloss-rose border-[#060916]'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5 text-white shrink-0 pointer-events-none" />
              <span
                ref={sellLabelRef}
                className="font-display font-bold text-white text-xs sm:text-sm whitespace-nowrap pointer-events-none"
              >
                {dragState?.isDragging
                  ? `+${getSellValue(dragState.starLevel, dragState.stackCount)}G`
                  : 'SELL'}
              </span>
            </div>

            <button
              type="button"
              data-promo-target="battle-summon"
              onClick={handleSummon}
              disabled={
                battle.gold < SUMMON_COST ||
                battle.gridSlimes.length >= battle.maxSlimes ||
                battle.isGameOver
              }
              className={`btn-gloss-blue h-10 sm:h-11 mobile-landscape:h-9 px-2.5 rounded-md border-2 border-[#060916] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-transform ${
                demo?.promoSummonPress
                  ? 'scale-95 translate-y-0.5 brightness-125 ring-2 ring-white/80'
                  : 'hover:brightness-110'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-sky-100 shrink-0" />
              <div className="leading-none text-left">
                <span className="block font-display font-bold text-white text-xs sm:text-sm tracking-wide whitespace-nowrap">
                  SUMMON
                </span>
                <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-amber-300 tabular-nums mt-0.5">
                  <CoinIcon className="w-3 h-3 shrink-0" />
                  {SUMMON_COST}
                </span>
              </div>
            </button>
          </div>
        </aside>
      </main>

      {/* INFO MODAL */}
      {showInfoModal && (() => {
        const roundInfo = getRoundStatsSummary(
          battle.round,
          battle.upgrades.goldLevel,
          battle.operatorGoldBonusPct,
        );
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Infinity Mode Guide"
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto"
          >
            <div className="w-full max-w-lg rounded-3xl bg-[#201445] border-2 border-indigo-300/40 p-5 shadow-2xl my-auto max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-xl font-bold text-amber-300">
                  Infinity Mode · Round {roundInfo.round} Stats
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playModalClose();
                    setShowInfoModal(false);
                  }}
                  aria-label="Close guide"
                  className="w-9 h-9 rounded-full bg-indigo-800 hover:bg-indigo-700 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs text-indigo-100">
                {/* Round & Enemy Bestiary (6 Monsters + 4 Bosses) */}
                <div className="rounded-2xl bg-[#140b2e] border border-indigo-400/25 p-3 space-y-2">
                  <div className="flex items-center justify-between font-black text-amber-300">
                    <span>Round {roundInfo.round} Monsters &amp; Bosses (10 Models)</span>
                    <span className="tabular-nums text-indigo-200">
                      {roundInfo.enemyCount} Foes · Clear +{roundInfo.clearBonusGold}G
                    </span>
                  </div>
                  <div className="space-y-1.5 tabular-nums max-h-48 overflow-y-auto pr-1">
                    {ENEMY_ARCHETYPES.map((arch) => {
                      const baseHp = getRoundBaseEnemyHp(roundInfo.round);
                      const goldScale = getRoundGoldScale(roundInfo.round);
                      const goldMult =
                        (1 + Math.max(0, battle.upgrades.goldLevel - 1) * (UPGRADE_GOLD_PCT_PER_LV / 100)) *
                        (1 + Math.max(0, battle.operatorGoldBonusPct) / 100);
                      const hp = Math.round(baseHp * arch.hpMult);
                      const goldReward = Math.round(arch.baseGold * goldScale * goldMult);
                      const armorPct = Math.round(arch.baseArmor * 100);
                      return (
                        <div
                          key={arch.variant}
                          className={`rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2 border ${
                            arch.isBoss
                              ? 'bg-amber-950/30 border-amber-400/35'
                              : 'bg-slate-900/80 border-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <DarkSlimeSprite variant={arch.variant} size={28} />
                            <div className="min-w-0">
                              <div className="font-black text-white truncate flex items-center gap-1.5">
                                <span style={{ color: arch.accentColor }}>{arch.name}</span>
                                <span className="text-[10px] font-bold text-slate-400">
                                  ({arch.unlockLabel})
                                </span>
                              </div>
                              <div className="text-[10px] font-semibold text-indigo-200/75 truncate">
                                {arch.role} · Spd {arch.baseSpeed.toFixed(2)} · Arm {armorPct}% · {arch.oriDropLabel}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-black text-white">{hp.toLocaleString()} HP</div>
                            <div className="text-[10px] font-black text-amber-300">+{goldReward}G</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Guardian Slime Base Stats */}
                <div className="rounded-2xl bg-[#140b2e] border border-indigo-400/25 p-3 space-y-2">
                  <div className="flex items-center justify-between font-black text-sky-300">
                    <span>Star Multipliers: 1★ 1× · 2★ 3.3× · 3★ 10.5× · 4★ 32× · 5★ 96×</span>
                  </div>
                  <div className="space-y-1.5 tabular-nums max-h-44 overflow-y-auto pr-1">
                    {SLIME_CATALOG.map((slime) => {
                      const stats = getEffectiveSlimeStats(
                        slime,
                        1,
                        profile.ownedSlimes[slime.id],
                        battle.upgrades,
                        1,
                        battle.operatorAtkBonusPct,
                      );
                      const fx = getEffectiveSlimeEffect(slime, 1);
                      return (
                        <div
                          key={slime.id}
                          className="rounded-lg bg-slate-900/80 px-2.5 py-1.5 flex items-center justify-between gap-2"
                        >
                          <span className={`font-black ${ELEMENT_META[slime.element].textClass}`}>
                            {slime.name}
                          </span>
                          <span className="font-bold text-slate-100">
                            {stats.atk} ATK · {stats.spd}/s · {fx.chancePct}%{' '}
                            {fx.type === 'burn'
                              ? 'Burn'
                              : fx.type === 'freeze'
                                ? 'Freeze'
                                : fx.type === 'poison'
                                  ? 'Poison'
                                  : `Chain ${fx.targets}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <ul className="space-y-1.5 text-xs text-indigo-100/90">
                  <li>
                    • <strong>Element Advantage:</strong> Fire &gt; Nature &gt; Lightning &gt; Ice &gt; Fire (×1.2 advantage, ×0.85 disadvantage).
                  </li>
                  <li>
                    • <strong>Round Timer &amp; Bosses:</strong> Monsters loop around the perimeter until 0:00. Any monsters remaining when time runs out deal 1 Heart damage each (Boss costs 3 Hearts). Boss spawns every 10th round (10× HP).
                  </li>
                  <li>
                    • <strong>3× Merge &amp; Upgrade Cap:</strong> Stack 3 matching slimes to evolve (3×1★→2★, 3×2★→3★, 3×3★→4★, 3×4★→5★). Forge upgrades start at 100G (+50G/lv) up to Lv.10 MAX.
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFx.playModalClose();
                  setShowInfoModal(false);
                }}
                className="btn-gloss-yellow mt-4 w-full py-2.5 rounded-xl font-extrabold text-amber-950 cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        );
      })()}

      {/* FLOATING DRAG GHOST WHEN DRAGGING A SLIME (zero inline SVG) */}
      {dragState?.isDragging && SLIME_MAP[dragState.slimeId] && (() => {
        const ghostDef = SLIME_MAP[dragState.slimeId];
        const previewUrl = getSlimeGhostPreviewUrl(dragState.slimeId, dragState.starLevel);
        return (
          <div
            ref={dragGhostRef}
            aria-hidden="true"
            className="fixed left-0 top-0 z-50 pointer-events-none will-change-transform"
            style={{
              transform: `translate3d(${dragStateRef.current?.currentX ?? dragState.currentX}px, ${dragStateRef.current?.currentY ?? dragState.currentY}px, 0) translate(-50%, -50%)`,
            }}
          >
            <div className="relative w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center scale-110">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt=""
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none select-none"
                />
              ) : (
                <div
                  className="w-9 h-9 rounded-full border-2 border-white/80"
                  style={{ backgroundColor: ELEMENT_META[ghostDef.element].color }}
                />
              )}
              <span className="absolute -top-1.5 inset-x-0 flex justify-center gap-0.5 text-[9px] leading-none font-black text-yellow-300 text-stroke-dark">
                {'★'.repeat(dragState.starLevel)}
              </span>
              {dragState.stackCount > 1 && dragState.starLevel < 5 && (
                <span className="absolute -bottom-0.5 -right-0.5 z-20 px-1 py-0.2 rounded bg-sky-600 border border-white/80 text-[9px] font-black text-white leading-tight tabular-nums">
                  {dragState.stackCount}/3
                </span>
              )}
            </div>
          </div>
        );
      })()}

      {/* PAUSE MODAL */}
      {battle.paused && !battle.isGameOver && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Battle Paused"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[#201445] border-2 border-indigo-300/45 p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-amber-300 mb-1">
              Battle Paused
            </h2>
            <p className="text-sm text-indigo-200 mb-5 tabular-nums">
              Round {battle.round} · {battle.hearts} Hearts Remaining
            </p>
            {showLeaveConfirm ? (
              <div className="rounded-2xl bg-slate-950/80 border border-purple-400/50 p-4 space-y-3">
                <p className="text-sm font-bold text-white">
                  Leave run? You will keep the{' '}
                  {(battle.orichalcumEarned + getBattleBonusOrichalcum(battle)).toLocaleString()}{' '}
                  Crystal earned so far.
                </p>
                <p className="text-xs text-slate-400">
                  Earned Crystal goes directly to your Ready balance. Battle Gold will be lost.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmLeaveMidRun}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-black text-white cursor-pointer"
                  >
                    Leave &amp; Keep Crystal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setShowLeaveConfirm(false);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-xs font-black text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playPause(false);
                    const next = { ...battleRef.current, paused: false };
                    battleRef.current = next;
                    setBattle(next);
                  }}
                  className="btn-gloss-yellow w-full py-3 rounded-2xl font-display text-lg font-bold text-amber-950 cursor-pointer"
                >
                  Resume
                </button>
                <button
                  type="button"
                  onClick={handlePlayAgain}
                  disabled={profile.tickets < 1}
                  className="btn-gloss-blue w-full py-2.5 rounded-2xl font-extrabold text-white cursor-pointer disabled:opacity-50"
                >
                  Restart (1 Ticket)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setShowLeaveConfirm(true);
                  }}
                  className="w-full py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-600 font-extrabold text-slate-200 cursor-pointer"
                >
                  Return to Lobby
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* GAME OVER SCREEN */}
      {battle.isGameOver && (() => {
        const bonusOrichalcum = getBattleBonusOrichalcum(battle);
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Game Over"
            className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
          >
            <div className="w-full max-w-[660px] flex flex-col items-center text-white my-auto">
              {/* Top Centered Header */}
              <h2 className="font-display text-3xl sm:text-5xl mobile-landscape:text-2xl font-black tracking-wide text-white leading-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
                GAME OVER
              </h2>
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5 mt-1 mobile-landscape:mt-0.5">
                <div className="font-display text-base sm:text-2xl mobile-landscape:text-sm font-extrabold text-amber-400 tracking-wide drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                  ROUND {battle.round}
                </div>
                <div className="flex items-center gap-1.5 text-sm sm:text-xl mobile-landscape:text-sm font-black text-white tabular-nums drop-shadow">
                  <CoinIcon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                  <span>Use {battle.goldSpent.toLocaleString()}</span>
                </div>
              </div>

              {/* 2-Column Body: Left Stat Cards | Right Cyan-Framed Rewards */}
              <div className="w-full grid grid-cols-1 sm:grid-cols-[1.15fr_0.85fr] mobile-landscape:grid-cols-[1.15fr_0.85fr] gap-2.5 sm:gap-5 mobile-landscape:gap-3 items-center my-2.5 sm:my-5 mobile-landscape:my-2">
                {/* Left Column: Guardian & Enemy Cards */}
                <div className="flex flex-col gap-2 sm:gap-3 mobile-landscape:gap-1.5">
                  <div className="rounded-2xl bg-black/60 border border-white/30 px-3 py-2 sm:px-4 sm:py-3 mobile-landscape:px-3 mobile-landscape:py-1.5 flex items-center gap-3 shadow-[0_8px_24px_rgba(0,0,0,0.55)]">
                    <div className="shrink-0 flex items-center justify-center">
                      <SlimeSprite slime={SLIME_MAP.sunny_hero} size={40} visualTier={3} />
                    </div>
                    <div className="flex-1 space-y-1 mobile-landscape:space-y-0.5 text-xs sm:text-base mobile-landscape:text-xs font-extrabold">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-100">Summoned Slime</span>
                        <span className="text-white tabular-nums">{battle.summonedCount}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-100">Combined Slime</span>
                        <span className="text-white tabular-nums">{battle.combinedCount}</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-black/60 border border-white/30 px-3 py-2 sm:px-4 sm:py-3 mobile-landscape:px-3 mobile-landscape:py-1.5 flex items-center gap-3 shadow-[0_8px_24px_rgba(0,0,0,0.55)]">
                    <div className="shrink-0 flex items-center justify-center">
                      <DarkSlimeSprite variant="standard" size={40} />
                    </div>
                    <div className="flex-1 space-y-1 mobile-landscape:space-y-0.5 text-xs sm:text-base mobile-landscape:text-xs font-extrabold">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-100">Defeated Enemies</span>
                        <span className="text-white tabular-nums">{battle.kills}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-100">Defeated Boss</span>
                        <span className="text-white tabular-nums">{battle.bossesDefeated}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Glowing Cyan Energy Bars + Orichalcum Rewards */}
                <div className="flex flex-col items-stretch">
                  <div
                    aria-hidden="true"
                    className="h-[2.5px] w-full bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_14px_3px_rgba(34,211,238,0.8)]"
                  />
                  <div className="py-3 px-3 sm:py-5 sm:px-4 mobile-landscape:py-2 flex flex-col items-center justify-center gap-2 sm:gap-4 mobile-landscape:gap-1.5 bg-gradient-to-b from-cyan-950/20 via-black/45 to-cyan-950/20">
                    <div className="text-center">
                      <div className="text-xs sm:text-base mobile-landscape:text-xs font-extrabold text-slate-100 tracking-wide">
                        Reward
                      </div>
                      <div className="mt-0.5 flex items-center justify-center gap-1.5 font-display text-xl sm:text-3xl mobile-landscape:text-lg font-bold text-white tabular-nums">
                        <OrichalcumIcon className="w-5 h-5 sm:w-7 sm:h-7 mobile-landscape:w-5 mobile-landscape:h-5" />
                        <span>x{battle.orichalcumEarned.toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="text-center">
                      <div className="text-xs sm:text-base mobile-landscape:text-xs font-extrabold text-slate-100 tracking-wide">
                        Bonus Reward
                      </div>
                      <div className="mt-0.5 flex items-center justify-center gap-1.5 font-display text-xl sm:text-3xl mobile-landscape:text-lg font-bold text-white tabular-nums">
                        <OrichalcumIcon className="w-5 h-5 sm:w-7 sm:h-7 mobile-landscape:w-5 mobile-landscape:h-5" />
                        <span>x{bonusOrichalcum.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                  <div
                    aria-hidden="true"
                    className="h-[2.5px] w-full bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_14px_3px_rgba(34,211,238,0.8)]"
                  />
                </div>
              </div>

              {/* Bottom Action Buttons: Retry (-1 Ticket) & Main */}
              <div className="flex items-center justify-center gap-3 sm:gap-6 w-full max-w-[380px]">
                <button
                  type="button"
                  data-start="true"
                  disabled={profile.tickets < 1}
                  onClick={handlePlayAgain}
                  className="flex-1 py-2 sm:py-2.5 mobile-landscape:py-1.5 px-4 rounded-full bg-gradient-to-b from-rose-400 via-rose-500 to-rose-600 hover:brightness-105 active:translate-y-0.5 border-2 border-rose-200/65 shadow-[0_4px_0_#9f1239,0_8px_18px_rgba(0,0,0,0.5)] flex flex-col items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <span className="flex items-center gap-1.5 font-display text-base sm:text-xl mobile-landscape:text-sm font-bold text-white leading-none drop-shadow">
                    <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.6]" />
                    <span>Retry</span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 text-[10px] sm:text-xs font-black text-rose-50 tabular-nums leading-none">
                    <TicketIcon className="w-3.5 h-3.5" />
                    <span>{profile.tickets < 1 ? '0 left' : '-1'}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    onExitToLobby();
                  }}
                  className="flex-1 py-2.5 sm:py-3.5 mobile-landscape:py-2 px-4 rounded-full bg-gradient-to-b from-lime-400 via-emerald-500 to-green-600 hover:brightness-105 active:translate-y-0.5 border-2 border-lime-200/70 shadow-[0_4px_0_#15803d,0_8px_18px_rgba(0,0,0,0.5)] flex items-center justify-center gap-2 font-display text-base sm:text-xl mobile-landscape:text-sm font-bold text-white cursor-pointer transition drop-shadow"
                >
                  <Home className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.6]" />
                  <span>Main</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
