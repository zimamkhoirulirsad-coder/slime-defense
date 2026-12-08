import { buildStandaloneSlimeSvgDataUrl } from '../components/slimeArtwork';
import {
  ELEMENT_META,
  SLIME_CATALOG,
  SLIME_MAP,
  getSlimeGlowProfile,
  getSlimeSpriteSheetUrl,
} from './slimeCatalog';
import type { GridSlimeInstance, SlimeDefinition, SlimeStarLevel } from './types';

const slimeSheetCache = new Map<string, HTMLImageElement>();
const vectorBitmapCache = new Map<string, HTMLCanvasElement>();
const vectorImageLoading = new Set<string>();
const ghostPreviewUrlCache = new Map<string, string>();
const stackPillWidthCache = new Map<string, number>();

const SPRITE_SCALE_BY_TIER: Record<1 | 2 | 3 | 4 | 5, { scale: number; offsetYRatio: number }> = {
  1: { scale: 1.34, offsetYRatio: -0.33 },
  2: { scale: 1.22, offsetYRatio: -0.25 },
  3: { scale: 1.14, offsetYRatio: -0.22 },
  4: { scale: 1.06, offsetYRatio: -0.17 },
  5: { scale: 1.0, offsetYRatio: -0.13 },
};

const STAR_SIZE_GROWTH: Record<1 | 2 | 3 | 4 | 5, number> = {
  1: 1.0,
  2: 1.05,
  3: 1.1,
  4: 1.16,
  5: 1.22,
};

function bakeSpritesheetGhostPreview(key: string, img: HTMLImageElement) {
  if (typeof document === 'undefined' || ghostPreviewUrlCache.has(key)) return;
  try {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const cctx = c.getContext('2d');
    if (cctx) {
      cctx.imageSmoothingEnabled = false;
      cctx.drawImage(img, 2, 2, 128, 128, 0, 0, 128, 128);
      ghostPreviewUrlCache.set(key, c.toDataURL('image/png'));
    }
  } catch {
    // Ignore preview bake error
  }
}

export function getGuardianSlimeSheetImage(
  url: string,
  onLoad?: () => void,
): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = slimeSheetCache.get(url);
  if (!img) {
    img = new Image();
    img.decoding = 'sync';
    img.onload = () => {
      img?.decode?.().catch(() => {});
      bakeSpritesheetGhostPreview(url, img!);
      onLoad?.();
    };
    img.src = url;
    slimeSheetCache.set(url, img);
  } else if (img.complete && img.naturalWidth > 0) {
    bakeSpritesheetGhostPreview(url, img);
  }
  return img;
}

function ensureVectorSlimeBitmap(
  slime: SlimeDefinition,
  onLoad?: () => void,
): HTMLCanvasElement | null {
  const existing = vectorBitmapCache.get(slime.id);
  if (existing) return existing;
  if (typeof Image === 'undefined' || typeof document === 'undefined') return null;
  if (vectorImageLoading.has(slime.id)) return null;

  vectorImageLoading.add(slime.id);
  const dataUrl = buildStandaloneSlimeSvgDataUrl(slime);
  ghostPreviewUrlCache.set(slime.id, dataUrl);

  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const cctx = c.getContext('2d');
      if (cctx) {
        cctx.drawImage(img, 0, 0, 128, 128);
        vectorBitmapCache.set(slime.id, c);
      }
    } finally {
      onLoad?.();
    }
  };
  img.onerror = () => {
    vectorImageLoading.delete(slime.id);
  };
  img.src = dataUrl;
  return null;
}

export function preloadAllGuardianSlimeSheets(onReady?: () => void): void {
  if (typeof Image === 'undefined') return;
  for (const slime of SLIME_CATALOG) {
    if (slime.spriteFolder) {
      for (const tier of [1, 2, 3, 4, 5] as const) {
        const url = getSlimeSpriteSheetUrl(slime, tier);
        if (url) {
          getGuardianSlimeSheetImage(url, onReady);
        }
      }
    } else {
      ensureVectorSlimeBitmap(slime, onReady);
    }
  }
}

