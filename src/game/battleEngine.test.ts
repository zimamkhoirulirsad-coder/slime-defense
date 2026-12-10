import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BATTLE_UPGRADE_MAX_LEVEL,
  ENEMY_ARCHETYPES,
  GRID_COLS,
  GRID_ROWS,
  INITIAL_GOLD,
  INITIAL_HEARTS,
  MINE_BONUS_ORICHALCUM_AMOUNT_BY_STAR,
  PERIMETER_LENGTH,
  STAR_ATK_MULT,
  SUMMON_COST,
  TRACK_MAX_X,
  TRACK_MAX_Y,
  TRACK_MIN_X,
  TRACK_MIN_Y,
  assignSlimeToMine,
  canMergeSlimes,
  computeHitDamage,
  createInitialBattleState,
  getBattleBonusOrichalcum,
  getBattleUpgradeCost,
  getBattleUpgradePurchasedLevel,
  getBossVariantForRound,
  getEffectiveSlimeRange,
  getEffectiveSlimeStats,
  getElementAdvantageMultiplier,
  getEmptyTiles,
  getPerimeterPosition,
  getRoundBaseEnemyHp,
  getRoundStatsSummary,
  getSellValue,
  getSummonRarityWeights,
  isBattleUpgradeMaxed,
  isBossEnemyVariant,
  mergeSlimes,
  moveSlimeToEmptyTile,
  pickSummonSlimeId,
  purchaseBattleUpgrade,
  sellSlime,
  spawnEnemyForRound,
  stepBattleSimulation,
  summonRandomSlime,
  unlockMineSlot,
} from './battleEngine';
import {
  ENEMY_SPRITE_META,
  clampEnemyToPerimeterLane,
  getEnemySpriteSheetUrl,
  isEnemyMovingLeft,
} from './enemySprites';
import { SLIME_CATALOG, SLIME_MAP, getEffectiveSlimeEffect } from './slimeCatalog';
import { soundFx } from './sound';

const DECK = ['ember_pup', 'frost_blossom', 'sunny_hero'];
const OWNED = {
  sunny_hero: { slimeId: 'sunny_hero' },
  frost_blossom: { slimeId: 'frost_blossom' },
  ember_pup: { slimeId: 'ember_pup' },
};

test('summonRandomSlime deducts 100 Gold and places a 1-star slime on an empty tile', () => {
  const s0 = createInitialBattleState();
  assert.equal(s0.gold, INITIAL_GOLD);
  assert.equal(s0.hearts, INITIAL_HEARTS);

  const res = summonRandomSlime(s0, DECK, () => 0);
  assert.ok(res.summoned);
  assert.equal(res.state.gold, INITIAL_GOLD - SUMMON_COST);
  assert.equal(res.state.gridSlimes.length, 1);
  assert.equal(res.summoned.starLevel, 1);
  assert.ok(DECK.includes(res.summoned.slimeId));
  assert.equal(res.state.selectedSlimeId, null);
});

test('summon rarity weights shift at round 8+ and respect owned candidate pool', () => {
  const w1 = getSummonRarityWeights(1);
  assert.deepEqual(w1, { Common: 100, Rare: 60, Epic: 25, Legendary: 10 });

  const w8 = getSummonRarityWeights(8);
  assert.deepEqual(w8, { Common: 100, Rare: 60, Epic: 35, Legendary: 18 });

  const fullCatalogIds = SLIME_CATALOG.map((s) => s.id);
  // Catalog has Common (100), Rare (60), Epic (25), Legendary (10) -> total 195 on Rd1; 213 on Rd8+
  const commonId = pickSummonSlimeId(1, fullCatalogIds, () => 0.1);
  assert.equal(SLIME_MAP[commonId!].rarity, 'Common');

  const rareId = pickSummonSlimeId(1, fullCatalogIds, () => 120 / 195);
  assert.equal(SLIME_MAP[rareId!].rarity, 'Rare');

  const epicId = pickSummonSlimeId(1, fullCatalogIds, () => 170 / 195);
  assert.equal(SLIME_MAP[epicId!].rarity, 'Epic');

  const legId = pickSummonSlimeId(1, fullCatalogIds, () => 190 / 195);
  assert.equal(SLIME_MAP[legId!].rarity, 'Legendary');

  // Round 8+ boosts Epic & Legendary weights
  let epicRd1 = 0;
  let epicRd8 = 0;
  const N = 195 * 10;
  for (let i = 0; i < N; i++) {
    const r = (i + 0.5) / N;
    if (SLIME_MAP[pickSummonSlimeId(1, fullCatalogIds, () => r)!].rarity === 'Epic') epicRd1++;
    if (SLIME_MAP[pickSummonSlimeId(8, fullCatalogIds, () => r)!].rarity === 'Epic') epicRd8++;
  }
  assert.ok(epicRd8 > epicRd1, `Expected more Epics on Rd 8+ (${epicRd8}) vs Rd 1 (${epicRd1})`);

  // If player only owns Rare slimes, summon stays within owned pool
  const onlyRare = ['ember_pup', 'frost_blossom'];
  const picked = pickSummonSlimeId(10, onlyRare, () => 0.99);
  assert.ok(picked && onlyRare.includes(picked));
});

