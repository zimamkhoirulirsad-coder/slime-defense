export interface ArenaBackdropMetrics {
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
  gridPad?: number;
  gridGap?: number;
}

function drawPixelBush(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  palette: 'orange' | 'gold' | 'crimson',
) {
  const s = Math.max(1.0, scale);
  const dark = '#3b1207';
  const base =
    palette === 'gold' ? '#c27414' : palette === 'crimson' ? '#9e2b14' : '#b84214';
  const mid =
    palette === 'gold' ? '#e59f24' : palette === 'crimson' ? '#c9411b' : '#df5f1f';
  const hi =
    palette === 'gold' ? '#facc15' : palette === 'crimson' ? '#f97316' : '#f59e0b';

  // Drop shadow on soil
  ctx.fillStyle = 'rgba(42, 12, 4, 0.45)';
  ctx.fillRect(Math.round(cx - 7 * s), Math.round(cy + 2 * s), Math.round(14 * s), Math.round(3 * s));

  // Crisp pixel silhouette outline
  ctx.fillStyle = dark;
  ctx.fillRect(Math.round(cx - 6 * s), Math.round(cy - 4 * s), Math.round(12 * s), Math.round(8 * s));
  ctx.fillRect(Math.round(cx - 4 * s), Math.round(cy - 6 * s), Math.round(8 * s), Math.round(10 * s));
  ctx.fillRect(Math.round(cx - 8 * s), Math.round(cy - 2 * s), Math.round(16 * s), Math.round(5 * s));

  // Shaded foliage base
  ctx.fillStyle = base;
  ctx.fillRect(Math.round(cx - 6 * s), Math.round(cy - 2 * s), Math.round(12 * s), Math.round(5 * s));
  ctx.fillRect(Math.round(cx - 4 * s), Math.round(cy - 4 * s), Math.round(8 * s), Math.round(7 * s));

  // Midtone leaf clusters
  ctx.fillStyle = mid;
  ctx.fillRect(Math.round(cx - 5 * s), Math.round(cy - 3 * s), Math.round(4 * s), Math.round(3 * s));
  ctx.fillRect(Math.round(cx + 1 * s), Math.round(cy - 3 * s), Math.round(4 * s), Math.round(3 * s));
  ctx.fillRect(Math.round(cx - 2.5 * s), Math.round(cy - 5 * s), Math.round(5 * s), Math.round(4 * s));

  // Top warm highlights
  ctx.fillStyle = hi;
  ctx.fillRect(Math.round(cx - 3.5 * s), Math.round(cy - 4 * s), Math.round(2.5 * s), Math.round(1.8 * s));
  ctx.fillRect(Math.round(cx + 0.8 * s), Math.round(cy - 3.5 * s), Math.round(2 * s), Math.round(1.8 * s));
}

function drawPixelRock(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number) {
  const s = Math.max(1.0, scale);
  ctx.fillStyle = '#252b34';
  ctx.fillRect(Math.round(cx - 5 * s), Math.round(cy - 2.5 * s), Math.round(10 * s), Math.round(5 * s));
  ctx.fillRect(Math.round(cx - 3.5 * s), Math.round(cy - 4 * s), Math.round(7 * s), Math.round(6.5 * s));
  ctx.fillStyle = '#536270';
  ctx.fillRect(Math.round(cx - 4 * s), Math.round(cy - 1.5 * s), Math.round(8 * s), Math.round(3.5 * s));
  ctx.fillRect(Math.round(cx - 2.5 * s), Math.round(cy - 3 * s), Math.round(5 * s), Math.round(4 * s));
  ctx.fillStyle = '#7e90a1';
  ctx.fillRect(Math.round(cx - 2.5 * s), Math.round(cy - 3 * s), Math.round(3 * s), Math.round(1.8 * s));
  // Subtle teal rune crack
  ctx.fillStyle = '#2dd4bf';
  ctx.fillRect(Math.round(cx), Math.round(cy - 1.5 * s), Math.round(1.5 * s), Math.round(1.8 * s));
}

