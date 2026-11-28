import lobbyMobileBgUrl from '../assets/images/lobby_pixel_bg_mobile_1795535416836.jpg';
import colosseumBgUrl from '../assets/images/arena_colosseum_bg_1795263335438.jpg';
import {
  BATTLE_UPGRADE_MAX_LEVEL,
  GRID_COLS,
  GRID_ROWS,
  TRACK_MAX_X,
  TRACK_MAX_Y,
  TRACK_MIN_X,
  TRACK_MIN_Y,
  getBattleUpgradeCost,
  getBattleUpgradePurchasedLevel,
  getEffectiveSlimeRange,
  getEffectiveSlimeStats,
  isBattleUpgradeMaxed,
  isBossEnemyVariant,
} from './battleEngine';
import { ORI_PER_USD, getAccountAgeDays, getDailyUnlockCap, getTotalVaultOrichalcum } from './economy';
import { ENEMY_SPRITE_META, clampEnemyToPerimeterLane, drawEnemySpriteOnCanvas } from './enemySprites';
import type { PromoDirectorState } from './promoDirector';
import { SLIME_MAP, getEffectiveSlimeEffect } from './slimeCatalog';
import type { BattleState, EnemyVariant, SlimeStarLevel } from './types';

export const PROMO_TOTAL_DURATION_SEC = 34.0;
export const PROMO_STAGE_W = 540;
export const PROMO_STAGE_H = 960;

export interface PromoParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl: number;
  maxTtl: number;
  color: string;
  size: number;
  kind: 'spark' | 'ori' | 'dollar' | 'gold';
  targetTopLeft?: boolean;
}

type SpriteElementFolder = 'fire' | 'ice' | 'lightning';

export interface PromoAssets {
  readyCount: number;
  totalCount: number;
  logo: HTMLImageElement;
  lobbyBg: HTMLImageElement;
  colosseumBg: HTMLImageElement;
  sheets: Record<SpriteElementFolder, Record<SlimeStarLevel, HTMLImageElement>>;
  enemySheets: Record<EnemyVariant, HTMLImageElement>;
  cachedLobbyCanvas?: HTMLCanvasElement;
  cachedColosseumCanvas?: HTMLCanvasElement;
  cachedBattleBgCanvas?: HTMLCanvasElement;
  cachedVaultBgCanvas?: HTMLCanvasElement;
}

function loadImg(src: string, onLoaded: () => void): HTMLImageElement {
  const img = new Image();
  img.onload = onLoaded;
  img.onerror = onLoaded;
  img.src = src;
  return img;
}

export function loadPromoAssets(onProgress?: () => void): PromoAssets {
  let readyCount = 0;
  const enemyVariants = Object.keys(ENEMY_SPRITE_META) as EnemyVariant[];
  const totalCount = 18 + enemyVariants.length;
  const assets = {} as PromoAssets;

  const bump = () => {
    readyCount += 1;
    assets.readyCount = readyCount;
    onProgress?.();
  };

  assets.readyCount = 0;
  assets.totalCount = totalCount;
  assets.logo = loadImg('/assets/logo.png', bump);
  assets.lobbyBg = loadImg(lobbyMobileBgUrl, bump);
  assets.colosseumBg = loadImg(colosseumBgUrl, bump);

  const folders: SpriteElementFolder[] = ['fire', 'ice', 'lightning'];
  const sheets = {} as PromoAssets['sheets'];
  for (const folder of folders) {
    sheets[folder] = {} as Record<SlimeStarLevel, HTMLImageElement>;
    for (const star of [1, 2, 3, 4, 5] as const) {
      sheets[folder][star] = loadImg(
        `/assets/slimes/${folder}/bintang_${star}/spritesheet.png`,
        bump,
      );
    }
  }
  assets.sheets = sheets;

  const enemySheets = {} as Record<EnemyVariant, HTMLImageElement>;
  for (const variant of enemyVariants) {
    enemySheets[variant] = loadImg(ENEMY_SPRITE_META[variant].sheetUrl, bump);
  }
  assets.enemySheets = enemySheets;
  return assets;
}

export function getCachedLobbyCanvas(assets: PromoAssets, w: number, h: number): HTMLCanvasElement | null {
  if (!assets.lobbyBg.complete || assets.lobbyBg.naturalWidth === 0) return null;
  if (!assets.cachedLobbyCanvas && typeof document !== 'undefined') {
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    if (octx) {
      drawCoverImage(octx, assets.lobbyBg, 0, 0, w, h, true);
      assets.cachedLobbyCanvas = off;
    }
  }
  return assets.cachedLobbyCanvas ?? null;
}

