import {
  BATTLE_UPGRADE_MAX_LEVEL,
  GRID_COLS,
  GRID_ROWS,
  MINE_STATS_BY_STAR,
  STAR_ATK_MULT,
  TRACK_MAX_X,
  TRACK_MAX_Y,
  TRACK_MIN_X,
  TRACK_MIN_Y,
  isBossEnemyVariant,
} from './battleEngine';
import {
  ARENA_DAILY_LIMIT,
  ARENA_ORICHALCUM_BY_TIER,
  OPERATOR_BUFF_COST_ORI,
  OPERATOR_BUFF_MAX_LEVEL,
  ORI_PER_USD,
  ROULETTE_SLICES,
  SLIME_PRICE_BY_RARITY,
} from './economy';
import { drawEnemySpriteOnCanvas } from './enemySprites';
import { PROMO2_TOTAL_DURATION_SEC, type PromoFeatureState } from './promoFeatureDirector';
import {
  drawCoinIcon,
  drawGlossButton,
  drawGoldStar,
  drawOrichalcumCrystal,
  drawParticles,
  drawPixelPanel,
  drawSlimeByCatalog,
  getCachedColosseumCanvas,
  getCachedLobbyCanvas,
  type PromoAssets,
  type PromoParticle,
} from './promoHtml5Renderer';
import { SLIME_MAP } from './slimeCatalog';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutBack(x: number): number {
  const c = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

function drawMotionBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  accentHex: string,
): void {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#070416');
  bg.addColorStop(0.55, '#120b2e');
  bg.addColorStop(1, '#060312');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Diagonal animated motion beams
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = accentHex;
  const shift = ((t * 90) % 120) - 60;
  for (let i = -2; i < 8; i++) {
    const x0 = i * 110 + shift;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + 42, 0);
    ctx.lineTo(x0 - 180 + 42, h);
    ctx.lineTo(x0 - 180, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Top & Bottom glowing accent rule
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, w, 4);
}