test('3-stack merge requires 3x B1->B2, 3x B2->B3, 3x B3->B4, 3x B4->B5 and caps at 5★', () => {
  assert.deepEqual(STAR_ATK_MULT, {
    1: 1,
    2: 3.3,
    3: 10.5,
    4: 32,
    5: 96,
  });

  const base = createInitialBattleState(900);
  const mk = (
    id: string,
    slimeId: string,
    starLevel: 1 | 2 | 3 | 4 | 5,
    row: number,
    col: number,
    stackCount = 1,
    kills = 1,
  ) => ({
    id,
    slimeId,
    starLevel,
    stackCount,
    row,
    col,
    cooldown: 0,
    kills,
    attackAnimTimer: 0,
    spawnPopTimer: 0,
  });

  // Different type or different star cannot merge
  assert.equal(
    canMergeSlimes(mk('a', 'ember_pup', 1, 0, 0), mk('b', 'frost_blossom', 1, 0, 1)),
    false,
  );
  assert.equal(
    canMergeSlimes(mk('a', 'ember_pup', 1, 0, 0), mk('b', 'ember_pup', 2, 0, 1)),
    false,
  );

  // 1★ + 1★ => 2/3 stacked 1★ (not evolved yet)
  let state = {
    ...base,
    gridSlimes: [
      mk('s1', 'sunny_hero', 1, 0, 0, 1, 2),
      mk('s2', 'sunny_hero', 1, 0, 1, 1, 3),
      mk('s3', 'sunny_hero', 1, 0, 2, 1, 1),
    ],
  };
  const stacked1 = mergeSlimes(state, 's1', 's2');
  assert.equal(stacked1.merged, true);
  assert.equal(stacked1.stacked, true);
  assert.equal(stacked1.evolved, false);
  assert.equal(stacked1.state.gridSlimes.length, 2);
  const s2Stacked = stacked1.state.gridSlimes.find((s) => s.id === 's2')!;
  assert.equal(s2Stacked.starLevel, 1);
  assert.equal(s2Stacked.stackCount, 2);
  assert.equal(getSellValue(1, 2), 100);
  assert.equal(
    getEffectiveSlimeStats(SLIME_MAP.sunny_hero, 1, undefined, state.upgrades, 2).atk,
    getEffectiveSlimeStats(SLIME_MAP.sunny_hero, 1, undefined, state.upgrades, 1).atk * 2,
  );

  // Adding 3rd 1★ => evolves to 2★ (B2)!
  const m2 = mergeSlimes(stacked1.state, 's3', 's2');
  assert.equal(m2.merged, true);
  assert.equal(m2.evolved, true);
  assert.equal(m2.state.gridSlimes.length, 1);
  assert.equal(m2.state.gridSlimes[0].starLevel, 2);
  assert.equal(m2.state.gridSlimes[0].stackCount, 1);
  assert.equal(m2.state.gridSlimes[0].kills, 6);
  assert.equal(m2.state.combinedCount, 1);

  // 3x 2★ => 3★ (B3)
  state = {
    ...m2.state,
    gridSlimes: [
      m2.state.gridSlimes[0],
      mk('s2b', 'sunny_hero', 2, 0, 2),
      mk('s2c', 'sunny_hero', 2, 0, 3),
    ],
  };
  const m3Step1 = mergeSlimes(state, 's2b', 's2');
  assert.equal(m3Step1.evolved, false);
  assert.equal(m3Step1.state.gridSlimes.find((s) => s.id === 's2')?.stackCount, 2);
  const m3 = mergeSlimes(m3Step1.state, 's2c', 's2');
  assert.equal(m3.evolved, true);
  assert.equal(m3.state.gridSlimes[0].starLevel, 3);
  assert.equal(m3.state.gridSlimes[0].stackCount, 1);
  assert.equal(m3.state.combinedCount, 2);

  // 3x 3★ => 4★ (B4)
  state = {
    ...m3.state,
    gridSlimes: [
      m3.state.gridSlimes[0],
      mk('s3b', 'sunny_hero', 3, 0, 3),
      mk('s3c', 'sunny_hero', 3, 0, 4),
    ],
  };
  const m4Step1 = mergeSlimes(state, 's3b', 's2');
  const m4 = mergeSlimes(m4Step1.state, 's3c', 's2');
  assert.equal(m4.evolved, true);
  assert.equal(m4.state.gridSlimes[0].starLevel, 4);
  assert.equal(m4.state.gridSlimes[0].stackCount, 1);
  assert.equal(getSellValue(4), 1400);

  // 3x 4★ => 5★ (B5)
  state = {
    ...m4.state,
    gridSlimes: [
      m4.state.gridSlimes[0],
      mk('s4b', 'sunny_hero', 4, 0, 4),
      mk('s4c', 'sunny_hero', 4, 0, 5),
    ],
  };
  const m5Step1 = mergeSlimes(state, 's4b', 's2');
  const m5 = mergeSlimes(m5Step1.state, 's4c', 's2');
  assert.equal(m5.evolved, true);
  assert.equal(m5.state.gridSlimes[0].starLevel, 5);
  assert.equal(m5.state.gridSlimes[0].stackCount, 1);
  assert.equal(getSellValue(5), 4000);

  // 5★ + 5★ is blocked (hard cap at 5 stars)
  const capBoard = {
    ...m5.state,
    gridSlimes: [m5.state.gridSlimes[0], mk('s5b', 'sunny_hero', 5, 0, 5)],
  };
  assert.equal(canMergeSlimes(capBoard.gridSlimes[0], capBoard.gridSlimes[1]), false);
  const blocked = mergeSlimes(capBoard, 's5b', 's2');
  assert.equal(blocked.merged, false);
  assert.equal(blocked.state.gridSlimes.length, 2);

  // Merging a 2/3 stack onto another 2/3 stack evolves target and leaves 1/3 on source
  const overflowBoard = {
    ...base,
    gridSlimes: [mk('left', 'sunny_hero', 1, 0, 0, 2), mk('right', 'sunny_hero', 1, 0, 1, 2)],
  };
  const overflowRes = mergeSlimes(overflowBoard, 'left', 'right');
  assert.equal(overflowRes.evolved, true);
  assert.equal(overflowRes.state.gridSlimes.find((s) => s.id === 'right')?.starLevel, 2);
  assert.equal(overflowRes.state.gridSlimes.find((s) => s.id === 'left')?.stackCount, 1);
});