export function getSlimeGhostPreviewUrl(
  slimeId: string,
  starLevel: SlimeStarLevel,
): string | null {
  const slime = SLIME_MAP[slimeId];
  if (!slime) return null;
  if (slime.spriteFolder) {
    const url = getSlimeSpriteSheetUrl(slime, starLevel);
    if (!url) return null;
    const cached = ghostPreviewUrlCache.get(url);
    if (cached) return cached;
    getGuardianSlimeSheetImage(url);
    return null;
  }
  const existingUrl = ghostPreviewUrlCache.get(slime.id);
  if (existingUrl) return existingUrl;
  ensureVectorSlimeBitmap(slime);
  return ghostPreviewUrlCache.get(slime.id) ?? null;
}

function drawCanvasStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#fde047';
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = Math.max(1, outerR * 0.28);
  ctx.stroke();
}

export function drawGuardianSlimeOnCanvas(
  ctx: CanvasRenderingContext2D,
  gs: GridSlimeInstance,
  slimeDef: SlimeDefinition,
  cx: number,
  cy: number,
  tileW: number,
  tileH: number,
  elapsedSec: number,
  isDraggedSource: boolean,
): void {
  const boxSize = Math.min(tileW, tileH) * 0.82;
  const glowProfile = getSlimeGlowProfile(slimeDef, { starLevel: gs.starLevel });
  const elemColor = ELEMENT_META[slimeDef.element].color;
  const baseAlpha = isDraggedSource ? 0.35 : 1;

  // Subtle 60fps elemental tier aura behind the guardian slime
  const pulse =
    0.5 +
    0.5 *
      Math.sin(
        elapsedSec * ((Math.PI * 2) / glowProfile.durationSec) + gs.col * 0.7 + gs.row * 1.1,
      );
  const auraAlpha =
    (glowProfile.haloOpacityMin +
      (glowProfile.haloOpacityMax - glowProfile.haloOpacityMin) * pulse) *
    0.38;
  const auraR =
    boxSize *
    0.54 *
    (glowProfile.haloScaleMin +
      (glowProfile.haloScaleMax - glowProfile.haloScaleMin) * pulse);

  ctx.save();
  ctx.globalAlpha = baseAlpha * auraAlpha;
  ctx.fillStyle = glowProfile.color;
  ctx.beginPath();
  ctx.arc(cx, cy + boxSize * 0.04, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Soft ground shadow ellipse
  ctx.globalAlpha = baseAlpha * 0.36;
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.ellipse(cx, cy + boxSize * 0.34, boxSize * 0.32, boxSize * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Spawn / merge pop spring scale
  const popScale =
    gs.spawnPopTimer > 0
      ? 1 + Math.sin(Math.min(1, gs.spawnPopTimer / 0.35) * Math.PI) * 0.16
      : 1;
  const isShooting = gs.attackAnimTimer > 0;
  const phaseOffset = gs.col * 0.21 + gs.row * 0.37;
  const stackCount = Math.max(1, Math.min(3, Math.round(gs.stackCount ?? 1)));

  const sheetUrl = getSlimeSpriteSheetUrl(slimeDef, gs.starLevel);
  if (sheetUrl) {
    const row = isShooting ? 2 : 0; // 2 = ranged, 0 = idle
    const fps = isShooting ? 12 : 8;
    const col = Math.floor((elapsedSec + phaseOffset) * fps) % 6;
    const sheet = getGuardianSlimeSheetImage(sheetUrl);
    const tierMeta = SPRITE_SCALE_BY_TIER[gs.starLevel];

    const drawSheetUnit = (ux: number, uy: number, uBox: number, frameOffset: number, dim = false) => {
      if (sheet && sheet.complete && sheet.naturalWidth > 0) {
        const fCol = (col + frameOffset) % 6;
        const sx = 2 + fCol * 130;
        const sy = 2 + row * 130;
        const drawSize = uBox * tierMeta.scale * STAR_SIZE_GROWTH[gs.starLevel] * popScale;
        const drawY = uy + uBox * tierMeta.offsetYRatio;
        ctx.save();
        ctx.globalAlpha = baseAlpha * (dim ? 0.88 : 1);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          sheet,
          sx,
          sy,
          128,
          128,
          ux - drawSize * 0.5,
          drawY - drawSize * 0.5,
          drawSize,
          drawSize,
        );
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = baseAlpha;
        ctx.fillStyle = elemColor;
        ctx.beginPath();
        ctx.arc(ux, uy, uBox * 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    if (stackCount >= 2 && gs.starLevel < 5) {
      drawSheetUnit(cx - boxSize * 0.16, cy - boxSize * 0.06, boxSize * 0.68, 1, true);
      drawSheetUnit(cx + boxSize * 0.14, cy + boxSize * 0.06, boxSize * 0.74, 0, false);
      if (stackCount >= 3) {
        drawSheetUnit(cx - boxSize * 0.02, cy + boxSize * 0.12, boxSize * 0.68, 2, false);
      }
    } else {
      drawSheetUnit(cx, cy, boxSize, 0, false);
    }
  } else {
    // Vector slime cached at 128x128 onto an offscreen canvas, animated smoothly at 60fps
    const bitmap = ensureVectorSlimeBitmap(slimeDef);
    const shootKick = isShooting ? 1 + (gs.attackAnimTimer / 0.18) * 0.12 : 1;

    const drawVectorUnit = (ux: number, uy: number, uBox: number, bobShift: number, dim = false) => {
      const bobWave = Math.sin(elapsedSec * 3.4 + phaseOffset * 4 + bobShift);
      const scaleX = (1 + bobWave * 0.025) * popScale * shootKick;
      const scaleY = (1 - bobWave * 0.025) * popScale * shootKick;
      const bobY = -Math.max(0, bobWave) * (uBox * 0.035) - (isShooting ? uBox * 0.04 : 0);
      const w = uBox * 0.94 * scaleX;
      const h = uBox * 0.94 * scaleY;

      ctx.save();
      ctx.globalAlpha = baseAlpha * (dim ? 0.9 : 1);
      if (bitmap) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(bitmap, ux - w * 0.5, uy + bobY - h * 0.48, w, h);
      } else {
        ctx.fillStyle = elemColor;
        ctx.beginPath();
        ctx.arc(ux, uy, uBox * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    if (stackCount >= 2 && gs.starLevel < 5) {
      drawVectorUnit(cx - boxSize * 0.16, cy - boxSize * 0.04, boxSize * 0.68, 0.9, true);
      drawVectorUnit(cx + boxSize * 0.14, cy + boxSize * 0.07, boxSize * 0.74, 0, false);
      if (stackCount >= 3) {
        drawVectorUnit(cx - boxSize * 0.02, cy + boxSize * 0.13, boxSize * 0.68, 1.8, false);
      }
    } else {
      drawVectorUnit(cx, cy, boxSize, 0, false);
    }
  }

  // Crisp gold star tier badges along top of tile
  ctx.save();
  ctx.globalAlpha = baseAlpha;
  const stars = gs.starLevel as SlimeStarLevel;
  const starOuterR = Math.max(
    3.4,
    Math.min(5.8, boxSize * (stars >= 5 ? 0.082 : stars === 4 ? 0.095 : 0.11)),
  );
  const starStep = starOuterR * 2.15;
  const starStartX = cx - ((stars - 1) * starStep) * 0.5;
  const starY = cy - boxSize * 0.42;
  for (let i = 0; i < stars; i++) {
    drawCanvasStar(ctx, starStartX + i * starStep, starY, starOuterR, starOuterR * 0.46);
  }

  // Stack count pill (2/3) at bottom-right if stacked
  if (stackCount > 1 && gs.starLevel < 5) {
    const label = `${stackCount}/3`;
    const fontSize = Math.max(8, Math.round(boxSize * 0.17));
    const cacheKey = `${fontSize}:${label}`;
    ctx.font = `900 ${fontSize}px Nunito, sans-serif`;
    let tw = stackPillWidthCache.get(cacheKey);
    if (tw === undefined) {
      tw = ctx.measureText(label).width;
      stackPillWidthCache.set(cacheKey, tw);
    }
    const bw = tw + 6;
    const bh = Math.max(11, Math.round(boxSize * 0.22));
    const bx = cx + boxSize * 0.5 - bw + 1;
    const by = cy + boxSize * 0.5 - bh + 1;
    ctx.fillStyle = '#0284c7';
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + bw * 0.5, by + bh * 0.54);
  }
  ctx.restore();
}