function drawPixelSignpost(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number) {
  const s = Math.max(0.95, scale);
  ctx.fillStyle = '#2d1408';
  ctx.fillRect(Math.round(cx - 1.2 * s), Math.round(cy - 1 * s), Math.round(2.4 * s), Math.round(4 * s));
  ctx.fillRect(Math.round(cx - 4.2 * s), Math.round(cy - 5 * s), Math.round(8.4 * s), Math.round(4 * s));
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(Math.round(cx - 0.8 * s), Math.round(cy), Math.round(1.6 * s), Math.round(2.6 * s));
  ctx.fillStyle = '#c48f4f';
  ctx.fillRect(Math.round(cx - 3.2 * s), Math.round(cy - 4.2 * s), Math.round(6.4 * s), Math.round(2.6 * s));
  ctx.fillStyle = '#603816';
  ctx.fillRect(Math.round(cx - 2 * s), Math.round(cy - 3.2 * s), Math.round(4 * s), Math.round(1 * s));
}

function drawCobblePatch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  horizontal: boolean,
  unit: number,
) {
  const bricks = horizontal
    ? [
        [-2.2, -0.7, 1.3, 0.7],
        [-0.7, -0.8, 1.4, 0.8],
        [0.9, -0.6, 1.3, 0.7],
        [-1.6, 0.2, 1.5, 0.75],
        [0.1, 0.2, 1.4, 0.75],
      ]
    : [
        [-0.75, -2.0, 0.8, 1.2],
        [0.15, -1.6, 0.75, 1.1],
        [-0.65, -0.5, 0.85, 1.25],
        [0.25, -0.2, 0.75, 1.15],
        [-0.5, 0.9, 1.1, 0.8],
      ];

  for (const [ox, oy, bw, bh] of bricks) {
    const x = Math.round(cx + ox * unit);
    const y = Math.round(cy + oy * unit);
    const w = Math.max(4, Math.round(bw * unit));
    const h = Math.max(4, Math.round(bh * unit));
    ctx.fillStyle = '#9c6e3b';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#dfbe88';
    ctx.fillRect(x + 1, y + 1, Math.max(2, w - 2), Math.max(2, h - 2));
    ctx.fillStyle = '#ebd3a7';
    ctx.fillRect(x + 1, y + 1, Math.max(1, w - 3), 2);
  }
}

function drawRoadChevron(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dir: 'right' | 'left',
  size: number,
) {
  const s = Math.max(2, Math.round(size));
  const sign = dir === 'right' ? 1 : -1;
  ctx.fillStyle = '#9a6835';
  ctx.fillRect(Math.round(cx - sign * s), Math.round(cy - s), s, s);
  ctx.fillRect(Math.round(cx), Math.round(cy - Math.round(s * 0.5)), s, s);
  ctx.fillRect(Math.round(cx - sign * s), Math.round(cy + Math.round(s * 0.5)), s, s);
}

/**
 * Paints the Autumn Sanctuary & Turquoise Courtyard terrain once on mount/resize
 * onto a static offscreen/background canvas so gameplay renders at 60fps with zero terrain redraw cost.
 */