test('element advantage triangle (Fire > Nature > Lightning > Ice > Fire) and crit math apply to damage', () => {
  assert.equal(getElementAdvantageMultiplier('Fire', 'Nature'), 1.2);
  assert.equal(getElementAdvantageMultiplier('Nature', 'Lightning'), 1.2);
  assert.equal(getElementAdvantageMultiplier('Lightning', 'Ice'), 1.2);
  assert.equal(getElementAdvantageMultiplier('Ice', 'Fire'), 1.2);

  assert.equal(getElementAdvantageMultiplier('Nature', 'Fire'), 0.85);
  assert.equal(getElementAdvantageMultiplier('Lightning', 'Nature'), 0.85);
  assert.equal(getElementAdvantageMultiplier('Ice', 'Lightning'), 0.85);
  assert.equal(getElementAdvantageMultiplier('Fire', 'Ice'), 0.85);

  assert.equal(getElementAdvantageMultiplier('Fire', 'Fire'), 1.0);
  assert.equal(getElementAdvantageMultiplier('Fire', 'Lightning'), 1.0);

  // Neutral non-crit: baseAtk 20, star 2 (x3.3 = 66), armor 0 => 66
  const neutralNoCrit = computeHitDamage({
    baseAtk: 20,
    starLevel: 2,
    armor: 0,
    attackerElement: 'Fire',
    defenderElement: 'Fire',
    critChance: 12,
    critDamage: 175,
    rng: () => 0.99,
  });
  assert.equal(neutralNoCrit.isCrit, false);
  assert.equal(neutralNoCrit.hasAdvantage, false);
  assert.equal(neutralNoCrit.damage, 66);

  // Advantage + Crit: 20 * 3.3 * 1.2 * 1.75 = 138.6 -> 139
  const advCrit = computeHitDamage({
    baseAtk: 20,
    starLevel: 2,
    armor: 0,
    attackerElement: 'Fire',
    defenderElement: 'Nature',
    critChance: 12,
    critDamage: 175,
    rng: () => 0.01,
  });
  assert.equal(advCrit.isCrit, true);
  assert.equal(advCrit.hasAdvantage, true);
  assert.equal(advCrit.damage, 139);

  // Disadvantage + 20% armor: 100 * 1 * 0.8 * 0.85 = 68
  const disadvArmor = computeHitDamage({
    baseAtk: 100,
    starLevel: 1,
    armor: 0.2,
    attackerElement: 'Fire',
    defenderElement: 'Ice',
    critChance: 0,
    critDamage: 150,
    rng: () => 0.5,
  });
  assert.equal(disadvArmor.damage, 68);
});

