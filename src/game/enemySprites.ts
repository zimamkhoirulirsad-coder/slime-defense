import { TRACK_HEIGHT, TRACK_WIDTH, isBossEnemyVariant } from './battleEngine';
import { ELEMENT_META } from './slimeCatalog';
import type { ElementType, EnemyVariant } from './types';

export interface EnemySpriteFrameMeta {
  folder: string;
  sheetUrl: string;
  drawScale: number;
  offsetYRatio: number;
  uiScale: number;
  uiOffsetY: string;
}

export const ENEMY_SPRITE_META: Record<EnemyVariant, EnemySpriteFrameMeta> = {
  standard: {
    folder: 'reguler/shadow-slime',
    sheetUrl: '/assets/enemies/reguler/shadow-slime/spritesheet.png',
    drawScale: 1.98,
    offsetYRatio: -0.25,
    uiScale: 1.65,
    uiOffsetY: '-28%',
  },
  fast: {
    folder: 'reguler/dash-imp',
    sheetUrl: '/assets/enemies/reguler/dash-imp/spritesheet.png',
    drawScale: 1.98,
    offsetYRatio: -0.24,
    uiScale: 1.4,
    uiOffsetY: '-24%',
  },
  swarm: {
    folder: 'reguler/void-mite',
    sheetUrl: '/assets/enemies/reguler/void-mite/spritesheet.png',
    drawScale: 1.88,
    offsetYRatio: -0.24,
    uiScale: 1.75,
    uiOffsetY: '-28%',
  },
  armored: {
    folder: 'reguler/iron-golem-slime',
    sheetUrl: '/assets/enemies/reguler/iron-golem-slime/spritesheet.png',
    drawScale: 1.98,
    offsetYRatio: -0.25,
    uiScale: 1.55,
    uiOffsetY: '-28%',
  },
  specter: {
    folder: 'reguler/astral-wraith',
    sheetUrl: '/assets/enemies/reguler/astral-wraith/spritesheet.png',
    drawScale: 1.72,
    offsetYRatio: -0.2,
    uiScale: 1.55,
    uiOffsetY: '-24%',
  },
  berserker: {
    folder: 'reguler/crimson-brute',
    sheetUrl: '/assets/enemies/reguler/crimson-brute/spritesheet.png',
    drawScale: 1.54,
    offsetYRatio: -0.18,
    uiScale: 1.4,
    uiOffsetY: '-22%',
  },
  boss: {
    folder: 'boss/dark-slime-king',
    sheetUrl: '/assets/enemies/boss/dark-slime-king/spritesheet.png',
    drawScale: 1.44,
    offsetYRatio: -0.16,
    uiScale: 1.32,
    uiOffsetY: '-20%',
  },
  boss_titan: {
    folder: 'boss/iron-fortress-titan',
    sheetUrl: '/assets/enemies/boss/iron-fortress-titan/spritesheet.png',
    drawScale: 1.48,
    offsetYRatio: -0.17,
    uiScale: 1.28,
    uiOffsetY: '-20%',
  },
  boss_phantom: {
    folder: 'boss/abyssal-phantom-wyrm',
    sheetUrl: '/assets/enemies/boss/abyssal-phantom-wyrm/spritesheet.png',
    drawScale: 1.28,
    offsetYRatio: -0.12,
    uiScale: 1.12,
    uiOffsetY: '-15%',
  },
  boss_overlord: {
    folder: 'boss/void-overlord',
    sheetUrl: '/assets/enemies/boss/void-overlord/spritesheet.png',
    drawScale: 1.4,
    offsetYRatio: -0.15,
    uiScale: 1.22,
    uiOffsetY: '-18%',
  },
};

export function getEnemySpriteSheetUrl(variant: EnemyVariant): string {
  return (ENEMY_SPRITE_META[variant] ?? ENEMY_SPRITE_META.standard).sheetUrl;
}

const enemySheetCache = new Map<EnemyVariant, HTMLImageElement>();

export function getEnemySpriteSheetImage(variant: EnemyVariant): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = enemySheetCache.get(variant);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = getEnemySpriteSheetUrl(variant);
    enemySheetCache.set(variant, img);
  }
  return img;
}

export function preloadAllEnemySpriteSheets(onEachLoad?: () => void): Record<EnemyVariant, HTMLImageElement> {
  const result = {} as Record<EnemyVariant, HTMLImageElement>;
  if (typeof Image === 'undefined') return result;

  (Object.keys(ENEMY_SPRITE_META) as EnemyVariant[]).forEach((variant) => {
    let img = enemySheetCache.get(variant);
    if (!img) {
      img = new Image();
      img.decoding = 'async';
      if (onEachLoad) {
        img.onload = onEachLoad;
        img.onerror = onEachLoad;
      }
      img.src = ENEMY_SPRITE_META[variant].sheetUrl;
      enemySheetCache.set(variant, img);
    } else if (onEachLoad) {
      if (img.complete) {
        onEachLoad();
      } else {
        const prevOnLoad = img.onload;
        img.onload = (ev) => {
          prevOnLoad?.call(img!, ev);
          onEachLoad();
        };
      }
    }
    result[variant] = img;
  });

  return result;
}