export function renderAutumnSanctuaryBackdrop(
  ctx: CanvasRenderingContext2D,
  m: ArenaBackdropMetrics,
): void {
  const { w, h, dpr, borderInset, wallLeft, wallTop, wallRight, wallBottom } = m;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;

  // 1. Rich autumn terracotta earth base
  ctx.fillStyle = '#7d2f14';
  ctx.fillRect(0, 0, w, h);

  // Pixelated autumn soil & fallen leaf speckles
  const step = Math.max(10, Math.round(Math.min(w, h) / 36));
  for (let y = 4; y < h - 4; y += step) {
    for (let x = 4; x < w - 4; x += step) {
      const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      const mod = hash % 11;
      if (mod === 0 || mod === 1) {
        ctx.fillStyle = '#65220d';
        ctx.fillRect(x, y, 3, 2);
      } else if (mod === 2) {
        ctx.fillStyle = '#983d19';
        ctx.fillRect(x + 2, y + 1, 3, 2);
      } else if (mod === 3) {
        ctx.fillStyle = '#d96920';
        ctx.fillRect(x + 1, y + 2, 2, 2);
      } else if (mod === 4) {
        ctx.fillStyle = '#e89d24';
        ctx.fillRect(x + 3, y, 2, 2);
      }
    }
  }

  // 2. Sandy Cobble Patrol Road framing the central stone wall
  const padOuter =
    m.trenchHalf >= 22
      ? Math.max(9, borderInset + Math.round(m.trenchHalf * 0.34))
      : Math.max(5, borderInset + Math.round(m.trenchHalf * 0.22));
  const roadOuterLeft = padOuter;
  const roadOuterTop = padOuter;
  const roadOuterRight = w - padOuter;
  const roadOuterBottom = h - padOuter;

  const innerGrassMargin = Math.max(3, Math.round(m.trenchHalf * 0.14));
  const roadInnerLeft = wallLeft - innerGrassMargin;
  const roadInnerTop = wallTop - innerGrassMargin;
  const roadInnerRight = wallRight + innerGrassMargin;
  const roadInnerBottom = wallBottom + innerGrassMargin;

  // Dark pixel border around outer turf edge
  ctx.fillStyle = '#4e1a09';
  ctx.fillRect(
    roadOuterLeft - 3,
    roadOuterTop - 3,
    roadOuterRight - roadOuterLeft + 6,
    roadOuterBottom - roadOuterTop + 6,
  );

  // Scalloped warm terracotta-grass fringe along outer road rim
  ctx.fillStyle = '#a44419';
  ctx.fillRect(
    roadOuterLeft - 1,
    roadOuterTop - 1,
    roadOuterRight - roadOuterLeft + 2,
    roadOuterBottom - roadOuterTop + 2,
  );

  // Main sandy dirt patrol track
  ctx.fillStyle = '#cf9e62';
  ctx.fillRect(
    roadOuterLeft + 2,
    roadOuterTop + 2,
    roadOuterRight - roadOuterLeft - 4,
    roadOuterBottom - roadOuterTop - 4,
  );

  // Subtle sunlit inner road highlight band
  const midTrim = Math.max(4, Math.round(m.trenchHalf * 0.24));
  ctx.fillStyle = '#d8aa70';
  ctx.fillRect(
    roadOuterLeft + midTrim,
    roadOuterTop + midTrim,
    roadOuterRight - roadOuterLeft - midTrim * 2,
    roadOuterBottom - roadOuterTop - midTrim * 2,
  );

  // Scalloped autumn turf border hugging the outside of the central sanctuary wall
  ctx.fillStyle = '#4e1a09';
  ctx.fillRect(
    roadInnerLeft - 2,
    roadInnerTop - 2,
    roadInnerRight - roadInnerLeft + 4,
    roadInnerBottom - roadInnerTop + 4,
  );
  ctx.fillStyle = '#a8471c';
  ctx.fillRect(
    roadInnerLeft,
    roadInnerTop,
    roadInnerRight - roadInnerLeft,
    roadInnerBottom - roadInnerTop,
  );

  // Pixel grass tooth tufts along top & bottom edges of the central island and outer road
  const tuftStep = 10;
  for (let tx = Math.round(roadInnerLeft + 4); tx < roadInnerRight - 6; tx += tuftStep) {
    ctx.fillStyle = '#b95524';
    ctx.fillRect(tx, Math.round(roadInnerTop - 2), 5, 3);
    ctx.fillRect(tx + 2, Math.round(roadInnerBottom - 1), 5, 3);
    ctx.fillStyle = '#531c0a';
    ctx.fillRect(tx + 1, Math.round(roadInnerTop - 3), 3, 1);
    ctx.fillRect(tx + 3, Math.round(roadInnerBottom + 2), 3, 1);
  }
  for (let tx = Math.round(roadOuterLeft + 6); tx < roadOuterRight - 8; tx += tuftStep + 2) {
    ctx.fillStyle = '#b64d1d';
    ctx.fillRect(tx, Math.round(roadOuterTop), 5, 3);
    ctx.fillRect(tx + 2, Math.round(roadOuterBottom - 3), 5, 3);
  }

  // Subtle pixel sand texture dots inside the road (avoiding central island)
  const sandStep = Math.max(9, Math.round(m.trenchHalf * 0.45));
  for (let y = Math.round(roadOuterTop + 6); y < roadOuterBottom - 6; y += sandStep) {
    for (let x = Math.round(roadOuterLeft + 6); x < roadOuterRight - 6; x += sandStep) {
      if (
        x > roadInnerLeft - 4 &&
        x < roadInnerRight + 4 &&
        y > roadInnerTop - 4 &&
        y < roadInnerBottom + 4
      ) {
        continue;
      }
      const hash = ((x * 2654435761) ^ (y * 2246822519)) >>> 0;
      if (hash % 5 === 0) {
        ctx.fillStyle = '#b9864c';
        ctx.fillRect(x, y, 3, 2);
      } else if (hash % 7 === 0) {
        ctx.fillStyle = '#e3bd85';
        ctx.fillRect(x + 1, y + 1, 2, 2);
      }
    }
  }

  // Carved sandstone cobble brick patches at cardinal road centers (matching reference courtyard)
  const cobbleUnit = Math.max(6, Math.min(10, m.trenchHalf * 0.32));
  drawCobblePatch(ctx, w * 0.5, m.laneTop, true, cobbleUnit);
  drawCobblePatch(ctx, w * 0.5, m.laneBottom, true, cobbleUnit);
  drawCobblePatch(ctx, m.laneLeft, h * 0.5, false, cobbleUnit);
  drawCobblePatch(ctx, m.laneRight, h * 0.5, false, cobbleUnit);

  // Subtle pixel trail chevrons carved into the sand path
  const chevSize = Math.max(2, Math.round(m.trenchHalf * 0.1));
  drawRoadChevron(ctx, w * 0.5 - cobbleUnit * 4.5, m.laneTop, 'right', chevSize);
  drawRoadChevron(ctx, w * 0.5 + cobbleUnit * 4.5, m.laneTop, 'right', chevSize);
  drawRoadChevron(ctx, w * 0.5 - cobbleUnit * 4.5, m.laneBottom, 'left', chevSize);
  drawRoadChevron(ctx, w * 0.5 + cobbleUnit * 4.5, m.laneBottom, 'left', chevSize);

  // 3. Corner Autumn Bushes, Mossy Rune Stones & Trail Signposts safely inside Outer Margin
  const cornerScale = Math.max(0.95, Math.min(1.45, padOuter / 8));
  if (padOuter >= 5) {
    const cornerInset = Math.max(6, padOuter * 0.65);
    drawPixelBush(ctx, cornerInset, cornerInset, cornerScale, 'orange');
    drawPixelBush(ctx, w - cornerInset, cornerInset, cornerScale, 'gold');
    drawPixelBush(ctx, cornerInset, h - cornerInset * 0.9, cornerScale, 'crimson');
    drawPixelBush(ctx, w - cornerInset, h - cornerInset * 0.9, cornerScale, 'orange');

    drawPixelRock(ctx, w * 0.23, Math.max(5, padOuter * 0.5), cornerScale * 0.92);
    drawPixelSignpost(ctx, w * 0.32, h - Math.max(4, padOuter * 0.4), cornerScale * 0.95);
    drawPixelSignpost(ctx, w * 0.68, h - Math.max(4, padOuter * 0.4), cornerScale * 0.95);
    drawPixelRock(ctx, w * 0.78, h - Math.max(5, padOuter * 0.45), cornerScale * 0.92);
  }

  // 4. Carved Grey-Slate Stone Wall + Luminous Turquoise Courtyard Grid (cached once on resize)
  const { gridLeft, gridTop, gridWidth, gridHeight } = m;
  const wallW = Math.max(10, wallRight - wallLeft);
  const wallH = Math.max(10, wallBottom - wallTop);

  // Crisp 0-blur pixel drop step under stone wall
  ctx.fillStyle = '#38160a';
  ctx.fillRect(Math.round(wallLeft), Math.round(wallBottom), Math.round(wallW), 5);

  // Carved grey-slate stone rim
  ctx.fillStyle = '#232b34';
  ctx.fillRect(Math.round(wallLeft), Math.round(wallTop), Math.round(wallW), Math.round(wallH));
  const wallGrad = ctx.createLinearGradient(0, wallTop, 0, wallBottom);
  wallGrad.addColorStop(0, '#7d8f9e');
  wallGrad.addColorStop(0.5, '#596876');
  wallGrad.addColorStop(1, '#3d4a56');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(Math.round(wallLeft + 2), Math.round(wallTop + 2), Math.round(wallW - 4), Math.round(wallH - 4));
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(Math.round(wallLeft + 2), Math.round(wallTop + 2), Math.round(wallW - 4), 2);

  // Inner turquoise courtyard bed
  ctx.fillStyle = '#0c4e59';
  ctx.fillRect(Math.round(gridLeft), Math.round(gridTop), Math.round(gridWidth), Math.round(gridHeight));
  ctx.fillStyle = '#0f6875';
  ctx.fillRect(
    Math.round(gridLeft + 1),
    Math.round(gridTop + 1),
    Math.max(4, Math.round(gridWidth - 2)),
    Math.max(4, Math.round(gridHeight - 2)),
  );

  // 32 Checkered Turquoise Stone Tiles with crisp 1px pixel bevels (zero DOM box-shadow)
  const fallbackPad = typeof window !== 'undefined' && window.innerWidth >= 640 ? 6 : 4;
  const pad = m.gridPad ?? fallbackPad + 1;
  const gap = m.gridGap ?? fallbackPad;
  const innerW = Math.max(16, gridWidth - pad * 2 - gap * 7);
  const innerH = Math.max(16, gridHeight - pad * 2 - gap * 3);
  const tileW = innerW / 8;
  const tileH = innerH / 4;

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const tx = Math.round(gridLeft + pad + c * (tileW + gap));
      const ty = Math.round(gridTop + pad + r * (tileH + gap));
      const tw = Math.round(tileW);
      const th = Math.round(tileH);
      const checkerDark = (r + c) % 2 === 0;
      const stoneTone = (r * 7 + c * 11) % 4;
      ctx.fillStyle = checkerDark
        ? stoneTone < 2
          ? '#177e8c'
          : '#1a8997'
        : stoneTone < 2
          ? '#2099a7'
          : '#24a5b2';
      ctx.fillRect(tx, ty, tw, th);

      // Top/left pixel highlight bevel + bottom/right pixel shade
      ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.fillRect(tx, ty, tw, 2);
      ctx.fillRect(tx, ty, 2, th);
      ctx.fillStyle = 'rgba(8, 43, 52, 0.72)';
      ctx.fillRect(tx, ty + th - 2, tw, 2);
      ctx.fillRect(tx + tw - 2, ty, 2, th);
    }
  }

  // Subtle Arcane Pool Emblem etched on sanctuary courtyard center
  const poolCx = gridLeft + gridWidth * 0.5;
  const poolCy = gridTop + gridHeight * 0.5;
  const poolR = Math.min(gridWidth, gridHeight) * 0.24;
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(poolCx, poolCy, poolR, 0, Math.PI * 2);
  ctx.stroke();
  const diamondR = poolR * 0.44;
  ctx.beginPath();
  ctx.moveTo(poolCx, poolCy - diamondR);
  ctx.lineTo(poolCx + diamondR, poolCy);
  ctx.lineTo(poolCx, poolCy + diamondR);
  ctx.lineTo(poolCx - diamondR, poolCy);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // 5. Four Corner Arcane Rune Pillars on the stone wall corners (zero DOM layers over canvas)
  const pillarCorners = [
    [wallLeft + 2, wallTop + 2],
    [wallRight - 2, wallTop + 2],
    [wallLeft + 2, wallBottom - 2],
    [wallRight - 2, wallBottom - 2],
  ];
  for (let i = 0; i < pillarCorners.length; i++) {
    const px = Math.round(pillarCorners[i][0]);
    const py = Math.round(pillarCorners[i][1]);
    // Stone pedestal base
    ctx.fillStyle = '#1e262f';
    ctx.fillRect(px - 8, py + 1, 16, 10);
    ctx.fillStyle = '#465462';
    ctx.fillRect(px - 6, py + 2, 12, 7);
    // Glowing cyan diamond crystal
    ctx.save();
    ctx.translate(px, py - 3);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(-6, -6, 12, 12);
    ctx.fillStyle = '#2dd4bf';
    ctx.fillRect(-5, -5, 10, 10);
    ctx.fillStyle = '#cffafe';
    ctx.fillRect(-3, -3, 5, 5);
    ctx.restore();
  }

  ctx.restore();
}