test('battle simulation floating indicator & crit hits trigger on advantage projectile hits', () => {
  const pos = getPerimeterPosition(1.5);
  const target = {
    ...spawnEnemyForRound(1, 1, false, () => 0.5),
    id: 'e_adv',
    element: 'Nature' as const,
    pathDist: 1.5,
    x: pos.x,
    y: pos.y,
    yOffset: 0,
    hp: 500,
    maxHp: 500,
    armor: 0,
  };
  const step = stepBattleSimulation(
    {
      ...createInitialBattleState(100),
      enemiesRemainingInWave: 0,
      enemies: [target],
      projectiles: [
        {
          id: 'p_adv',
          slimeId: 'ember_pup',
          sourceStarLevel: 1,
          element: 'Fire',
          x: pos.x,
          y: pos.y - 0.1,
          targetEnemyId: 'e_adv',
          damage: 20,
          critChance: 100,
          critDamage: 160,
          speed: 10,
          color: '#fb7185',
          sourceSlimeInstanceId: 's_1',
        },
      ],
    },
    0.05,
    OWNED,
    () => 0,
  );
  assert.equal(step.events.advantageHits, 1);
  assert.equal(step.events.critHits, 1);
  assert.ok(step.state.floatingBubbles.some((b) => b.text.includes('ADV!')));
  // 20 * 1.2 * 1.6 = 38.4 -> 38 damage (+ burn if triggered, HP <= 500 - 38)
  assert.ok(step.state.enemies[0].hp <= 500 - 38);
});

test('sellSlime refunds gold and removes slime from grid', () => {
  let state = createInitialBattleState(500);
  const r1 = summonRandomSlime(state, ['ember_pup'], () => 0);
  state = r1.state;
  const goldBeforeSell = state.gold;

  const sold = sellSlime(state, r1.summoned!.id);
  assert.equal(sold.goldGained, 50);
  assert.equal(sold.state.gold, goldBeforeSell + 50);
  assert.equal(sold.state.gridSlimes.length, 0);
});

test('moveSlimeToEmptyTile relocates slime to empty tile and blocks moving onto occupied tile', () => {
  let state = createInitialBattleState(500);
  const r1 = summonRandomSlime(state, ['ember_pup'], () => 0);
  state = r1.state;
  const r2 = summonRandomSlime(state, ['frost_blossom'], () => 0.1);
  state = r2.state;
  const first = state.gridSlimes[0];
  const second = state.gridSlimes[1];

  const blocked = moveSlimeToEmptyTile(state, first.id, second.row, second.col);
  assert.equal(blocked.gridSlimes[0].row, first.row);
  assert.equal(blocked.gridSlimes[0].col, first.col);

  const moved = moveSlimeToEmptyTile(state, first.id, 2, 5);
  const updatedFirst = moved.gridSlimes.find((s) => s.id === first.id)!;
  assert.equal(updatedFirst.row, 2);
  assert.equal(updatedFirst.col, 5);
  assert.equal(moved.selectedSlimeId, first.id);
});