export function isEnemyMovingLeft(pathDist: number): boolean {
  // Perimeter loop starts bottom-left -> right (0..TRACK_WIDTH), up (..+TRACK_HEIGHT), then left & down
  return pathDist >= TRACK_WIDTH + TRACK_HEIGHT;
}

export interface PerimeterClampBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  wallLeft: number;
  wallTop: number;
  wallRight: number;
  wallBottom: number;
}

/**
 * Keeps enemy center (cx, cy) strictly inside the outer sunken perimeter trench and outside
 * the inner Slime Defense stone wall so sprites never bleed into the guardian grid on any viewport.
 */
export function clampEnemyToPerimeterLane(
  rawPx: number,
  rawPy: number,
  baseR: number,
  logicalX: number,
  logicalY: number,
  gridCols: number,
  gridRows: number,
  bounds: PerimeterClampBounds,
): { cx: number; cy: number } {
  const padOut = baseR * 0.82;
  const padWall = baseR * 0.92;

  let cx = Math.max(bounds.minX + padOut, Math.min(bounds.maxX - padOut, rawPx));
  let cy = Math.max(bounds.minY + padOut, Math.min(bounds.maxY - padOut, rawPy));

  // Enforce side-specific wall exclusion based on which edge of the loop the enemy is on
  if (logicalY < 0 && logicalX >= 0 && logicalX <= gridCols) {
    // Top lane: keep sprite completely above the top stone wall
    cy = Math.min(cy, bounds.wallTop - padWall);
  } else if (logicalY > gridRows && logicalX >= 0 && logicalX <= gridCols) {
    // Bottom lane: keep sprite completely below the bottom stone wall
    cy = Math.max(cy, bounds.wallBottom + padWall);
  } else if (logicalX < 0 && logicalY >= 0 && logicalY <= gridRows) {
    // Left lane: keep sprite completely to the left of the left stone wall
    cx = Math.min(cx, bounds.wallLeft - padWall);
  } else if (logicalX > gridCols && logicalY >= 0 && logicalY <= gridRows) {
    // Right lane: keep sprite completely to the right of the right stone wall
    cx = Math.max(cx, bounds.wallRight + padWall);
  } else {
    // Corner zones: eject from the stone wall rectangle along the axis of least penetration
    const innerLeft = bounds.wallLeft - padWall;
    const innerRight = bounds.wallRight + padWall;
    const innerTop = bounds.wallTop - padWall;
    const innerBottom = bounds.wallBottom + padWall;
    if (cx > innerLeft && cx < innerRight && cy > innerTop && cy < innerBottom) {
      const dLeft = cx - innerLeft;
      const dRight = innerRight - cx;
      const dTop = cy - innerTop;
      const dBottom = innerBottom - cy;
      const minD = Math.min(dLeft, dRight, dTop, dBottom);
      if (minD === dTop) cy = innerTop;
      else if (minD === dBottom) cy = innerBottom;
      else if (minD === dLeft) cx = innerLeft;
      else cx = innerRight;
    }
  }

  // Final outer boundary clamp so we never push outside the outer arena border
  cx = Math.max(bounds.minX + padOut, Math.min(bounds.maxX - padOut, cx));
  cy = Math.max(bounds.minY + padOut, Math.min(bounds.maxY - padOut, cy));
  return { cx, cy };
}

