import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROMO_TOTAL_DURATION_SEC,
  advancePromoDirectorTo,
  createPromoDirectorState,
} from './promoDirector';
import { isBossEnemyVariant } from './battleEngine';
import { getTotalVaultOrichalcum } from './economy';

test('promoDirector executes real summons, 2/3 stack merge, 5-star evolutions, upgrades, mine, boss defeat, and USD cash-out', () => {
  const start = createPromoDirectorState();
  assert.equal(start.act, 'lobby');
  assert.equal(start.battle.round, 4);
  assert.ok(start.battle.gridSlimes.length >= 2);
  assert.ok(start.battle.enemies.length >= 3);

  // Mid-summon phase: 3 fire slimes summoned via summonRandomSlime
  const afterSummons = advancePromoDirectorTo(5.8);
  assert.equal(afterSummons.act, 'battle');
  const fireCount = afterSummons.battle.gridSlimes.filter((g) => g.slimeId === 'ember_pup').length;
  assert.equal(fireCount, 3);

  // Stack 2/3 phase via real mergeSlimes
  const stackedState = advancePromoDirectorTo(7.4);
  const stackedEmber = stackedState.battle.gridSlimes.find(
    (g) => g.slimeId === 'ember_pup' && g.row === 2 && g.col === 3,
  );
  assert.ok(stackedEmber);
  assert.equal(stackedEmber.starLevel, 1);
  assert.equal(stackedEmber.stackCount, 2);

  // Evolved 2-star phase via real mergeSlimes
  const evolved2 = advancePromoDirectorTo(8.5);
  const ember2 = evolved2.battle.gridSlimes.find(
    (g) => g.slimeId === 'ember_pup' && g.row === 2 && g.col === 3,
  );
  assert.ok(ember2);
  assert.equal(ember2.starLevel, 2);
  assert.equal(ember2.stackCount, 1);

  // Forge + Mine phase
  const forgeDone = advancePromoDirectorTo(9.45);
  assert.equal(forgeDone.mobileTab, 'forge');
  assert.ok(forgeDone.battle.upgrades.atkLevel >= 2);
  assert.ok(forgeDone.battle.upgrades.goldLevel >= 2);

  const mineDone = advancePromoDirectorTo(10.4);
  assert.equal(mineDone.mobileTab, 'mine');
  assert.equal(mineDone.battle.mineSlots[1].unlocked, true);
  assert.ok(mineDone.battle.mineSlots[0].assignedSlimeId);

  // Boss wave Round 30 active combat with 5-star slimes
  const bossCombat = advancePromoDirectorTo(13.5);
  assert.equal(bossCombat.battle.round, 30);
  assert.equal(bossCombat.battle.speedMultiplier, 2);
  assert.ok(bossCombat.battle.gridSlimes.some((g) => g.starLevel === 5));
  const activeBoss = bossCombat.battle.enemies.find((e) => isBossEnemyVariant(e.variant));
  assert.ok(activeBoss, 'Expected real Round 30 Boss spawned via stepBattleSimulation');

  // Boss defeated cleanly before Act 3
  const afterBoss = advancePromoDirectorTo(19.5);
  assert.ok(afterBoss.battle.bossesDefeated >= 1);
  assert.ok(afterBoss.battle.orichalcumEarned > start.battle.orichalcumEarned);

  // Exchange phase: Vault credited, vesting unlocks to 50,000 Ready, Pass unlocked, USD cashed out
  const exchangeMid = advancePromoDirectorTo(23.2);
  assert.equal(exchangeMid.act, 'exchange');
  assert.ok(getTotalVaultOrichalcum(exchangeMid.profile) > 0);
  assert.ok(exchangeMid.profile.orichalcumReady >= 50000);

  const cashedOut = advancePromoDirectorTo(27.5);
  assert.equal(cashedOut.profile.hasEarnerPass, true);
  assert.equal(cashedOut.profile.usdBalance, 50);

  const end = advancePromoDirectorTo(PROMO_TOTAL_DURATION_SEC);
  assert.equal(end.act, 'endcard');
});