test('battle upgrades scale 100, 150, 200... and hard cap at level 10', () => {
  assert.equal(BATTLE_UPGRADE_MAX_LEVEL, 10);
  assert.equal(getBattleUpgradeCost(1), 100);
  assert.equal(getBattleUpgradeCost(2), 150);
  assert.equal(getBattleUpgradeCost(3), 200);
  assert.equal(getBattleUpgradeCost(10), 550);

  let state = createInitialBattleState(10_000);
  for (let lv = 1; lv <= 10; lv++) {
    assert.equal(isBattleUpgradeMaxed(state.upgrades.atkLevel), false);
    const expectedCost = 100 + (lv - 1) * 50;
    const res = purchaseBattleUpgrade(state, 'atk');
    assert.equal(res.upgraded, true);
    assert.equal(res.cost, expectedCost);
    state = res.state;
  }

  assert.equal(getBattleUpgradePurchasedLevel(state.upgrades.atkLevel), 10);
  assert.equal(isBattleUpgradeMaxed(state.upgrades.atkLevel), true);

  const blocked = purchaseBattleUpgrade(state, 'atk');
  assert.equal(blocked.upgraded, false);
  assert.equal(blocked.maxed, true);
  assert.equal(blocked.state.upgrades.atkLevel, state.upgrades.atkLevel);
});

test('enemies loop continuously mid-round without heart damage; hearts are lost ONLY on timer expiration from remaining slimes', () => {
  const posStart = getPerimeterPosition(0);
  assert.equal(posStart.x, TRACK_MIN_X);
  assert.equal(posStart.y, TRACK_MAX_Y);
  assert.equal(getPerimeterPosition(11).x, TRACK_MAX_X);
  assert.equal(getPerimeterPosition(18).y, TRACK_MIN_Y);

  const normalEnemy = spawnEnemyForRound(1, 1, false, () => 0.5);
  const bossEnemy = spawnEnemyForRound(10, 2, true, () => 0.5);

  // Mid-round: enemy completing a perimeter lap wraps smoothly with ZERO heart damage
  const midRoundLapState = {
    ...createInitialBattleState(100),
    hearts: 10,
    roundTimer: 25,
    enemiesRemainingInWave: 0,
    enemies: [{ ...normalEnemy, pathDist: PERIMETER_LENGTH - 0.01 }],
  };
  const midRoundStep = stepBattleSimulation(midRoundLapState, 0.05, OWNED, () => 0.5);
  assert.equal(midRoundStep.events.heartsLost, 0);
  assert.equal(midRoundStep.state.hearts, 10);
  assert.equal(midRoundStep.state.enemies.length, 1);
  assert.ok(midRoundStep.state.enemies[0].pathDist < 1, 'Enemy wrapped cleanly to start of loop');

  // Round timer expiring with remaining normal slimes deducts 1 heart each (-2 total)
  const roundEndNormalState = {
    ...createInitialBattleState(100),
    hearts: 5,
    roundTimer: 0.02,
    enemiesRemainingInWave: 0,
    enemies: [
      { ...normalEnemy, id: 'n1', pathDist: 5 },
      { ...normalEnemy, id: 'n2', pathDist: 10 },
    ],
  };
  const roundEndNormal = stepBattleSimulation(roundEndNormalState, 0.05, OWNED, () => 0.5);
  assert.equal(roundEndNormal.events.heartsLost, 2);
  assert.equal(roundEndNormal.state.hearts, 3);
  assert.equal(roundEndNormal.state.round, 2);
  assert.equal(roundEndNormal.state.enemies.length, 0);
  assert.equal(roundEndNormal.state.isGameOver, false);

  // Round timer expiring with remaining boss deducts 3 hearts and triggers game over at 0 hearts
  const roundEndBossState = {
    ...roundEndNormal.state,
    hearts: 3,
    roundTimer: 0.02,
    enemiesRemainingInWave: 0,
    enemies: [{ ...bossEnemy, pathDist: 12 }],
  };
  const roundEndBoss = stepBattleSimulation(roundEndBossState, 0.05, OWNED, () => 0.5);
  assert.equal(roundEndBoss.events.heartsLost, 3);
  assert.equal(roundEndBoss.state.hearts, 0);
  assert.equal(roundEndBoss.state.isGameOver, true);
  assert.equal(roundEndBoss.events.gameOverTriggered, true);
});

test('enemy scaling matches 36 * 1.18^(round-1) and every 10th round spawns a boss with 10x HP', () => {
  for (const r of [1, 5, 10, 20, 30]) {
    assert.equal(getRoundBaseEnemyHp(r), Math.round(36 * Math.pow(1.18, r - 1)));
    const summary = getRoundStatsSummary(r);
    assert.equal(summary.standardHp, getRoundBaseEnemyHp(r));
    assert.equal(summary.bossHp, Math.round(getRoundBaseEnemyHp(r) * 10));
    assert.equal(summary.isBossRound, r % 10 === 0);
  }

  const initial = createInitialBattleState();
  assert.equal(initial.roundDuration, 40);
  assert.equal(initial.roundTimer, 40);

  let sim10 = stepBattleSimulation(
    { ...initial, round: 9, roundTimer: 5, enemiesRemainingInWave: 0, enemies: [] },
    0.05,
    OWNED,
    () => 0.5,
  ).state;
  assert.equal(sim10.round, 10);
  assert.equal(sim10.roundTimer, 40);

  for (let i = 0; i < 120; i++) {
    sim10 = stepBattleSimulation(sim10, 0.05, OWNED, () => 0.5).state;
  }
  assert.equal(sim10.bossSpawnedThisRound, true);
  const boss = sim10.enemies.find((e) => e.variant === 'boss');
  assert.ok(boss);
  assert.equal(boss.maxHp, Math.round(getRoundBaseEnemyHp(10) * 10));
});