function drawChapterHeader(
  ctx: CanvasRenderingContext2D,
  w: number,
  state: PromoFeatureState,
): void {
  const { chapter, chapterLocalT } = state;
  const enter = easeOutBack(Math.min(1, chapterLocalT / 0.35));
  ctx.save();
  ctx.translate(w * 0.5, 86);
  ctx.scale(enter, enter);

  // Index chip
  ctx.fillStyle = chapter.accentHex;
  ctx.font = "900 14px Nunito, system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText(`FEATURE ${chapter.indexLabel} / 07`, 0, -28);

  // Kinetic Title
  ctx.font = "900 30px Nunito, system-ui, sans-serif";
  ctx.strokeStyle = '#050214';
  ctx.lineWidth = 6;
  ctx.strokeText(chapter.title, 0, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(chapter.title, 0, 6);

  // Subtitle
  ctx.fillStyle = '#cbd5e1';
  ctx.font = "800 14px Nunito, system-ui, sans-serif";
  ctx.fillText(chapter.subtitle, 0, 32);
  ctx.restore();
}

export function renderPromoFeatureFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: PromoFeatureState,
  particles: PromoParticle[],
  assets: PromoAssets,
): void {
  const { t, chapter, chapterLocalT } = state;
  drawMotionBackground(ctx, w, h, t, chapter.accentHex);

  if (chapter.id === 'intro') {
    const cachedLobby = getCachedLobbyCanvas(assets, w, h);
    if (cachedLobby) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.drawImage(cachedLobby, 0, 0);
      ctx.restore();
    }
    const pop = easeOutBack(Math.min(1, chapterLocalT / 0.45));
    if (assets.logo.complete && assets.logo.naturalWidth > 0) {
      const lw = 350 * pop;
      const lh = (assets.logo.naturalHeight / assets.logo.naturalWidth) * lw;
      ctx.drawImage(assets.logo, (w - lw) * 0.5, 190 - lh * 0.25, lw, lh);
    }
    drawSlimeByCatalog(ctx, assets, 'frost_blossom', 5, 130, 500, 108, t, 'idle', { showStars: true, glow: true });
    drawSlimeByCatalog(ctx, assets, 'sunny_hero', 5, 270, 470, 128, t, 'idle', { showStars: true, glow: true });
    drawSlimeByCatalog(ctx, assets, 'ember_pup', 5, 410, 500, 108, t, 'idle', { showStars: true, glow: true });

    drawPixelPanel(ctx, 70, 625, w - 140, 110, 'rgba(15, 23, 42, 0.92)', '#facc15', 10, 5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = "900 22px Nunito, system-ui, sans-serif";
    ctx.fillText('7 COMPLETE FEATURES', w * 0.5, 672);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = "800 14px Nunito, system-ui, sans-serif";
    ctx.fillText('100% OFFLINE · GUARDIANS · MINE · ARENA · USD', w * 0.5, 706);
  } else if (chapter.id === 'roster') {
    drawChapterHeader(ctx, w, state);
    const showcase = [
      { id: 'ember_pup', tag: 'Fire', color: '#fb7185' },
      { id: 'frost_blossom', tag: 'Ice', color: '#38bdf8' },
      { id: 'sunny_hero', tag: 'Lightning', color: '#facc15' },
      { id: 'ember_pup', tag: '5★ Evo', color: '#f97316' },
    ];
    showcase.forEach((item, idx) => {
      const appear = clamp01((chapterLocalT - idx * 0.35) / 0.35);
      if (appear <= 0) return;
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cw = 232;
      const ch = 190;
      const cx = 28 + col * 252;
      const cy = 175 + row * 206 + (1 - easeOutBack(appear)) * 28;
      drawPixelPanel(ctx, cx, cy, cw, ch, 'rgba(20, 16, 48, 0.92)', item.color, 10, 5);
      drawSlimeByCatalog(ctx, assets, item.id, (Math.min(5, idx + 2) as 1 | 2 | 3 | 4 | 5), cx + cw * 0.5, cy + 72, 92, t, 'idle', { showStars: true, glow: true });
      const def = SLIME_MAP[item.id];
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = "900 16px Nunito, system-ui, sans-serif";
      ctx.fillText(def.name, cx + cw * 0.5, cy + 138);
      ctx.fillStyle = item.color;
      ctx.font = "800 12px Nunito, system-ui, sans-serif";
      ctx.fillText(`${def.element} · ${def.rarity} · CRIT ${def.critChance}%`, cx + cw * 0.5, cy + 162);
    });

    drawPixelPanel(ctx, 28, 610, w - 56, 170, 'rgba(15, 23, 42, 0.94)', '#38bdf8', 10, 5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = "900 17px Nunito, system-ui, sans-serif";
    ctx.fillText('ELEMENT ADVANTAGE TRIANGLE', w * 0.5, 650);
    ctx.fillStyle = '#ffffff';
    ctx.font = "800 16px Nunito, system-ui, sans-serif";
    ctx.fillText('Fire > Nature > Lightning > Ice > Fire', w * 0.5, 692);
    ctx.fillStyle = '#4ade80';
    ctx.font = "900 20px Nunito, system-ui, sans-serif";
    ctx.fillText('ADV HIT ×1.2 DMG · CRIT UP TO 200%', w * 0.5, 740);
  } else if (chapter.id === 'merge') {
    drawChapterHeader(ctx, w, state);
    drawPixelPanel(ctx, 46, 190, w - 92, 340, 'rgba(20, 16, 52, 0.94)', '#fbbf24', 14, 6);
    drawSlimeByCatalog(
      ctx,
      assets,
      'ember_pup',
      state.mergeShowcaseStar,
      w * 0.5,
      340,
      168,
      t,
      state.mergeShowcaseStar >= 4 ? 'ranged' : 'idle',
      {
        showStars: true,
        stackCount: state.mergeShowcaseStack,
        glow: true,
      },
    );
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = "900 32px Nunito, system-ui, sans-serif";
    ctx.fillText(`${state.mergeShowcaseStar}★ · ×${state.mergeShowcaseMult} ATK`, w * 0.5, 480);

    // Bottom multiplier ladder
    const stars = [1, 2, 3, 4, 5] as const;
    stars.forEach((st, idx) => {
      const bw = 90;
      const bx = 25 + idx * 100;
      const active = st <= state.mergeShowcaseStar;
      drawPixelPanel(
        ctx,
        bx,
        568,
        bw,
        118,
        active ? 'rgba(120, 53, 15, 0.85)' : 'rgba(15, 23, 42, 0.85)',
        active ? '#fde047' : '#334155',
        8,
        4,
      );
      ctx.textAlign = 'center';
      ctx.fillStyle = active ? '#fde047' : '#94a3b8';
      ctx.font = "900 18px Nunito, system-ui, sans-serif";
      ctx.fillText(`${st}★`, bx + bw * 0.5, 614);
      ctx.fillStyle = '#ffffff';
      ctx.font = "900 16px Nunito, system-ui, sans-serif";
      ctx.fillText(`×${STAR_ATK_MULT[st]}`, bx + bw * 0.5, 650);
    });
  } else if (chapter.id === 'battle') {
    drawChapterHeader(ctx, w, state);
    const arenaX = 24;
    const arenaY = 175;
    const arenaW = w - 48;
    const arenaH = 380;
    drawPixelPanel(ctx, arenaX, arenaY, arenaW, arenaH, '#161136', '#fb7185', 12, 6);
    const wallX = arenaX + 38;
    const wallY = arenaY + 42;
    const wallW = arenaW - 76;
    const wallH = arenaH - 84;
    drawPixelPanel(ctx, wallX, wallY, wallW, wallH, '#5167a8', '#c7d2fe', 8, 4);
    const gx = wallX + 8;
    const gy = wallY + 8;
    const gw = wallW - 16;
    const gh = wallH - 16;
    const gap = 4;
    const tw = (gw - gap * (GRID_COLS + 1)) / GRID_COLS;
    const th = (gh - gap * (GRID_ROWS + 1)) / GRID_ROWS;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#2f205e' : '#3e2b79';
        ctx.fillRect(gx + gap + c * (tw + gap), gy + gap + r * (th + gap), tw, th);
      }
    }
    for (const gs of state.battle.gridSlimes) {
      const cx = gx + gap + gs.col * (tw + gap) + tw * 0.5;
      const cy = gy + gap + gs.row * (th + gap) + th * 0.5;
      drawSlimeByCatalog(ctx, assets, gs.slimeId, gs.starLevel, cx, cy, Math.min(tw, th) * 0.9, t, 'ranged', { showStars: true, glow: true });
    }
    // Draw live enemies on perimeter with uploaded spritesheets
    for (const en of state.battle.enemies) {
      const px =
        en.x < 0
          ? arenaX + 19
          : en.x > GRID_COLS
            ? arenaX + arenaW - 19
            : gx + (en.x / GRID_COLS) * gw;
      const py =
        en.y < 0
          ? arenaY + 21
          : en.y > GRID_ROWS
            ? arenaY + arenaH - 21
            : gy + (en.y / GRID_ROWS) * gh;
      const enBoss = isBossEnemyVariant(en.variant);
      const baseR = enBoss ? 18 : en.variant === 'armored' || en.variant === 'berserker' ? 12 : 10;
      drawEnemySpriteOnCanvas(
        ctx,
        en.variant,
        px,
        py,
        baseR,
        t,
        en.element,
        en.hp,
        en.maxHp,
        {
          pathDist: en.pathDist,
          frozen: en.freezeTimer > 0,
          burning: en.burnTimer > 0,
          shocked: en.shockTimer > 0,
          slowed: en.slowTimer > 0,
          hitFlashTimer: en.hitFlashTimer,
          sheetOverride: assets.enemySheets?.[en.variant],
          showBossHpNumber: false,
        },
      );
    }
    void TRACK_MIN_X;
    void TRACK_MAX_X;
    void TRACK_MIN_Y;
    void TRACK_MAX_Y;

    drawPixelPanel(ctx, 24, 585, w - 48, 195, 'rgba(15, 23, 42, 0.94)', '#38bdf8', 10, 5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = "900 20px Nunito, system-ui, sans-serif";
    ctx.fillText(`ROUND ${state.battle.round} BOSS · FORGE LV.${BATTLE_UPGRADE_MAX_LEVEL} CAP`, w * 0.5, 636);
    ctx.fillStyle = '#ffffff';
    ctx.font = "800 16px Nunito, system-ui, sans-serif";
    ctx.fillText(`ATK Lv.${state.battle.upgrades.atkLevel} · SPD Lv.${state.battle.upgrades.spdLevel} · GOLD Lv.${state.battle.upgrades.goldLevel}`, w * 0.5, 682);
    ctx.fillStyle = '#4ade80';
    ctx.font = "900 16px Nunito, system-ui, sans-serif";
    ctx.fillText('TIME-UP HEART DAMAGE (-1 NORMAL / -3 BOSS)', w * 0.5, 728);
  } else if (chapter.id === 'mine') {
    drawChapterHeader(ctx, w, state);
    for (let i = 0; i < 5; i++) {
      const slot = state.battle.mineSlots[i];
      const by = 185 + i * 116;
      drawPixelPanel(
        ctx,
        36,
        by,
        w - 72,
        100,
        slot?.unlocked ? 'rgba(69, 26, 3, 0.55)' : 'rgba(15, 23, 42, 0.85)',
        slot?.unlocked ? '#fbbf24' : '#475569',
        10,
        4,
      );
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = "900 18px Nunito, system-ui, sans-serif";
      ctx.fillText(`MINE BAY #${i + 1}`, 62, by + 40);
      ctx.fillStyle = slot?.unlocked ? '#fde047' : '#94a3b8';
      ctx.font = "800 14px Nunito, system-ui, sans-serif";
      const stats = MINE_STATS_BY_STAR[(Math.min(5, i + 1) as 1 | 2 | 3 | 4 | 5)];
      ctx.fillText(
        slot?.assignedSlimeId
          ? `ACTIVE · +${stats.payoutAmount} Gold / ${stats.cycleSeconds}s + Bonus Ori`
          : slot?.unlocked
            ? `READY FOR GUARDIAN · Up to +${stats.payoutAmount} Gold`
            : `UNLOCKABLE IN BATTLE · Passive Gold & Orichalcum`,
        62,
        by + 70,
      );
      drawCoinIcon(ctx, w - 94, by + 50, 14);
      drawOrichalcumCrystal(ctx, w - 62, by + 50, 24);
    }
  } else if (chapter.id === 'arena_roulette') {
    drawChapterHeader(ctx, w, state);
    const cachedCol = getCachedColosseumCanvas(assets, w, h);
    if (cachedCol) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.drawImage(cachedCol, 0, 0);
      ctx.restore();
    }
    drawPixelPanel(ctx, 32, 180, w - 64, 155, 'rgba(69, 10, 26, 0.86)', '#fb7185', 10, 5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = "900 19px Nunito, system-ui, sans-serif";
    ctx.fillText(`RANKED ARENA · ${ARENA_DAILY_LIMIT} BATTLES / DAY`, w * 0.5, 224);
    ctx.fillStyle = '#ffffff';
    ctx.font = "800 15px Nunito, system-ui, sans-serif";
    ctx.fillText(`Dynamic ±20% Squad Bots · Master Win +${ARENA_ORICHALCUM_BY_TIER.Master} Ori`, w * 0.5, 262);
    ctx.fillStyle = '#fb7185';
    ctx.font = "800 14px Nunito, system-ui, sans-serif";
    ctx.fillText('Bronze → Silver → Gold → Platinum → Diamond → Master', w * 0.5, 298);

    // Animated Spinning Roulette Wheel
    const wheelX = w * 0.5;
    const wheelY = 550;
    const wheelR = 148;
    const sliceAng = (Math.PI * 2) / ROULETTE_SLICES.length;
    ctx.save();
    ctx.translate(wheelX, wheelY);
    ctx.rotate((state.rouletteAngleDeg * Math.PI) / 180);
    ROULETTE_SLICES.forEach((sl, idx) => {
      const a0 = -Math.PI / 2 + idx * sliceAng - sliceAng * 0.5;
      ctx.fillStyle = sl.color;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, wheelR, a0, a0 + sliceAng);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.save();
      ctx.rotate(a0 + sliceAng * 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.font = "900 13px Nunito, system-ui, sans-serif";
      ctx.textAlign = 'center';
      ctx.fillText(sl.label.replace('Orichalcum', 'Ori'), wheelR * 0.62, 5);
      ctx.restore();
    });
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Pointer triangle at top of wheel
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(wheelX, wheelY - wheelR + 10);
    ctx.lineTo(wheelX - 14, wheelY - wheelR - 18);
    ctx.lineTo(wheelX + 14, wheelY - wheelR - 18);
    ctx.closePath();
    ctx.fill();

    drawPixelPanel(ctx, 84, 735, w - 168, 66, 'rgba(15, 23, 42, 0.92)', '#c084fc', 10, 4);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e9d5ff';
    ctx.font = "900 19px Nunito, system-ui, sans-serif";
    const rouletteMsg =
      state.rouletteWonSliceIndex !== null
        ? `WON ${ROULETTE_SLICES[state.rouletteWonSliceIndex].label.toUpperCase()}!`
        : 'FREE DAILY SPIN · WIN 120 ORI!';
    ctx.fillText(rouletteMsg, w * 0.5, 775);
  } else if (chapter.id === 'shop_buffs') {
    drawChapterHeader(ctx, w, state);
    const items = [
      {
        title: 'GEM SLIME SHOP',
        desc: `Common ${SLIME_PRICE_BY_RARITY.Common} · Rare ${SLIME_PRICE_BY_RARITY.Rare} · Epic ${SLIME_PRICE_BY_RARITY.Epic} · Legendary ${SLIME_PRICE_BY_RARITY.Legendary}`,
        color: '#38bdf8',
      },
      {
        title: `OPERATOR +5% ATK (${state.profile.operatorAtkLevel}/${OPERATOR_BUFF_MAX_LEVEL})`,
        desc: `Permanent Squad ATK Boost · ${OPERATOR_BUFF_COST_ORI.toLocaleString()} Ori`,
        color: '#fb7185',
      },
      {
        title: `OPERATOR +5% GOLD (${state.profile.operatorGoldLevel}/${OPERATOR_BUFF_MAX_LEVEL})`,
        desc: `Permanent Gold Gain Boost · ${OPERATOR_BUFF_COST_ORI.toLocaleString()} Ori`,
        color: '#facc15',
      },
      {
        title: 'DAILY QUESTS & MAILBOX',
        desc: 'Claim Tickets, Gems & Orichalcum Rewards',
        color: '#4ade80',
      },
    ];
    items.forEach((it, idx) => {
      const cy = 185 + idx * 146;
      drawPixelPanel(ctx, 32, cy, w - 64, 126, 'rgba(15, 23, 42, 0.92)', it.color, 10, 5);
      ctx.textAlign = 'left';
      ctx.fillStyle = it.color;
      ctx.font = "900 18px Nunito, system-ui, sans-serif";
      ctx.fillText(it.title, 56, cy + 48);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = "800 14px Nunito, system-ui, sans-serif";
      ctx.fillText(it.desc, 56, cy + 84);
    });
  } else if (chapter.id === 'exchange') {
    drawChapterHeader(ctx, w, state);
    const steps = [
      { label: '1. DIRECT ORI INCOME', val: 'Battles, Arena & Quests → Instant Ori', active: state.exchangeStep >= 0 },
      { label: '2. READY ORICHALCUM', val: `${ORI_PER_USD.toLocaleString()} Ori = $1 USD`, active: state.exchangeStep >= 1 },
      { label: '3. EARNER PASS', val: 'Unlocked ($1 Simulated Checkout)', active: state.exchangeStep >= 2 },
      { label: '4. USD CASHOUT', val: `$${state.profile.usdBalance.toFixed(2)} USD · Friday Batch`, active: state.exchangeStep >= 3 },
    ];
    steps.forEach((st, idx) => {
      const cy = 190 + idx * 145;
      drawPixelPanel(
        ctx,
        36,
        cy,
        w - 72,
        122,
        st.active ? 'rgba(6, 78, 59, 0.55)' : 'rgba(15, 23, 42, 0.85)',
        st.active ? '#4ade80' : '#475569',
        10,
        5,
      );
      ctx.textAlign = 'left';
      ctx.fillStyle = st.active ? '#86efac' : '#94a3b8';
      ctx.font = "900 16px Nunito, system-ui, sans-serif";
      ctx.fillText(st.label, 62, cy + 46);
      ctx.fillStyle = '#ffffff';
      ctx.font = "900 20px Nunito, system-ui, sans-serif";
      ctx.fillText(st.val, 62, cy + 84);
    });
  } else {
    // End Card
    const cachedLobby = getCachedLobbyCanvas(assets, w, h);
    if (cachedLobby) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.drawImage(cachedLobby, 0, 0);
      ctx.restore();
    }
    if (assets.logo.complete && assets.logo.naturalWidth > 0) {
      const lw = 340;
      const lh = (assets.logo.naturalHeight / assets.logo.naturalWidth) * lw;
      ctx.drawImage(assets.logo, (w - lw) * 0.5, 92, lw, lh);
    }
    drawSlimeByCatalog(ctx, assets, 'ember_pup', 5, 130, 440, 114, t, 'idle', { showStars: true, glow: true });
    drawSlimeByCatalog(ctx, assets, 'sunny_hero', 5, 270, 405, 136, t, 'idle', { showStars: true, glow: true });
    drawSlimeByCatalog(ctx, assets, 'frost_blossom', 5, 410, 440, 114, t, 'idle', { showStars: true, glow: true });

    drawPixelPanel(ctx, 90, 560, w - 180, 92, 'rgba(2, 6, 23, 0.9)', '#4ade80', 12, 5);
    drawOrichalcumCrystal(ctx, 148, 606, 36);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4ade80';
    ctx.font = "900 36px Nunito, system-ui, sans-serif";
    ctx.fillText(`$${state.profile.usdBalance.toFixed(2)}`, w * 0.55, 619);

    drawGlossButton(ctx, 110, 720, w - 220, 74, 'yellow');
    ctx.fillStyle = '#451a03';
    ctx.font = "900 28px Nunito, system-ui, sans-serif";
    ctx.fillText('INFINITE', w * 0.5, 767);
  }

  drawParticles(ctx, particles);

  // Thin bottom progress strip
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(0, h - 5, w, 5);
  ctx.fillStyle = chapter.accentHex;
  ctx.fillRect(0, h - 5, w * clamp01(t / PROMO2_TOTAL_DURATION_SEC), 5);
  ctx.restore();

  void drawGoldStar;
}
