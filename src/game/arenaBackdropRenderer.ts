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

  // 2. Wide Pixel-Art Cobblestone Monster Patrol Highway framing the central stone wall
  const snap = (v: number) => Math.round(v / 2) * 2;
  const padOuter = Math.max(4, snap(borderInset + m.trenchHalf * 0.16));
  const roadOuterLeft = padOuter;
  const roadOuterTop = padOuter;
  const roadOuterRight = snap(w - padOuter);
  const roadOuterBottom = snap(h - padOuter);

  const innerGrassMargin = Math.max(2, snap(m.trenchHalf * 0.1));
  const roadInnerLeft = snap(wallLeft - innerGrassMargin);
  const roadInnerTop = snap(wallTop - innerGrassMargin);
  const roadInnerRight = snap(wallRight + innerGrassMargin);
  const roadInnerBottom = snap(wallBottom + innerGrassMargin);

  // Chunky 2px dark pixel border around outer turf edge
  ctx.fillStyle = '#2d0f05';
  ctx.fillRect(
    roadOuterLeft - 4,
    roadOuterTop - 4,
    roadOuterRight - roadOuterLeft + 8,
    roadOuterBottom - roadOuterTop + 8,
  );

  // Warm terracotta-earth rim along outer road
  ctx.fillStyle = '#9c3e16';
  ctx.fillRect(
    roadOuterLeft - 2,
    roadOuterTop - 2,
    roadOuterRight - roadOuterLeft + 4,
    roadOuterBottom - roadOuterTop + 4,
  );

  // Main sandy monster patrol road bed
  ctx.fillStyle = '#c89254';
  ctx.fillRect(
    roadOuterLeft,
    roadOuterTop,
    roadOuterRight - roadOuterLeft,
    roadOuterBottom - roadOuterTop,
  );

  // Sunlit center track band along the monster lane
  const midTrim = Math.max(4, snap(m.trenchHalf * 0.22));
  ctx.fillStyle = '#dbae72';
  ctx.fillRect(
    roadOuterLeft + midTrim,
    roadOuterTop + midTrim,
    roadOuterRight - roadOuterLeft - midTrim * 2,
    roadOuterBottom - roadOuterTop - midTrim * 2,
  );

  // Staggered pixel cobblestone pavers repeating along all 4 lanes of the monster highway
  const paverStep = Math.max(18, snap(m.trenchHalf * 0.95));
  for (let px = roadOuterLeft + 14; px < roadOuterRight - 18; px += paverStep) {
    drawCobblePatch(ctx, snap(px), snap(m.laneTop), true, Math.max(5, Math.min(8, m.trenchHalf * 0.26)));
    drawCobblePatch(ctx, snap(px), snap(m.laneBottom), true, Math.max(5, Math.min(8, m.trenchHalf * 0.26)));
  }
  for (let py = roadOuterTop + 18; py < roadOuterBottom - 18; py += paverStep) {
    drawCobblePatch(ctx, snap(m.laneLeft), snap(py), false, Math.max(5, Math.min(8, m.trenchHalf * 0.26)));
    drawCobblePatch(ctx, snap(m.laneRight), snap(py), false, Math.max(5, Math.min(8, m.trenchHalf * 0.26)));
  }

  // Scalloped pixel turf border hugging the outside of the central fortress wall
  ctx.fillStyle = '#2d0f05';
  ctx.fillRect(
    roadInnerLeft - 2,
    roadInnerTop - 2,
    roadInnerRight - roadInnerLeft + 4,
    roadInnerBottom - roadInnerTop + 4,
  );
  ctx.fillStyle = '#8c3715';
  ctx.fillRect(
    roadInnerLeft,
    roadInnerTop,
    roadInnerRight - roadInnerLeft,
    roadInnerBottom - roadInnerTop,
  );

  // Chunky 2px pixel grass teeth along top & bottom edges of the central island and outer road
  const tuftStep = 12;
  for (let tx = snap(roadInnerLeft + 4); tx < roadInnerRight - 6; tx += tuftStep) {
    ctx.fillStyle = '#b95524';
    ctx.fillRect(tx, roadInnerTop - 2, 6, 4);
    ctx.fillRect(tx + 2, roadInnerBottom - 2, 6, 4);
    ctx.fillStyle = '#3b1207';
    ctx.fillRect(tx, roadInnerTop - 4, 4, 2);
    ctx.fillRect(tx + 2, roadInnerBottom + 2, 4, 2);
  }
  for (let tx = snap(roadOuterLeft + 6); tx < roadOuterRight - 8; tx += tuftStep + 2) {
    ctx.fillStyle = '#b64d1d';
    ctx.fillRect(tx, roadOuterTop, 6, 4);
    ctx.fillRect(tx + 2, roadOuterBottom - 4, 6, 4);
  }

  // Pixel pebbles inside the road (avoiding central island)
  const sandStep = Math.max(10, snap(m.trenchHalf * 0.45));
  for (let y = snap(roadOuterTop + 6); y < roadOuterBottom - 6; y += sandStep) {
    for (let x = snap(roadOuterLeft + 6); x < roadOuterRight - 6; x += sandStep) {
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
        ctx.fillStyle = '#9e6d39';
        ctx.fillRect(x, y, 4, 2);
      } else if (hash % 7 === 0) {
        ctx.fillStyle = '#edd09d';
        ctx.fillRect(x + 2, y + 2, 2, 2);
      }
    }
  }

  // Pixel trail direction chevrons showing monster clockwise march
  const chevSize = Math.max(2, snap(m.trenchHalf * 0.12));
  drawRoadChevron(ctx, snap(w * 0.32), snap(m.laneTop), 'right', chevSize);
  drawRoadChevron(ctx, snap(w * 0.68), snap(m.laneTop), 'right', chevSize);
  drawRoadChevron(ctx, snap(w * 0.32), snap(m.laneBottom), 'left', chevSize);
  drawRoadChevron(ctx, snap(w * 0.68), snap(m.laneBottom), 'left', chevSize);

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

  // 4. Pixel-Art Masonry Fortress Wall + Checkered Dungeon Stone Courtyard (zero smooth vector arcs!)
  const { gridLeft, gridTop, gridWidth, gridHeight } = m;
  const wallX = snap(wallLeft);
  const wallY = snap(wallTop);
  const wallW = Math.max(12, snap(wallRight - wallLeft));
  const wallH = Math.max(12, snap(wallBottom - wallTop));

  // Crisp pixel drop shadow beneath stone wall
  ctx.fillStyle = '#2b0f05';
  ctx.fillRect(wallX, wallY + wallH, wallW, 4);

  // Dark pixel outline + solid stepped slate masonry (no smooth linearGradient!)
  ctx.fillStyle = '#141a24';
  ctx.fillRect(wallX, wallY, wallW, wallH);
  ctx.fillStyle = '#4e5d70';
  ctx.fillRect(wallX + 2, wallY + 2, wallW - 4, wallH - 4);
  ctx.fillStyle = '#78899e';
  ctx.fillRect(wallX + 2, wallY + 2, wallW - 4, 4);
  ctx.fillStyle = '#333e4d';
  ctx.fillRect(wallX + 2, wallY + wallH - 6, wallW - 4, 4);

  // Pixel mortar joints along top/bottom/side battlements so the wall reads as carved pixel blocks
  ctx.fillStyle = '#1b222e';
  for (let bx = wallX + 18; bx < wallX + wallW - 14; bx += 22) {
    ctx.fillRect(bx, wallY + 2, 2, Math.max(4, snap(gridTop - wallY)));
    ctx.fillRect(bx + 10, snap(gridTop + gridHeight), 2, Math.max(4, wallY + wallH - snap(gridTop + gridHeight) - 2));
  }
  for (let by = wallY + 18; by < wallY + wallH - 14; by += 20) {
    ctx.fillRect(wallX + 2, by, Math.max(4, snap(gridLeft - wallX)), 2);
    ctx.fillRect(snap(gridLeft + gridWidth), by + 8, Math.max(4, wallX + wallW - snap(gridLeft + gridWidth) - 2), 2);
  }

  // Deep pixel mortar bed inside courtyard
  const gx = Math.round(gridLeft);
  const gy = Math.round(gridTop);
  const gw = Math.round(gridWidth);
  const gh = Math.round(gridHeight);
  ctx.fillStyle = '#07222b';
  ctx.fillRect(gx - 2, gy - 2, gw + 4, gh + 4);
  ctx.fillStyle = '#0a3642';
  ctx.fillRect(gx, gy, gw, gh);

  // 32 Checkered Pixel-Art Stone Slabs with chunky 2px highlights, dark borders & pixel stone cracks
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
      const stoneHash = (r * 13 + c * 17) % 5;

      // Outer 1px dark stone crevice
      ctx.fillStyle = '#062028';
      ctx.fillRect(tx - 1, ty - 1, tw + 2, th + 2);

      // Main pixel slab fill
      ctx.fillStyle = checkerDark
        ? stoneHash < 2
          ? '#146978'
          : '#177585'
        : stoneHash < 2
          ? '#1e8b9c'
          : '#2296a8';
      ctx.fillRect(tx, ty, tw, th);

      // Chunky 2px top/left pixel highlight + 2px bottom/right pixel shadow + corner pixel notches
      ctx.fillStyle = checkerDark ? '#38a3b5' : '#56c2d4';
      ctx.fillRect(tx, ty, tw - 2, 2);
      ctx.fillRect(tx, ty, 2, th - 2);

      ctx.fillStyle = '#093945';
      ctx.fillRect(tx + 2, ty + th - 2, tw - 2, 2);
      ctx.fillRect(tx + tw - 2, ty + 2, 2, th - 2);

      // Subtle pixel brick detail / moss dot per tile for authentic 16-bit texture
      if (stoneHash === 0) {
        ctx.fillStyle = '#0c4857';
        ctx.fillRect(tx + 5, ty + 6, 4, 2);
        ctx.fillRect(tx + 7, ty + 8, 2, 2);
      } else if (stoneHash === 2) {
        ctx.fillStyle = '#2dd4bf';
        ctx.fillRect(tx + tw - 7, ty + th - 6, 2, 2);
      } else if (stoneHash === 4) {
        ctx.fillStyle = '#0c4857';
        ctx.fillRect(tx + tw - 9, ty + 5, 4, 2);
      }
    }
  }

  // Stepped Pixel-Art Rune Cross at courtyard center (strictly axis-aligned pixel blocks, no smooth arc!)
  const poolCx = snap(gridLeft + gridWidth * 0.5);
  const poolCy = snap(gridTop + gridHeight * 0.5);
  ctx.fillStyle = 'rgba(103, 232, 249, 0.22)';
  ctx.fillRect(poolCx - 12, poolCy - 2, 24, 4);
  ctx.fillRect(poolCx - 2, poolCy - 12, 4, 24);
  ctx.fillRect(poolCx - 6, poolCy - 6, 12, 12);
  ctx.fillStyle = 'rgba(14, 116, 144, 0.45)';
  ctx.fillRect(poolCx - 4, poolCy - 4, 8, 8);

  // 5. Four Corner Pixel-Art Rune Braziers (axis-aligned stepped pixel gems — no rotated smooth squares!)
  const pillarCorners = [
    [wallX + 4, wallY + 4],
    [wallX + wallW - 4, wallY + 4],
    [wallX + 4, wallY + wallH - 4],
    [wallX + wallW - 4, wallY + wallH - 4],
  ];
  for (let i = 0; i < pillarCorners.length; i++) {
    const px = snap(pillarCorners[i][0]);
    const py = snap(pillarCorners[i][1]);
    // Dark pixel turret base
    ctx.fillStyle = '#111622';
    ctx.fillRect(px - 8, py - 8, 16, 16);
    ctx.fillStyle = '#3f4e63';
    ctx.fillRect(px - 6, py - 6, 12, 12);
    // Stepped pixel cyan crystal
    ctx.fillStyle = '#0d9488';
    ctx.fillRect(px - 4, py - 2, 8, 4);
    ctx.fillRect(px - 2, py - 4, 4, 8);
    ctx.fillStyle = '#5eead4';
    ctx.fillRect(px - 2, py - 2, 4, 4);
    ctx.fillStyle = '#ecfeff';
    ctx.fillRect(px - 2, py - 2, 2, 2);
  }

  ctx.restore();
}