test('operator ATK & Gold buffs apply to battle stats and gold rewards', () => {
  const s0 = createInitialBattleState(500, { operatorAtkLevel: 4, operatorGoldLevel: 4 });
  assert.equal(s0.operatorAtkBonusPct, 20);
  assert.equal(s0.operatorGoldBonusPct, 20);

  const statsNoBuff = getEffectiveSlimeStats(SLIME_MAP.ember_pup, 1, undefined, s0.upgrades, 1, 0);
  const statsWithBuff = getEffectiveSlimeStats(
    SLIME_MAP.ember_pup,
    1,
    undefined,
    s0.upgrades,
    1,
    s0.operatorAtkBonusPct,
  );
  assert.equal(statsNoBuff.atk, 10);
  assert.equal(statsWithBuff.atk, 12);

  // Clearing round 1 with +20% Gold bonus pays 20% more round clear Gold
  const noBuffClear = getRoundStatsSummary(1, 1, 0).clearBonusGold;
  const buffClear = getRoundStatsSummary(1, 1, 20).clearBonusGold;
  assert.equal(buffClear, Math.round(noBuffClear * 1.2));
});

test('mine slot unlock and assignment generates gold and rare bonus Orichalcum', () => {
  let state = createInitialBattleState(500);
  const r1 = summonRandomSlime(state, ['ember_pup'], () => 0);
  state = r1.state;

  const assigned = assignSlimeToMine(state, r1.summoned!.id, 0);
  assert.equal(assigned.assigned, true);
  assert.equal(assigned.state.gridSlimes.length, 0);
  assert.equal(assigned.state.mineSlots[0].assignedSlimeId, 'ember_pup');

  const unlocked = unlockMineSlot(assigned.state, 1);
  assert.equal(unlocked.unlocked, true);

  let bonusState = {
    ...unlocked.state,
    enemiesRemainingInWave: 0,
    enemies: [],
    mineSlots: unlocked.state.mineSlots.map((slot, idx) =>
      idx === 0 ? { ...slot, assignedStarLevel: 2 as const, progress: 0.996 } : slot,
    ),
  };
  const stepSuccess = stepBattleSimulation(bonusState, 0.05, OWNED, () => 0.01);
  assert.equal(stepSuccess.events.minePayouts, 1);
  assert.equal(stepSuccess.events.mineBonusOrichalcum, MINE_BONUS_ORICHALCUM_AMOUNT_BY_STAR[2]);
  assert.equal(getBattleBonusOrichalcum(stepSuccess.state), MINE_BONUS_ORICHALCUM_AMOUNT_BY_STAR[2]);
});

test('fast-clear immediately skips to next round when all monsters are killed before timer expires', () => {
  const enemy = spawnEnemyForRound(1, 1, false, () => 0.5);
  enemy.hp = 5;
  enemy.burnTimer = 1;
  enemy.burnDps = 200;

  let state = {
    ...createInitialBattleState(200),
    round: 1,
    roundTimer: 28,
    enemiesRemainingInWave: 0,
    enemies: [enemy],
  };

  const res = stepBattleSimulation(state, 0.05, OWNED, () => 0.5);
  assert.equal(res.events.enemiesKilled, 1);
  assert.equal(res.events.roundCleared, true);
  assert.equal(res.events.fastCleared, true);
  assert.equal(res.state.round, 2);
  assert.equal(res.state.roundTimer, state.roundDuration);
});