export function getCachedColosseumCanvas(assets: PromoAssets, w: number, h: number): HTMLCanvasElement | null {
  if (!assets.colosseumBg.complete || assets.colosseumBg.naturalWidth === 0) return null;
  if (!assets.cachedColosseumCanvas && typeof document !== 'undefined') {
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    if (octx) {
      drawCoverImage(octx, assets.colosseumBg, 0, 0, w, h, false);
      assets.cachedColosseumCanvas = off;
    }
  }
  return assets.cachedColosseumCanvas ?? null;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutQuad(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

const SHEET_SCALE_BY_STAR: Record<SlimeStarLevel, { scale: number; offsetYRatio: number }> = {
  1: { scale: 1.34, offsetYRatio: -0.2 },
  2: { scale: 1.22, offsetYRatio: -0.14 },
  3: { scale: 1.14, offsetYRatio: -0.11 },
  4: { scale: 1.06, offsetYRatio: -0.07 },
  5: { scale: 1.0, offsetYRatio: -0.04 },
};

const ELEMENT_GLOW_COLOR: Record<SpriteElementFolder, string> = {
  fire: '#f43f5e',
  ice: '#38bdf8',
  lightning: '#facc15',
};

export function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  pixelated = false,
): void {
  if (!img.complete || img.naturalWidth === 0) return;
  const ir = img.naturalWidth / img.naturalHeight;
  const cr = w / h;
  let dw = w;
  let dh = h;
  let dx = x;
  let dy = y;
  if (ir > cr) {
    dw = h * ir;
    dx = x + (w - dw) * 0.5;
  } else {
    dh = w / ir;
    dy = y + (h - dh) * 0.5;
  }
  ctx.save();
  ctx.imageSmoothingEnabled = !pixelated;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

export function drawSpriteSheetSlime(
  ctx: CanvasRenderingContext2D,
  assets: PromoAssets,
  folder: SpriteElementFolder,
  starLevel: SlimeStarLevel,
  cx: number,
  cy: number,
  boxSize: number,
  t: number,
  mode: 'idle' | 'walk' | 'ranged' = 'idle',
  options?: {
    showStars?: boolean;
    stackCount?: number;
    glow?: boolean;
    phaseOffset?: number;
    bounce?: boolean;
  },
): void {
  const sheet = assets.sheets[folder][starLevel];
  const row = mode === 'idle' ? 0 : mode === 'walk' ? 1 : 2;
  const fps = mode === 'ranged' ? 12 : mode === 'walk' ? 10 : 8;
  const col = Math.floor((t + (options?.phaseOffset ?? 0)) * fps) % 6;

  // Fast aura halo matching SlimeSprite.tsx (zero gradient allocs per frame)
  if (options?.glow !== false) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 4.2 + (options?.phaseOffset ?? 0) * 3);
    const haloR = boxSize * (0.46 + starLevel * 0.04 + pulse * 0.07);
    const glowColor = ELEMENT_GLOW_COLOR[folder];
    ctx.save();
    ctx.fillStyle = glowColor;
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.arc(cx, cy, haloR * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const bounceOffset = options?.bounce
    ? Math.sin(t * 3.5 + (options.phaseOffset ?? 0) * 2) * (boxSize * 0.05)
    : 0;

  const drawSingle = (tx: number, ty: number, size: number, frameCol: number) => {
    const tf = SHEET_SCALE_BY_STAR[starLevel];
    const drawSize = size * tf.scale;
    const drawY = ty + size * tf.offsetYRatio + bounceOffset;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (sheet && sheet.complete && sheet.naturalWidth > 0) {
      // Exact 782x392 sheet geometry: 2px outer border + 6x128px frames with 2px gutters
      const sx = 2 + frameCol * 130;
      const sy = 2 + row * 130;
      ctx.drawImage(sheet, sx, sy, 128, 128, tx - drawSize * 0.5, drawY - drawSize * 0.5, drawSize, drawSize);
    } else {
      ctx.fillStyle = ELEMENT_GLOW_COLOR[folder];
      ctx.beginPath();
      ctx.arc(tx, ty, size * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const stackCount = Math.max(1, Math.min(3, options?.stackCount ?? 1));
  if (stackCount >= 2) {
    drawSingle(cx - boxSize * 0.15, cy - boxSize * 0.04, boxSize * 0.72, (col + 2) % 6);
    drawSingle(cx + boxSize * 0.15, cy + boxSize * 0.08, boxSize * 0.76, col);
    if (stackCount >= 3) {
      drawSingle(cx, cy + boxSize * 0.14, boxSize * 0.7, (col + 4) % 6);
    }
  } else {
    drawSingle(cx, cy, boxSize, col);
  }

  // Crisp gold star row matching SlimeSprite.tsx
  if (options?.showStars) {
    const starR = starLevel >= 5 ? 4.3 : starLevel === 4 ? 4.7 : 5.2;
    const gap = starR * 2.15;
    const startX = cx - ((starLevel - 1) * gap) * 0.5;
    const starY = cy - boxSize * 0.41 + bounceOffset * 0.5;
    for (let i = 0; i < starLevel; i++) {
      drawGoldStar(ctx, startX + i * gap, starY, starR);
    }
  }
}

export function drawGoldStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.save();
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = cx + Math.cos(ang) * rad;
    const py = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawPixelPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string | CanvasGradient,
  border: string,
  radius = 6,
  shadowOffsetY = 4,
): void {
  ctx.save();
  if (shadowOffsetY > 0) {
    ctx.fillStyle = 'rgba(6, 4, 20, 0.72)';
    ctx.beginPath();
    ctx.roundRect(x + 2, y + shadowOffsetY, w, h, radius);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawGlossButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: 'yellow' | 'blue' | 'purple' | 'emerald' | 'rose' | 'cyan',
  pressed = false,
): void {
  const colors = {
    yellow: { top: '#fde047', mid: '#facc15', bot: '#eab308', lip: '#92400e', border: '#78350f' },
    blue: { top: '#60a5fa', mid: '#3b82f6', bot: '#2563eb', lip: '#1e3a8a', border: '#1e3a8a' },
    purple: { top: '#c084fc', mid: '#9333ea', bot: '#7e22ce', lip: '#4c1d95', border: '#2e1065' },
    emerald: { top: '#4ade80', mid: '#22c55e', bot: '#16a34a', lip: '#14532d', border: '#14532d' },
    rose: { top: '#fb7185', mid: '#f43f5e', bot: '#e11d48', lip: '#881337', border: '#4c0519' },
    cyan: { top: '#38bdf8', mid: '#0284c7', bot: '#0369a1', lip: '#082f49', border: '#082f49' },
  }[palette];

  const dy = pressed ? 3 : 0;
  ctx.save();
  // Bottom 3D lip
  ctx.fillStyle = colors.lip;
  ctx.beginPath();
  ctx.roundRect(x, y + 4, w, h, 5);
  ctx.fill();

  const grad = ctx.createLinearGradient(x, y + dy, x, y + dy + h);
  grad.addColorStop(0, colors.top);
  grad.addColorStop(0.52, colors.mid);
  grad.addColorStop(1, colors.bot);
  ctx.fillStyle = grad;
  ctx.strokeStyle = colors.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y + dy, w, h, 5);
  ctx.fill();
  ctx.stroke();

  // Top crisp pixel highlight bar
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.fillRect(x + 4, y + dy + 2, w - 8, 3);
  ctx.restore();
}

export function drawOrichalcumCrystal(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  const r = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#a855f7';
  ctx.strokeStyle = '#3b0764';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.72, -r * 0.32);
  ctx.lineTo(r * 0.55, r * 0.65);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.55, r * 0.65);
  ctx.lineTo(-r * 0.72, -r * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(233, 213, 255, 0.72)';
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.72, -r * 0.32);
  ctx.lineTo(0, 0);
  ctx.lineTo(-r * 0.72, -r * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawCoinIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.save();
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(cx - r * 0.25, cy - r * 0.25, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeartIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  const s = size * 0.05;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = '#fb7185';
  ctx.strokeStyle = '#881337';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 8.5);
  ctx.bezierCurveTo(-8.5, 3, -11, -3, -6, -7);
  ctx.bezierCurveTo(-3, -9.5, 0, -6.5, 0, -4);
  ctx.bezierCurveTo(0, -6.5, 3, -9.5, 6, -7);
  ctx.bezierCurveTo(11, -3, 8.5, 3, 0, 8.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPointerHand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pressing = false,
): void {
  ctx.save();
  ctx.translate(x, y);
  const scale = pressing ? 0.86 : 1;
  ctx.scale(scale, scale);

  // Clean vector pointer hand scaled around fingertip at (0,0)
  ctx.translate(-18, -8);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(24, 38, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.8;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(18, 6);
  ctx.bezierCurveTo(15.8, 6, 14, 7.8, 14, 10);
  ctx.lineTo(14, 24);
  ctx.lineTo(10.4, 20.8);
  ctx.bezierCurveTo(8.8, 19.4, 6.4, 19.9, 5.4, 21.7);
  ctx.bezierCurveTo(4.5, 23.3, 5, 25.4, 6.5, 26.6);
  ctx.lineTo(17.1, 36.4);
  ctx.bezierCurveTo(18.7, 37.9, 20.9, 38.8, 23.2, 38.8);
  ctx.lineTo(31.5, 38.8);
  ctx.bezierCurveTo(36.2, 38.8, 40, 35, 40, 30.3);
  ctx.lineTo(40, 21);
  ctx.bezierCurveTo(40, 19, 38.4, 17.5, 36.5, 17.5);
  ctx.bezierCurveTo(35.3, 17.5, 34, 18.2, 33.4, 19);
  ctx.lineTo(31, 16);
  ctx.lineTo(22, 16);
  ctx.lineTo(22, 10);
  ctx.bezierCurveTo(22, 7.8, 20.2, 6, 18, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawChainLightning(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  t: number,
): void {
  const mx = (x1 + x2) * 0.5 + Math.sin(t * 45) * 14;
  const my = (y1 + y2) * 0.5 + Math.cos(t * 38) * 10;
  const qx = (mx + x2) * 0.5 - Math.cos(t * 50) * 10;
  const qy = (my + y2) * 0.5 + Math.sin(t * 42) * 8;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(mx, my);
  ctx.lineTo(qx, qy);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4.2;
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: PromoParticle[]): void {
  for (const p of particles) {
    const alpha = clamp01(p.ttl / p.maxTtl);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'ori') {
      drawOrichalcumCrystal(ctx, p.x, p.y, p.size * 1.9);
    } else if (p.kind === 'dollar') {
      ctx.font = `900 ${Math.round(p.size * 1.7)}px Nunito, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = 3.5;
      ctx.strokeText('$', p.x, p.y);
      ctx.fillStyle = '#4ade80';
      ctx.fillText('$', p.x, p.y);
    } else if (p.kind === 'gold') {
      drawCoinIcon(ctx, p.x, p.y, p.size * 0.65);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function resolveSpriteFolder(slimeId: string): SpriteElementFolder | null {
  const def = SLIME_MAP[slimeId];
  if (def?.spriteFolder) return def.spriteFolder;
  return null;
}

export function drawSlimeByCatalog(
  ctx: CanvasRenderingContext2D,
  assets: PromoAssets,
  slimeId: string,
  starLevel: SlimeStarLevel,
  cx: number,
  cy: number,
  boxSize: number,
  t: number,
  mode: 'idle' | 'walk' | 'ranged' = 'idle',
  options?: { showStars?: boolean; stackCount?: number; glow?: boolean; phaseOffset?: number },
): void {
  const folder = resolveSpriteFolder(slimeId);
  if (folder) {
    drawSpriteSheetSlime(ctx, assets, folder, starLevel, cx, cy, boxSize, t, mode, options);
    return;
  }
  const def = SLIME_MAP[slimeId];
  const fill = def?.primaryColor ?? '#4ade80';
  const stroke = def?.secondaryColor ?? '#15803d';
  const r = boxSize * 0.34;
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.1, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx - r * 0.32, cy, Math.max(1.8, r * 0.16), 0, Math.PI * 2);
  ctx.arc(cx + r * 0.32, cy, Math.max(1.8, r * 0.16), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (options?.showStars) {
    const starR = 4.5;
    const gap = starR * 2.1;
    const startX = cx - ((starLevel - 1) * gap) * 0.5;
    for (let i = 0; i < starLevel; i++) {
      drawGoldStar(ctx, startX + i * gap, cy - boxSize * 0.38, starR);
    }
  }
}

export function renderPromoFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  particles: PromoParticle[],
  assets: PromoAssets,
  director?: PromoDirectorState,
): void {
  ctx.clearRect(0, 0, w, h);

  if (t < 3.5) {
    renderLobbyIntro(ctx, w, h, t, assets);
  } else if (t < 20.6) {
    renderBattleShowcase(ctx, w, h, t, assets, director);
  } else if (t < 29.0) {
    renderP2EVaultShowcase(ctx, w, h, t, assets, director);
  } else {
    renderHeroEndCard(ctx, w, h, t, assets);
  }

  drawParticles(ctx, particles);

  // Ultra-thin bottom timeline bar
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(0, h - 4, w, 4);
  const barGrad = ctx.createLinearGradient(0, 0, w, 0);
  barGrad.addColorStop(0, '#38bdf8');
  barGrad.addColorStop(0.5, '#a855f7');
  barGrad.addColorStop(1, '#4ade80');
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, h - 4, w * clamp01(t / PROMO_TOTAL_DURATION_SEC), 4);
  ctx.restore();
}

function renderLobbyIntro(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  assets: PromoAssets,
): void {
  const cachedLobby = getCachedLobbyCanvas(assets, w, h);
  if (cachedLobby) {
    ctx.drawImage(cachedLobby, 0, 0);
  } else {
    drawCoverImage(ctx, assets.lobbyBg, 0, 0, w, h, true);
  }

  const topScrim = ctx.createLinearGradient(0, 0, 0, 180);
  topScrim.addColorStop(0, 'rgba(11, 14, 46, 0.72)');
  topScrim.addColorStop(1, 'rgba(11, 14, 46, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, w, 180);

  const botScrim = ctx.createLinearGradient(0, h - 240, 0, h);
  botScrim.addColorStop(0, 'rgba(8, 21, 36, 0)');
  botScrim.addColorStop(1, 'rgba(8, 21, 36, 0.85)');
  ctx.fillStyle = botScrim;
  ctx.fillRect(0, h - 240, w, 240);

  const pillW = 148;
  const pillY = 48;
  drawGlossButton(ctx, 24, pillY, pillW, 42, 'yellow');
  ctx.fillStyle = '#451a03';
  ctx.font = "900 17px Nunito, system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText('5/5 FULL', 24 + pillW * 0.56, pillY + 27);

  drawGlossButton(ctx, 196, pillY, pillW, 42, 'purple');
  drawOrichalcumCrystal(ctx, 222, pillY + 21, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('49,400', 284, pillY + 27);

  drawGlossButton(ctx, 368, pillY, pillW, 42, 'cyan');
  ctx.fillStyle = '#ffffff';
  ctx.fillText('1,250', 446, pillY + 27);

  if (assets.logo.complete && assets.logo.naturalWidth > 0) {
    const logoW = 350;
    const logoH = (logoW * assets.logo.naturalHeight) / assets.logo.naturalWidth;
    const bounce = Math.sin(t * 3) * 4;
    ctx.drawImage(assets.logo, (w - logoW) * 0.5, 118 + bounce, logoW, logoH);
  }

  ctx.save();
  ctx.fillStyle = 'rgba(6, 78, 59, 0.45)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, 620, 175, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawSpriteSheetSlime(ctx, assets, 'ice', 2, 146, 536, 134, t, 'idle', {
    glow: true,
    phaseOffset: 0.25,
    bounce: true,
  });
  drawSpriteSheetSlime(ctx, assets, 'fire', 2, 394, 536, 134, t, 'idle', {
    glow: true,
    phaseOffset: 0.5,
    bounce: true,
  });
  drawSpriteSheetSlime(ctx, assets, 'lightning', 3, 270, 552, 180, t, 'idle', {
    glow: true,
    phaseOffset: 0,
    bounce: true,
  });

  // Huge Yellow INFINITE x1 CTA matching LobbyScreen.tsx
  const pressing = t >= 2.18 && t <= 2.48;
  const ctaW = 330;
  const ctaH = 74;
  const ctaX = (w - ctaW) * 0.5;
  const ctaY = 736;
  drawGlossButton(ctx, ctaX, ctaY, ctaW, ctaH, 'yellow', pressing);

  ctx.save();
  ctx.fillStyle = '#451a03';
  ctx.font = "900 32px Nunito, system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText('INFINITE', ctaX + 126, ctaY + 48 + (pressing ? 3 : 0));

  ctx.fillStyle = 'rgba(69, 26, 3, 0.92)';
  ctx.beginPath();
  ctx.roundRect(ctaX + 216, ctaY + 20 + (pressing ? 3 : 0), 86, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.font = "900 18px Nunito, system-ui, sans-serif";
  ctx.fillText('x1', ctaX + 259, ctaY + 43 + (pressing ? 3 : 0));
  ctx.restore();

  // Bottom bar: SHOP | EXCHANGE | MARKET
  drawPixelPanel(ctx, 18, 846, w - 36, 78, 'rgba(15, 19, 56, 0.92)', 'rgba(100, 116, 196, 0.6)', 18, 4);
  const navLabels = [
    { label: 'SHOP', col: '#0ea5e9' },
    { label: 'EXCHANGE', col: '#a855f7' },
    { label: 'MARKET', col: '#10b981' },
  ];
  navLabels.forEach((n, idx) => {
    const bx = 30 + idx * 162;
    drawPixelPanel(ctx, bx, 858, 152, 54, 'rgba(15, 23, 42, 0.72)', n.col, 12, 0);
    ctx.fillStyle = '#ffffff';
    ctx.font = "900 15px Nunito, system-ui, sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText(n.label, bx + 76, 891);
  });

  if (t >= 1.5 && t <= 2.75) {
    const enter = easeOutCubic((t - 1.5) / 0.45);
    drawPointerHand(ctx, lerp(340, 270, enter), lerp(850, 778, enter), pressing);
  }
}

function renderBattleShowcase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  assets: PromoAssets,
  director?: PromoDirectorState,
): void {
  const battle: BattleState | undefined = director?.battle;
  const mobileTab = director?.mobileTab ?? 'inspector';

  if (!assets.cachedBattleBgCanvas && typeof document !== 'undefined') {
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    if (octx) {
      const bg = octx.createRadialGradient(w * 0.5, h * 0.1, 30, w * 0.5, h * 0.45, h * 0.9);
      bg.addColorStop(0, '#2b1a63');
      bg.addColorStop(0.58, '#150c30');
      bg.addColorStop(1, '#0b061c');
      octx.fillStyle = bg;
      octx.fillRect(0, 0, w, h);
      assets.cachedBattleBgCanvas = off;
    }
  }
  if (assets.cachedBattleBgCanvas) {
    ctx.drawImage(assets.cachedBattleBgCanvas, 0, 0);
  }

  // Exact BattleScreen.tsx Header Bar (2-row wrapped mobile header)
  const round = battle?.round ?? 4;
  const isBossRound = round % 10 === 0;
  const timerSec = Math.max(0, Math.ceil(battle?.roundTimer ?? 32));
  const remainingTotal = (battle?.enemies.length ?? 0) + (battle?.enemiesRemainingInWave ?? 0);

  drawPixelPanel(ctx, 0, 0, w, 92, 'rgba(2, 6, 23, 0.8)', 'rgba(129, 140, 248, 0.25)', 0, 0);

  // Header Row 1: Round pill, Hearts, Squad count
  const waveGrad = ctx.createLinearGradient(12, 8, 224, 8);
  waveGrad.addColorStop(0, isBossRound ? '#be123c' : '#4f46e5');
  waveGrad.addColorStop(1, isBossRound ? '#b45309' : '#7e22ce');
  drawPixelPanel(ctx, 12, 8, 222, 38, waveGrad, isBossRound ? '#fcd34d' : 'rgba(165, 180, 252, 0.45)', 10, 0);
  ctx.fillStyle = '#ffffff';
  ctx.font = "900 14px Nunito, system-ui, sans-serif";
  ctx.textAlign = 'left';
  ctx.fillText(`ROUND ${round}${isBossRound ? ' BOSS' : ''}`, 22, 24);
  ctx.fillStyle = 'rgba(224, 231, 255, 0.9)';
  ctx.font = "800 10px Nunito, system-ui, sans-serif";
  ctx.fillText(`${remainingTotal} Left · ${isBossRound ? 'Boss Wave' : `Boss Rd ${Math.ceil(round / 10) * 10}`}`, 22, 38);

  drawPixelPanel(ctx, 174, 13, 52, 28, 'rgba(2, 6, 23, 0.72)', 'transparent', 8, 0);
  ctx.fillStyle = '#fde047';
  ctx.font = "900 13px Nunito, system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText(`0:${String(timerSec).padStart(2, '0')}`, 200, 32);

  drawPixelPanel(ctx, 242, 10, 68, 34, 'rgba(15, 23, 42, 0.9)', 'rgba(251, 113, 133, 0.4)', 9, 0);
  drawHeartIcon(ctx, 260, 27, 15);
  ctx.fillStyle = '#fecdd3';
  ctx.font = "900 13px Nunito, system-ui, sans-serif";
  ctx.textAlign = 'left';
  ctx.fillText(`x${battle?.hearts ?? 10}`, 274, 32);

  drawPixelPanel(ctx, 318, 10, 74, 34, 'rgba(15, 23, 42, 0.9)', 'rgba(56, 189, 248, 0.4)', 9, 0);
  ctx.fillStyle = '#e0f2fe';
  ctx.textAlign = 'center';
  ctx.fillText(`${battle?.gridSlimes.length ?? 0}/10`, 355, 32);

  // Header Row 2: Orichalcum, Gold, x2 Speed
  drawPixelPanel(ctx, 200, 50, 96, 34, 'rgba(15, 23, 42, 0.9)', 'rgba(192, 132, 252, 0.45)', 9, 0);
  drawOrichalcumCrystal(ctx, 218, 67, 16);
  ctx.fillStyle = '#f3e8ff';
  ctx.font = "900 13px Nunito, system-ui, sans-serif";
  ctx.textAlign = 'left';
  ctx.fillText((battle?.orichalcumEarned ?? 0).toLocaleString(), 234, 72);

  drawPixelPanel(ctx, 304, 50, 106, 34, 'rgba(15, 23, 42, 0.9)', 'rgba(250, 204, 21, 0.55)', 9, 0);
  drawCoinIcon(ctx, 322, 67, 8);
  ctx.fillStyle = '#fde68a';
  ctx.fillText((battle?.gold ?? 0).toLocaleString(), 336, 72);

  const spd = battle?.speedMultiplier ?? 1;
  drawGlossButton(ctx, 418, 50, 54, 34, spd === 2 ? 'yellow' : 'emerald');
  ctx.fillStyle = spd === 2 ? '#451a03' : '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = "900 13px Nunito, system-ui, sans-serif";
  ctx.fillText(`x${spd}`, 445, 72);

  drawPixelPanel(ctx, 480, 50, 44, 34, '#4f46e5', 'rgba(199, 210, 254, 0.45)', 9, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(496, 60, 4, 14);
  ctx.fillRect(504, 60, 4, 14);

  // === REAL 8x4 CASTLE STONE ARENA ===
  const arenaX = 12;
  const arenaY = 104;
  const arenaW = w - 24;
  const arenaH = 408;

  const arenaGrad = ctx.createLinearGradient(0, arenaY, 0, arenaY + arenaH);
  arenaGrad.addColorStop(0, '#171238');
  arenaGrad.addColorStop(0.5, '#1b1542');
  arenaGrad.addColorStop(1, '#120d2c');
  drawPixelPanel(ctx, arenaX, arenaY, arenaW, arenaH, arenaGrad, 'rgba(165, 180, 252, 0.35)', 14, 5);

  ctx.save();
  ctx.strokeStyle = 'rgba(165, 180, 252, 0.3)';
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(arenaX + 14, arenaY + 14, arenaW - 28, arenaH - 28);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = 'rgba(199, 210, 254, 0.55)';
  ctx.font = "900 12px Nunito, system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText('›  ›  ›', w * 0.5, arenaY + 16);
  ctx.fillText('‹  ‹  ‹', w * 0.5, arenaY + arenaH - 6);
  ctx.restore();

  const wallX = arenaX + 42;
  const wallY = arenaY + 48;
  const wallW = arenaW - 84;
  const wallH = arenaH - 96;
  const wallGrad = ctx.createLinearGradient(0, wallY, 0, wallY + wallH);
  wallGrad.addColorStop(0, '#9bb4f0');
  wallGrad.addColorStop(0.5, '#6c85cc');
  wallGrad.addColorStop(1, '#465b99');
  drawPixelPanel(ctx, wallX, wallY, wallW, wallH, wallGrad, 'rgba(213, 226, 255, 0.72)', 10, 4);

  const gridX = wallX + 9;
  const gridY = wallY + 9;
  const gridW = wallW - 18;
  const gridH = wallH - 18;
  ctx.fillStyle = '#120929';
  ctx.fillRect(gridX, gridY, gridW, gridH);

  const gap = 4;
  const tileW = (gridW - gap * (GRID_COLS + 1)) / GRID_COLS;
  const tileH = (gridH - gap * (GRID_ROWS + 1)) / GRID_ROWS;

  const laneLeft = (arenaX + 2 + wallX) * 0.5;
  const laneRight = (wallX + wallW + (arenaX + arenaW - 2)) * 0.5;
  const laneTop = (arenaY + 2 + wallY) * 0.5;
  const laneBottom = (wallY + wallH + (arenaY + arenaH - 2)) * 0.5;

  const toArenaPx = (lx: number, ly: number) => ({
    x:
      lx < 0
        ? gridX + (lx / TRACK_MIN_X) * (laneLeft - gridX)
        : lx > GRID_COLS
          ? gridX + gridW + ((lx - GRID_COLS) / (TRACK_MAX_X - GRID_COLS)) * (laneRight - (gridX + gridW))
          : gridX + (lx / GRID_COLS) * gridW,
    y:
      ly < 0
        ? gridY + (ly / TRACK_MIN_Y) * (laneTop - gridY)
        : ly > GRID_ROWS
          ? gridY + gridH + ((ly - GRID_ROWS) / (TRACK_MAX_Y - GRID_ROWS)) * (laneBottom - (gridY + gridH))
          : gridY + (ly / GRID_ROWS) * gridH,
  });

  const dragVis = director?.dragVisual ?? null;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const tx = gridX + gap + c * (tileW + gap);
      const ty = gridY + gap + r * (tileH + gap);
      const dark = (r + c) % 2 === 0;
      const occupant = battle?.gridSlimes.find((s) => s.row === r && s.col === c);
      const isSelected = Boolean(occupant && occupant.id === battle?.selectedSlimeId);
      const isDropTarget = Boolean(dragVis && dragVis.toRow === r && dragVis.toCol === c);

      ctx.save();
      ctx.fillStyle = isDropTarget
        ? '#059669'
        : isSelected
          ? '#5636a8'
          : dark
            ? '#2f205e'
            : '#3e2b79';
      ctx.strokeStyle = isDropTarget
        ? '#6ee7b7'
        : isSelected
          ? '#fde047'
          : 'rgba(199, 210, 254, 0.16)';
      ctx.lineWidth = isDropTarget || isSelected ? 2 : 1;
      ctx.beginPath();
      ctx.roundRect(tx, ty, tileW, tileH, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Draw Grid Slimes directly from BattleState
  for (const gs of battle?.gridSlimes ?? []) {
    if (dragVis && gs.id === dragVis.sourceId) continue;
    const cx = gridX + gap + gs.col * (tileW + gap) + tileW * 0.5;
    const cy = gridY + gap + gs.row * (tileH + gap) + tileH * 0.5;
    drawSlimeByCatalog(
      ctx,
      assets,
      gs.slimeId,
      gs.starLevel,
      cx,
      cy + 2,
      Math.min(tileW, tileH) * 0.92,
      t,
      gs.attackAnimTimer > 0 ? 'ranged' : 'idle',
      { showStars: true, stackCount: gs.stackCount ?? 1, glow: true },
    );
    if ((gs.stackCount ?? 1) > 1 && gs.starLevel < 5) {
      const bx = cx + tileW * 0.16;
      const by = cy + tileH * 0.24;
      ctx.save();
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(bx - 12, by - 7, 24, 14, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = "900 9px Nunito, system-ui, sans-serif";
      ctx.textAlign = 'center';
      ctx.fillText(`${gs.stackCount}/3`, bx, by + 3);
      ctx.restore();
    }
  }

  // Selected Slime White Range Circle
  if (battle?.selectedSlimeId) {
    const sel = battle.gridSlimes.find((s) => s.id === battle.selectedSlimeId);
    const selDef = sel ? SLIME_MAP[sel.slimeId] : null;
    if (sel && selDef) {
      const rng = getEffectiveSlimeRange(selDef, sel.starLevel);
      const ctr = toArenaPx(sel.col + 0.5, sel.row + 0.5);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ctr.x, ctr.y, rng * (gridW / GRID_COLS), rng * (gridH / GRID_ROWS), 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4 Cyan Corner Crystal Braziers
  const corners = [
    { x: wallX + 2, y: wallY + 2 },
    { x: wallX + wallW - 2, y: wallY + 2 },
    { x: wallX + 2, y: wallY + wallH - 2 },
    { x: wallX + wallW - 2, y: wallY + wallH - 2 },
  ];
  for (const cn of corners) {
    ctx.save();
    ctx.translate(cn.x, cn.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#bae6fd';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.strokeRect(-5, -5, 10, 10);
    ctx.restore();
  }

  // Real Enemies from stepBattleSimulation rendered with uploaded pixel-art spritesheets
  for (const enemy of battle?.enemies ?? []) {
    const lateralScale = enemy.x >= 0 && enemy.x <= GRID_COLS ? 0.25 : 0.5;
    const p = toArenaPx(enemy.x, enemy.y + enemy.yOffset * lateralScale);
    const enBoss = isBossEnemyVariant(enemy.variant);
    const baseR = enBoss ? 20 : enemy.variant === 'armored' || enemy.variant === 'berserker' ? 14 : 11;
    const { cx, cy } = clampEnemyToPerimeterLane(
      p.x,
      p.y,
      baseR,
      enemy.x,
      enemy.y,
      GRID_COLS,
      GRID_ROWS,
      {
        minX: arenaX + 2,
        minY: arenaY + 2,
        maxX: arenaX + arenaW - 2,
        maxY: arenaY + arenaH - 2,
        wallLeft: wallX,
        wallTop: wallY,
        wallRight: wallX + wallW,
        wallBottom: wallY + wallH,
      },
    );
    drawEnemySpriteOnCanvas(
      ctx,
      enemy.variant,
      cx,
      cy,
      baseR,
      t,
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
        sheetOverride: assets.enemySheets?.[enemy.variant],
        showBossHpNumber: false,
        arenaTopY: arenaY + 2,
      },
    );
  }

  // Real Projectiles
  for (const proj of battle?.projectiles ?? []) {
    const p = toArenaPx(proj.x, proj.y);
    ctx.save();
    ctx.fillStyle = proj.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x - 1.5, p.y - 1.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Real Chain Lightning Arcs
  for (const arc of battle?.lightningArcs ?? []) {
    if (arc.points.length < 2) continue;
    for (let i = 1; i < arc.points.length; i++) {
      const a = toArenaPx(arc.points[i - 1].x, arc.points[i - 1].y);
      const b = toArenaPx(arc.points[i].x, arc.points[i].y);
      drawChainLightning(ctx, a.x, a.y, b.x, b.y, t);
    }
  }

  // Real Floating Bubbles
  ctx.textAlign = 'center';
  for (const bub of battle?.floatingBubbles ?? []) {
    if (bub.x > GRID_COLS + 1.0) continue;
    const alpha = clamp01(bub.ttl / bub.maxTtl);
    const rp = toArenaPx(bub.x, bub.y);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = "900 12px Nunito, system-ui, sans-serif";
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.2;
    ctx.strokeText(bub.text, clamp01(rp.x / w) * w, Math.max(arenaY + 20, rp.y));
    ctx.fillStyle = bub.color;
    ctx.fillText(bub.text, clamp01(rp.x / w) * w, Math.max(arenaY + 20, rp.y));
    ctx.restore();
  }

  // === COMMAND BAR: SUMMON [100] | SELL (DRAG) ===
  const barY = 524;
  const summonPress = Boolean(director?.pointerTarget.kind === 'battle-summon' && director.pressing);
  drawGlossButton(ctx, 12, barY, 332, 54, 'blue', summonPress);
  ctx.fillStyle = '#ffffff';
  ctx.font = "900 19px Nunito, system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText('SUMMON', 124, barY + 34 + (summonPress ? 3 : 0));

  ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
  ctx.beginPath();
  ctx.roundRect(192, barY + 12 + (summonPress ? 3 : 0), 82, 30, 15);
  ctx.fill();
  drawCoinIcon(ctx, 212, barY + 27 + (summonPress ? 3 : 0), 8);
  ctx.fillStyle = '#fde047';
  ctx.font = "900 15px Nunito, system-ui, sans-serif";
  ctx.fillText('100', 244, barY + 33 + (summonPress ? 3 : 0));

  drawGlossButton(ctx, 354, barY, 174, 54, 'rose');
  ctx.fillStyle = '#ffffff';
  ctx.font = "900 14px Nunito, system-ui, sans-serif";
  ctx.fillText('SELL (DRAG)', 441, barY + 32);

  // === BOTTOM 3-TAB DOCK: Guardian | Forge | Mine (x/5) ===
  const tabY = 592;
  const tabW = (w - 36) / 3;
  drawPixelPanel(ctx, 12, tabY - 4, w - 24, 44, 'rgba(2, 6, 23, 0.8)', 'rgba(129, 140, 248, 0.25)', 12, 0);
  const mineActiveCount = (battle?.mineSlots ?? []).filter((m) => m.assignedSlimeId).length;
  const tabs: Array<{ id: 'inspector' | 'forge' | 'mine'; label: string }> = [
    { id: 'inspector', label: `Guardian ${battle?.selectedSlimeId ? '•' : ''}` },
    { id: 'forge', label: 'Forge ↑' },
    { id: 'mine', label: `Mine (${mineActiveCount}/5)` },
  ];
  tabs.forEach((tb, idx) => {
    const active = mobileTab === tb.id;
    const tx = 18 + idx * tabW;
    drawPixelPanel(
      ctx,
      tx,
      tabY + 1,
      tabW - 6,
      34,
      active ? '#4f46e5' : 'transparent',
      active ? '#818cf8' : 'transparent',
      10,
      0,
    );
    ctx.fillStyle = active ? '#ffffff' : 'rgba(199, 210, 254, 0.75)';
    ctx.font = "900 13px Nunito, system-ui, sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText(tb.label, tx + (tabW - 6) * 0.5, tabY + 23);
  });

  // Active Dock Card (Selected Guardian | Citadel Forge | Crystal Gold Mine)
  const cardY = 644;
  const cardH = 304;
  drawPixelPanel(ctx, 12, cardY, w - 24, cardH, 'rgba(15, 23, 42, 0.88)', 'rgba(129, 140, 248, 0.3)', 14, 4);

  if (mobileTab === 'forge') {
    ctx.fillStyle = '#fde047';
    ctx.font = "900 16px Nunito, system-ui, sans-serif";
    ctx.textAlign = 'left';
    ctx.fillText('Citadel Forge', 28, cardY + 32);
    ctx.fillStyle = '#c7d2fe';
    ctx.textAlign = 'right';
    ctx.font = "900 12px Nunito, system-ui, sans-serif";
    ctx.fillText(`Max Lv.${BATTLE_UPGRADE_MAX_LEVEL}`, w - 28, cardY + 32);

    const ups = [
      { label: 'ATK Power', lv: battle?.upgrades.atkLevel ?? 1, bg: 'rgba(244,63,94,0.18)', br: '#fb7185' },
      { label: 'ATK Speed', lv: battle?.upgrades.spdLevel ?? 1, bg: 'rgba(20,184,166,0.18)', br: '#2dd4bf' },
      { label: 'Gold Rush', lv: battle?.upgrades.goldLevel ?? 1, bg: 'rgba(245,158,11,0.18)', br: '#fbbf24' },
    ];
    ups.forEach((up, idx) => {
      const ux = 24 + idx * 166;
      drawPixelPanel(ctx, ux, cardY + 52, 158, 224, up.bg, up.br, 10, 0);
      ctx.fillStyle = '#ffffff';
      ctx.font = "900 15px Nunito, system-ui, sans-serif";
      ctx.textAlign = 'center';
      ctx.fillText(up.label, ux + 79, cardY + 128);
      ctx.fillStyle = '#6ee7b7';
      ctx.font = "900 14px Nunito, system-ui, sans-serif";
      ctx.fillText(`Lv.${getBattleUpgradePurchasedLevel(up.lv)}`, ux + 79, cardY + 168);
      ctx.fillStyle = '#fde047';
      const cost = getBattleUpgradeCost(up.lv);
      ctx.fillText(isBattleUpgradeMaxed(up.lv) ? 'MAX' : `${cost}G`, ux + 79, cardY + 198);
    });
  } else if (mobileTab === 'mine') {
    ctx.fillStyle = '#e0e7ff';
    ctx.font = "900 16px Nunito, system-ui, sans-serif";
    ctx.textAlign = 'left';
    ctx.fillText('Crystal Gold Mine', 28, cardY + 32);

    const bayW = 92;
    const bayY = cardY + 62;
    (battle?.mineSlots ?? []).forEach((slot, idx) => {
      const bx = 26 + idx * 98;
      drawPixelPanel(
        ctx,
        bx,
        bayY,
        bayW,
        150,
        slot.assignedSlimeId ? 'rgba(69, 26, 3, 0.5)' : 'rgba(2, 6, 23, 0.8)',
        slot.assignedSlimeId ? '#fbbf24' : '#475569',
        10,
        2,
      );
      if (!slot.unlocked) {
        ctx.fillStyle = '#fde68a';
        ctx.font = "900 13px Nunito, system-ui, sans-serif";
        ctx.textAlign = 'center';
        ctx.fillText(`${slot.unlockCost}G`, bx + bayW * 0.5, bayY + 86);
      } else if (slot.assignedSlimeId) {
        drawSlimeByCatalog(
          ctx,
          assets,
          slot.assignedSlimeId,
          slot.assignedStarLevel,
          bx + bayW * 0.5,
          bayY + 62,
          56,
          t,
          'walk',
          { showStars: true, glow: false },
        );
        ctx.fillStyle = '#020617';
        ctx.fillRect(bx + 10, bayY + 122, bayW - 20, 10);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(bx + 11, bayY + 123, (bayW - 22) * clamp01(slot.progress), 8);
      } else {
        ctx.fillStyle = '#c7d2fe';
        ctx.font = "800 12px Nunito, system-ui, sans-serif";
        ctx.textAlign = 'center';
        ctx.fillText('+Mine', bx + bayW * 0.5, bayY + 80);
      }
    });
  } else {
    // Selected Guardian Inspector Card matching BattleScreen.tsx!
    ctx.fillStyle = '#a5b4fc';
    ctx.font = "900 12px Nunito, system-ui, sans-serif";
    ctx.textAlign = 'left';
    ctx.fillText('SELECTED GUARDIAN', 28, cardY + 28);

    const sel = battle?.gridSlimes.find((s) => s.id === battle.selectedSlimeId) ?? battle?.gridSlimes[0];
    const selDef = sel ? SLIME_MAP[sel.slimeId] : null;
    if (sel && selDef && battle) {
      const stats = getEffectiveSlimeStats(
        selDef,
        sel.starLevel,
        director?.profile.ownedSlimes[sel.slimeId],
        battle.upgrades,
        sel.stackCount ?? 1,
        battle.operatorAtkBonusPct,
      );
      drawPixelPanel(ctx, 28, cardY + 46, 74, 74, '#140b2e', 'rgba(165, 180, 252, 0.4)', 10, 0);
      drawSlimeByCatalog(ctx, assets, sel.slimeId, sel.starLevel, 65, cardY + 84, 58, t, 'idle', {
        showStars: true,
        stackCount: sel.stackCount ?? 1,
      });

      ctx.fillStyle = '#ffffff';
      ctx.font = "900 20px Nunito, system-ui, sans-serif";
      ctx.textAlign = 'left';
      ctx.fillText(selDef.name, 118, cardY + 74);
      ctx.fillStyle = '#fde047';
      ctx.font = "800 14px Nunito, system-ui, sans-serif";
      ctx.fillText(`${selDef.element} · ${sel.starLevel}★ Tier`, 118, cardY + 100);

      drawPixelPanel(ctx, 28, cardY + 136, w - 56, 72, '#140b2e', 'rgba(99, 102, 241, 0.25)', 10, 0);
      const cols = [
        { k: 'ATK', v: String(stats.atk), c: '#fda4af' },
        { k: 'SPD', v: String(stats.spd), c: '#5eead4' },
        { k: 'RNG', v: stats.range.toFixed(1), c: '#7dd3fc' },
        { k: 'CRIT', v: `${stats.critChance}%`, c: '#fde047' },
      ];
      cols.forEach((st, idx) => {
        const sx = 28 + ((w - 56) / 4) * (idx + 0.5);
        ctx.fillStyle = '#a5b4fc';
        ctx.font = "800 11px Nunito, system-ui, sans-serif";
        ctx.textAlign = 'center';
        ctx.fillText(st.k, sx, cardY + 158);
        ctx.fillStyle = st.c;
        ctx.font = "900 18px Nunito, system-ui, sans-serif";
        ctx.fillText(st.v, sx, cardY + 188);
      });

      const fx = getEffectiveSlimeEffect(selDef, sel.starLevel);
      drawPixelPanel(ctx, 28, cardY + 222, w - 56, 56, '#140b2e', 'rgba(251, 113, 133, 0.4)', 10, 0);
      ctx.fillStyle = '#fde047';
      ctx.font = "900 13px Nunito, system-ui, sans-serif";
      ctx.textAlign = 'left';
      ctx.fillText(
        sel.starLevel >= 5
          ? 'MAX 5★ Guardian Tier Reached'
          : `${fx.type.replace('_', ' ').toUpperCase()} · ${fx.chancePct}% · Stack ${sel.stackCount ?? 1}/3`,
        44,
        cardY + 255,
      );
    }
  }

  // Dragging Ghost Slime + Finger Pointer
  if (dragVis) {
    const p = lerp(0, 1, dragVis.progress);
    const fromX = gridX + gap + dragVis.fromCol * (tileW + gap) + tileW * 0.5;
    const fromY = gridY + gap + dragVis.fromRow * (tileH + gap) + tileH * 0.5;
    const toX = gridX + gap + dragVis.toCol * (tileW + gap) + tileW * 0.5;
    const toY = gridY + gap + dragVis.toRow * (tileH + gap) + tileH * 0.5;
    const dx = lerp(fromX, toX, easeInOutQuad(p));
    const dy = lerp(fromY, toY, easeInOutQuad(p));
    drawSlimeByCatalog(ctx, assets, dragVis.slimeId, dragVis.starLevel, dx, dy, tileW, t, 'idle', {
      showStars: true,
    });
    drawPointerHand(ctx, dx + 4, dy + 10, true);
  } else if (director?.pointerTarget.kind === 'battle-summon') {
    drawPointerHand(ctx, 178, barY + 28, director.pressing);
  } else if (director?.pointerTarget.kind === 'battle-speed') {
    drawPointerHand(ctx, 445, 67, director.pressing);
  }
}

function renderP2EVaultShowcase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  _t: number,
  assets: PromoAssets,
  director?: PromoDirectorState,
): void {
  const profile = director?.profile;
  const vaultAmt = profile ? getTotalVaultOrichalcum(profile) : 400;
  const readyAmt = profile ? profile.orichalcumReady : 50000;
  const usdVal = profile ? profile.usdBalance : 50;
  const hasPass = profile ? profile.hasEarnerPass : true;
  const ageDays = profile ? getAccountAgeDays(profile.accountCreatedAtMs) : 75;
  const cap = getDailyUnlockCap(ageDays);

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#3b0764');
  bg.addColorStop(0.5, '#0f172a');
  bg.addColorStop(1, '#020617');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Header matching SubScreenHeader
  drawPixelPanel(ctx, 0, 0, w, 64, 'rgba(2, 6, 23, 0.85)', 'rgba(168, 85, 247, 0.35)', 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.font = "900 18px Nunito, system-ui, sans-serif";
  ctx.textAlign = 'left';
  ctx.fillText('Operator Exchange', 24, 39);

  // 3 Top Balance Cards
  const cw = (w - 48) / 3;
  const cards = [
    { label: 'HARVEST VAULT', val: vaultAmt.toLocaleString(), col: '#c084fc' },
    { label: 'READY BALANCE', val: readyAmt.toLocaleString(), col: '#38bdf8' },
    { label: 'USD BALANCE', val: `$${usdVal.toFixed(2)}`, col: '#34d399' },
  ];
  cards.forEach((cd, idx) => {
    const cx = 14 + idx * (cw + 10);
    drawPixelPanel(ctx, cx, 84, cw, 110, 'rgba(30, 41, 59, 0.9)', cd.col, 14, 4);
    ctx.fillStyle = cd.col;
    ctx.font = "900 10px Nunito, system-ui, sans-serif";
    ctx.textAlign = 'left';
    ctx.fillText(cd.label, cx + 12, 108);
    ctx.fillStyle = '#ffffff';
    ctx.font = "900 22px Nunito, system-ui, sans-serif";
    ctx.fillText(cd.val, cx + 12, 148);
  });

  // Daily Unlock Cap Card
  drawPixelPanel(ctx, 14, 214, w - 28, 165, 'rgba(30, 41, 59, 0.9)', '#475569', 16, 4);
  ctx.fillStyle = '#fde047';
  ctx.font = "900 12px Nunito, system-ui, sans-serif";
  ctx.fillText(`ACCOUNT AGE: DAY ${ageDays}`, 30, 242);
  ctx.fillStyle = '#ffffff';
  ctx.font = "900 17px Nunito, system-ui, sans-serif";
  ctx.fillText("Today's Vault → Ready Unlock Progress", 30, 268);

  drawGlossButton(ctx, 30, 286, 178, 36, hasPass ? 'emerald' : 'rose');
  ctx.fillStyle = '#ffffff';
  ctx.font = "900 12px Nunito, system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText(hasPass ? 'Earner Pass: ACTIVE' : 'Unlock Pass ($1)', 119, 309);

  ctx.fillStyle = '#020617';
  ctx.fillRect(30, 342, w - 60, 14);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(32, 344, (w - 64) * clamp01(cap > 0 ? 0.75 : 0), 10);

  // Exchange Card
  drawPixelPanel(ctx, 14, 400, w - 28, 224, 'rgba(30, 41, 59, 0.9)', 'rgba(192, 132, 252, 0.45)', 16, 4);
  ctx.fillStyle = '#ffffff';
  ctx.font = "900 18px Nunito, system-ui, sans-serif";
  ctx.textAlign = 'left';
  ctx.fillText('Exchange Ready Ori', 30, 434);
  ctx.fillStyle = '#d8b4fe';
  ctx.textAlign = 'right';
  ctx.font = "800 13px Nunito, system-ui, sans-serif";
  ctx.fillText(`${ORI_PER_USD.toLocaleString()} Ori = $1`, w - 30, 434);

  drawPixelPanel(ctx, 30, 464, w - 60, 48, '#020617', '#475569', 10, 0);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.font = "900 18px Nunito, system-ui, sans-serif";
  ctx.fillText('50000', 46, 495);

  const pressEx = director?.pointerTarget.kind === 'exchange-submit' && director.pressing;
  drawGlossButton(ctx, 30, 540, w - 60, 56, 'purple', pressEx);
  ctx.fillStyle = '#ffffff';
  ctx.font = "900 17px Nunito, system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText(hasPass ? 'Exchange for $5.00' : 'Locked — Buy $1 Earner Pass', w * 0.5, 574 + (pressEx ? 3 : 0));

  if (assets.logo.complete && assets.logo.naturalWidth > 0) {
    const logoW = 190;
    const logoH = (logoW * assets.logo.naturalHeight) / assets.logo.naturalWidth;
    ctx.drawImage(assets.logo, (w - logoW) * 0.5, 845, logoW, logoH);
  }
}

function renderHeroEndCard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  assets: PromoAssets,
): void {
  // Real Pixel Fortress Mobile Backdrop (cached at 540x960)
  const cachedLobby = getCachedLobbyCanvas(assets, w, h);
  if (cachedLobby) {
    ctx.drawImage(cachedLobby, 0, 0);
  } else {
    drawCoverImage(ctx, assets.lobbyBg, 0, 0, w, h, true);
  }

  const scrim = ctx.createLinearGradient(0, 0, 0, h);
  scrim.addColorStop(0, 'rgba(11, 14, 46, 0.65)');
  scrim.addColorStop(0.48, 'rgba(15, 23, 42, 0.15)');
  scrim.addColorStop(1, 'rgba(8, 21, 36, 0.88)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, w, h);

  // Logo
  if (assets.logo.complete && assets.logo.naturalWidth > 0) {
    const logoW = 340;
    const logoH = (logoW * assets.logo.naturalHeight) / assets.logo.naturalWidth;
    ctx.drawImage(assets.logo, (w - logoW) * 0.5, 48, logoW, logoH);
  }

  // Glowing Reward Badge ($50.00)
  drawPixelPanel(ctx, (w - 248) * 0.5, 224, 248, 56, 'rgba(6, 78, 59, 0.88)', '#6ee7b7', 8, 4);
  drawOrichalcumCrystal(ctx, w * 0.5 - 78, 252, 26);
  ctx.fillStyle = '#a7f3d0';
  ctx.font = "900 22px Nunito, system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText('⇄', w * 0.5 - 38, 260);
  ctx.fillStyle = '#6ee7b7';
  ctx.font = "900 32px Nunito, system-ui, sans-serif";
  ctx.textAlign = 'left';
  ctx.fillText('$50.00', w * 0.5 - 14, 263);

  // Meadow shadow
  ctx.fillStyle = 'rgba(6, 78, 59, 0.5)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, 636, 195, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Real 5* Hero Trio (Ice b5, Lightning b5, Fire b5 spritesheets!)
  drawSpriteSheetSlime(ctx, assets, 'ice', 5, 132, 540, 144, t, 'idle', {
    showStars: true,
    glow: true,
    phaseOffset: 0.2,
    bounce: true,
  });
  drawSpriteSheetSlime(ctx, assets, 'lightning', 5, 408, 540, 144, t, 'idle', {
    showStars: true,
    glow: true,
    phaseOffset: 0.45,
    bounce: true,
  });
  drawSpriteSheetSlime(ctx, assets, 'fire', 5, 270, 560, 184, t, 'idle', {
    showStars: true,
    glow: true,
    phaseOffset: 0,
    bounce: true,
  });

  // Pulsing Gold Play CTA Button (drawn on canvas too, overlaid by accessible button in PromoAdScreen)
  const pulse = 1 + Math.sin(t * 6) * 0.035;
  const bw = 320 * pulse;
  const bh = 78 * pulse;
  const bx = (w - bw) * 0.5;
  const by = 748 + (78 - bh) * 0.5;
  drawGlossButton(ctx, bx, by, bw, bh, 'yellow');

  // Crown + Play triangle icon (zero words)
  ctx.save();
  ctx.fillStyle = '#451a03';
  const cx = w * 0.5;
  const cy = by + bh * 0.5;
  // Crown on left
  ctx.beginPath();
  ctx.moveTo(cx - 46, cy + 12);
  ctx.lineTo(cx - 49, cy - 10);
  ctx.lineTo(cx - 35, cy - 1);
  ctx.lineTo(cx - 26, cy - 14);
  ctx.lineTo(cx - 17, cy - 1);
  ctx.lineTo(cx - 3, cy - 10);
  ctx.lineTo(cx - 6, cy + 12);
  ctx.closePath();
  ctx.fill();
  // Play triangle on right
  ctx.beginPath();
  ctx.moveTo(cx + 16, cy - 16);
  ctx.lineTo(cx + 48, cy);
  ctx.lineTo(cx + 16, cy + 16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