export function drawEnemySpriteOnCanvas(
  ctx: CanvasRenderingContext2D,
  variant: EnemyVariant,
  cx: number,
  cy: number,
  baseR: number,
  elapsedSec: number,
  element: ElementType,
  hp: number,
  maxHp: number,
  options?: {
    pathDist?: number;
    frozen?: boolean;
    burning?: boolean;
    shocked?: boolean;
    slowed?: boolean;
    hitFlashTimer?: number;
    sheetOverride?: HTMLImageElement | null;
    showBossHpNumber?: boolean;
    arenaTopY?: number;
  },
): void {
  const isBoss = isBossEnemyVariant(variant);
  const meta = ENEMY_SPRITE_META[variant] ?? ENEMY_SPRITE_META.standard;
  const sheet = options?.sheetOverride ?? getEnemySpriteSheetImage(variant);
  const hitFlash = (options?.hitFlashTimer ?? 0) > 0;
  const frozen = Boolean(options?.frozen);
  const burning = Boolean(options?.burning);
  const shocked = Boolean(options?.shocked);
  const slowed = Boolean(options?.slowed);

  const boxSize = baseR * 2;
  const drawSize = boxSize * meta.drawScale;
  const drawY = cy + drawSize * meta.offsetYRatio;
  const facingLeft = options?.pathDist !== undefined ? isEnemyMovingLeft(options.pathDist) : false;

  // Choose animation row & frame matching atlas.json (782x392, 6x3 grid of 128x128 with 2px padding)
  let row = 1; // run
  let col = Math.floor((elapsedSec + (options?.pathDist ?? 0) * 0.13) * 14) % 6;
  if (hitFlash) {
    row = 2; // hit
    // Frame 0 is crisp white hit flash silhouette, 1-3 are recoil frames
    col = (options?.hitFlashTimer ?? 0) > 0.06 ? 0 : Math.min(3, Math.floor(elapsedSec * 18) % 4);
  } else if (frozen) {
    row = 0; // idle/frozen
    col = 0;
  }

  const isGhostly = variant === 'specter' || variant === 'boss_phantom';
  const needsContextSave = isGhostly || facingLeft;
  if (needsContextSave) {
    ctx.save();
    if (isGhostly) {
      ctx.globalAlpha = 0.88;
    }
  }

  if (sheet && sheet.complete && sheet.naturalWidth > 0) {
    const sx = 2 + col * 130;
    const sy = 2 + row * 130;

    ctx.imageSmoothingEnabled = false;
    if (facingLeft) {
      ctx.translate(cx, drawY);
      ctx.scale(-1, 1);
      ctx.drawImage(sheet, sx, sy, 128, 128, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
    } else {
      ctx.drawImage(
        sheet,
        sx,
        sy,
        128,
        128,
        cx - drawSize * 0.5,
        drawY - drawSize * 0.5,
        drawSize,
        drawSize,
      );
    }
  } else {
    // Minimal fallback while spritesheet image is still loading on first frame
    ctx.fillStyle = hitFlash ? '#ffffff' : isBoss ? '#6b21a8' : '#7e22ce';
    ctx.beginPath();
    ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
    ctx.fill();
  }

  if (needsContextSave) {
    ctx.restore();
  }

  // Status effect overlays
  if (slowed && !frozen) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy + baseR * 0.65, baseR * 1.05, baseR * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (frozen) {
    ctx.save();
    ctx.fillStyle = 'rgba(125, 211, 252, 0.34)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.6;
    ctx.fillRect(cx - baseR * 1.08, cy - baseR * 0.98, baseR * 2.16, baseR * 1.85);
    ctx.strokeRect(cx - baseR * 1.08, cy - baseR * 0.98, baseR * 2.16, baseR * 1.85);
    ctx.restore();
  }

  if (burning) {
    const flicker = Math.sin(elapsedSec * 22 + (options?.pathDist ?? 0)) * 2.2;
    ctx.save();
    ctx.fillStyle = 'rgba(249, 115, 22, 0.88)';
    ctx.beginPath();
    ctx.arc(cx - baseR * 0.52, cy - baseR * 0.62 + flicker, 2.9, 0, Math.PI * 2);
    ctx.arc(cx + baseR * 0.48, cy - baseR * 0.7 - flicker, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (shocked) {
    ctx.save();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - baseR * 1.05, cy - baseR * 0.25);
    ctx.lineTo(cx - baseR * 0.75, cy - baseR * 0.65);
    ctx.lineTo(cx - baseR * 0.95, cy - baseR * 0.95);
    ctx.moveTo(cx + baseR * 1.05, cy - baseR * 0.2);
    ctx.lineTo(cx + baseR * 0.78, cy - baseR * 0.6);
    ctx.lineTo(cx + baseR * 0.98, cy - baseR * 0.92);
    ctx.stroke();
    ctx.restore();
  }

  // HP Bar above enemy head — or cleanly below feet when on the top edge near arenaTopY
  const barW = isBoss ? baseR * 2.3 : baseR * 1.85;
  const barH = isBoss ? 5.5 : 4;
  const barX = cx - barW * 0.5;
  const arenaTopY = options?.arenaTopY ?? 0;
  const rawTopBarY = cy - baseR * 0.92 - (isBoss ? 11 : 7);
  const flipBarBelow = rawTopBarY < arenaTopY + (isBoss ? 13 : 4);
  const barY = flipBarBelow ? cy + baseR * 0.84 : rawTopBarY;
  const hpPct = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
  ctx.fillStyle = hpPct > 0.35 ? '#4ade80' : '#f43f5e';
  ctx.fillRect(barX, barY, barW * hpPct, barH);

  if (isBoss) {
    const label =
      options?.showBossHpNumber !== false
        ? `BOSS ${Math.max(0, Math.ceil(hp)).toLocaleString()}`
        : Math.max(0, Math.ceil(hp)).toLocaleString();
    const labelY = flipBarBelow ? barY + barH + 10 : barY - 4;
    ctx.save();
    ctx.font = "800 9.5px 'Pixelify Sans', Nunito, sans-serif";
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.strokeText(label, cx, labelY);
    ctx.fillStyle = '#fde047';
    ctx.fillText(label, cx, labelY);
    ctx.restore();
  } else {
    const elemColor = ELEMENT_META[element]?.color ?? '#c084fc';
    ctx.fillStyle = elemColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(barX - 4, barY + barH * 0.5, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