test('arena grid is 8x4 (32 tiles) and shooting range matches slime catalog rangeTiles', () => {
  assert.equal(GRID_COLS, 8);
  assert.equal(GRID_ROWS, 4);
  const empty = getEmptyTiles(createInitialBattleState());
  assert.equal(empty.length, 32);

  assert.equal(getEffectiveSlimeRange(SLIME_MAP.ember_pup, 1), 2.2);
  assert.equal(getEffectiveSlimeRange(SLIME_MAP.sunny_hero, 1), 2.5);

  const farEnemy = spawnEnemyForRound(1, 99, false, () => 0.5);
  farEnemy.pathDist = 9.24 + 2.62;
  farEnemy.x = TRACK_MAX_X;
  farEnemy.y = 2.0;

  const baseState = {
    ...createInitialBattleState(200),
    enemiesRemainingInWave: 0,
    enemies: [farEnemy],
    gridSlimes: [
      {
        id: 'slime_1',
        slimeId: 'ember_pup',
        starLevel: 1 as const,
        stackCount: 1,
        row: 0,
        col: 0,
        cooldown: 0,
        kills: 0,
        attackAnimTimer: 0,
        spawnPopTimer: 0,
      },
    ],
  };

  const outOfRange = stepBattleSimulation(baseState, 0.05, OWNED, () => 0.5);
  assert.equal(outOfRange.events.shotsFired, 0);

  const nearPathDist = PERIMETER_LENGTH - 4.74;
  const nearPos = getPerimeterPosition(nearPathDist);
  const nearEnemy = { ...farEnemy, pathDist: nearPathDist, x: nearPos.x, y: nearPos.y };
  const inRange = stepBattleSimulation({ ...baseState, enemies: [nearEnemy] }, 0.05, OWNED, () => 0.5);
  assert.equal(inRange.events.shotsFired, 1);
});

test('elemental status effects (burn, freeze, chain_lightning, poison, shatter, arcane_nova) scale and trigger cleanly', () => {
  for (const id of ['sunny_hero', 'ember_pup', 'frost_blossom', 'dusty_pebble', 'nebula_wish'] as const) {
    const def = SLIME_MAP[id];
    const lv1 = getEffectiveSlimeEffect(def, 1);
    const lv3 = getEffectiveSlimeEffect(def, 3);
    assert.ok(lv3.chancePct > lv1.chancePct);
    assert.ok(lv3.durationSec > lv1.durationSec);
  }

  soundFx.playShoot('Fire');
  soundFx.playShoot('Ice');
  soundFx.playShoot('Lightning');
  soundFx.playShoot('Nature');
  soundFx.playShoot('Earth');
  soundFx.playShoot('Arcane');
  soundFx.playElementEffect('burn');
  soundFx.playElementEffect('freeze');
  soundFx.playElementEffect('chain_lightning');
  soundFx.playElementEffect('poison');
  soundFx.playElementEffect('shatter');
  soundFx.playElementEffect('arcane_nova');
});

test('all 6 monster variants and 4 rotating boss models spawn with distinct stats and boss leak/kill rules', () => {
  assert.equal(ENEMY_ARCHETYPES.length, 10);
  const regulars = ENEMY_ARCHETYPES.filter((e) => !e.isBoss);
  const bosses = ENEMY_ARCHETYPES.filter((e) => e.isBoss);
  assert.equal(regulars.length, 6);
  assert.equal(bosses.length, 4);

  // Round 8+ spawns all 6 regular enemy archetypes across roll spectrum
  const seenRegular = new Set<string>();
  for (const r of [0.05, 0.2, 0.4, 0.6, 0.78, 0.95]) {
    const enemy = spawnEnemyForRound(8, 1, false, () => r);
    seenRegular.add(enemy.variant);
  }
  assert.deepEqual(
    [...seenRegular].sort(),
    ['armored', 'berserker', 'fast', 'specter', 'standard', 'swarm'],
  );

  // Bosses rotate across Round 10, 20, 30, 40
  assert.equal(getBossVariantForRound(10), 'boss');
  assert.equal(getBossVariantForRound(20), 'boss_titan');
  assert.equal(getBossVariantForRound(30), 'boss_phantom');
  assert.equal(getBossVariantForRound(40), 'boss_overlord');

  const b10 = spawnEnemyForRound(10, 1, true, () => 0.5);
  const b20 = spawnEnemyForRound(20, 2, true, () => 0.5);
  const b30 = spawnEnemyForRound(30, 3, true, () => 0.5);
  const b40 = spawnEnemyForRound(40, 4, true, () => 0.5);
  for (const b of [b10, b20, b30, b40]) {
    assert.equal(isBossEnemyVariant(b.variant), true);
  }
  assert.ok(b20.armor > b10.armor);
  assert.ok(b30.speed > b20.speed);
  assert.ok(b40.orichalcumDrop > b10.orichalcumDrop);

  // Non-classic boss costs 3 hearts at round timeout and defeat counts toward bossesDefeated
  const initial = createInitialBattleState();
  const nearEndTitan = { ...b20, pathDist: 10 };
  const timedOut = stepBattleSimulation(
    { ...initial, roundTimer: 0.02, enemies: [nearEndTitan], enemiesRemainingInWave: 0 },
    0.05,
    OWNED,
    () => 0.5,
  );
  assert.equal(timedOut.events.heartsLost, 3);
  assert.equal(timedOut.state.hearts, 7);

  const dyingOverlord = { ...b40, hp: 0 };
  const killed = stepBattleSimulation(
    { ...initial, enemies: [dyingOverlord], enemiesRemainingInWave: 1 },
    0.05,
    OWNED,
    () => 0.5,
  );
  assert.equal(killed.events.bossDefeated, true);
  assert.equal(killed.state.bossesDefeated, 1);
});

test('all 10 enemy models have valid spritesheet and atlas assets on disk and correct facing', () => {
  assert.equal(ENEMY_ARCHETYPES.length, 10);
  for (const arch of ENEMY_ARCHETYPES) {
    const meta = ENEMY_SPRITE_META[arch.variant];
    assert.ok(meta, `Missing sprite metadata for ${arch.variant}`);
    const sheetUrl = getEnemySpriteSheetUrl(arch.variant);
    assert.equal(sheetUrl, `/assets/enemies/${meta.folder}/spritesheet.png`);

    const sheetDiskPath = path.join(process.cwd(), 'public', 'assets', 'enemies', meta.folder, 'spritesheet.png');
    const atlasDiskPath = path.join(process.cwd(), 'public', 'assets', 'enemies', meta.folder, 'atlas.json');
    assert.equal(fs.existsSync(sheetDiskPath), true, `Missing spritesheet on disk: ${sheetDiskPath}`);
    assert.equal(fs.existsSync(atlasDiskPath), true, `Missing atlas on disk: ${atlasDiskPath}`);
    assert.ok(fs.statSync(sheetDiskPath).size > 500, `Spritesheet empty: ${sheetDiskPath}`);
  }

  // Bottom track (moving right) should not flip, top track (moving left) should flip
  assert.equal(isEnemyMovingLeft(2), false);
  assert.equal(isEnemyMovingLeft(PERIMETER_LENGTH * 0.6), true);

  // Mobile-size trench clamping: top-edge boss/regular never cross wallTop into Slime Defense land
  const mobileBounds = {
    minX: 2,
    minY: 2,
    maxX: 372,
    maxY: 222,
    wallLeft: 32,
    wallTop: 32,
    wallRight: 342,
    wallBottom: 192,
  };
  const topBoss = clampEnemyToPerimeterLane(180, 17, 12.9, 4, -0.62, GRID_COLS, GRID_ROWS, mobileBounds);
  assert.ok(topBoss.cy + 12.9 * 0.9 <= mobileBounds.wallTop + 0.01, `Top boss bled into wallTop: cy=${topBoss.cy}`);
  assert.ok(topBoss.cy >= mobileBounds.minY + 12.9 * 0.8, `Top boss clipped outer frame: cy=${topBoss.cy}`);

  // Even if rawPy tries to drift downward toward wallTop, clamping pushes it back into the top lane
  const pushedTop = clampEnemyToPerimeterLane(180, 38, 12.9, 4, -0.5, GRID_COLS, GRID_ROWS, mobileBounds);
  assert.ok(pushedTop.cy <= mobileBounds.wallTop - 12.9 * 0.92 + 0.01);

  // Left/Right/Bottom exclusion
  const leftEn = clampEnemyToPerimeterLane(28, 110, 9.3, -0.62, 2, GRID_COLS, GRID_ROWS, mobileBounds);
  assert.ok(leftEn.cx <= mobileBounds.wallLeft - 9.3 * 0.92 + 0.01);
  const rightEn = clampEnemyToPerimeterLane(344, 110, 9.3, 8.62, 2, GRID_COLS, GRID_ROWS, mobileBounds);
  assert.ok(rightEn.cx >= mobileBounds.wallRight + 9.3 * 0.92 - 0.01);
  const bottomEn = clampEnemyToPerimeterLane(180, 194, 12.9, 4, 4.62, GRID_COLS, GRID_ROWS, mobileBounds);
  assert.ok(bottomEn.cy >= mobileBounds.wallBottom + 12.9 * 0.92 - 0.01);
});


