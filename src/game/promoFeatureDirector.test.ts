import assert from 'node:assert/strict';
import test from 'node:test';
import { STAR_ATK_MULT } from './battleEngine';
import {
  PROMO2_TOTAL_DURATION_SEC,
  advancePromoFeatureTo,
  createPromoFeatureState,
  stepPromoFeature,
} from './promoFeatureDirector';

test('promoFeatureDirector progresses cleanly through all 8 feature chapters with real data', () => {
  const start = createPromoFeatureState();
  assert.equal(start.chapter.id, 'intro');
  assert.equal(start.profile.usdBalance, 45.25);

  const rosterState = advancePromoFeatureTo(4.6);
  assert.equal(rosterState.chapter.id, 'roster');

  const merge5 = advancePromoFeatureTo(12.6);
  assert.equal(merge5.chapter.id, 'merge');
  assert.equal(merge5.mergeShowcaseStar, 5);
  assert.equal(merge5.mergeShowcaseMult, STAR_ATK_MULT[5]);

  const battleState = advancePromoFeatureTo(16.5);
  assert.equal(battleState.chapter.id, 'battle');
  assert.ok(battleState.battle.gridSlimes.length >= 4);
  assert.ok(battleState.battle.upgrades.atkLevel >= 7);

  const mineState = advancePromoFeatureTo(21.6);
  assert.equal(mineState.chapter.id, 'mine');
  assert.equal(mineState.battle.mineSlots[1].unlocked, true);
  assert.ok(mineState.battle.mineSlots[0].assignedSlimeId !== null);

  const rouletteState = advancePromoFeatureTo(27.5);
  assert.equal(rouletteState.chapter.id, 'arena_roulette');
  assert.equal(rouletteState.rouletteWonSliceIndex, 7);
  assert.ok(rouletteState.rouletteAngleDeg > 360 * 4);

  const shopState = advancePromoFeatureTo(31.5);
  assert.equal(shopState.chapter.id, 'shop_buffs');
  assert.equal(shopState.profile.operatorAtkLevel, 3);
  assert.equal(shopState.profile.operatorGoldLevel, 3);

  const exchangeState = advancePromoFeatureTo(36.2);
  assert.equal(exchangeState.chapter.id, 'exchange');
  assert.equal(exchangeState.profile.hasEarnerPass, true);
  assert.equal(exchangeState.profile.usdBalance, 50);
  assert.equal(exchangeState.exchangeStep, 3);

  const endState = advancePromoFeatureTo(PROMO2_TOTAL_DURATION_SEC);
  assert.equal(endState.chapter.id, 'endcard');
  assert.equal(endState.t, PROMO2_TOTAL_DURATION_SEC);

  // Verify live SFX & burst queues fire during playback stepping
  let stepped = createPromoFeatureState();
  const seenSounds = new Set<string>();
  const dt = 0.25;
  while (stepped.t < PROMO2_TOTAL_DURATION_SEC) {
    stepped = stepPromoFeature(stepped, dt, { emitCues: true });
    for (const s of stepped.soundQueue) seenSounds.add(s);
  }
  assert.ok(seenSounds.has('whoosh'));
  assert.ok(seenSounds.has('title_slam'));
  assert.ok(seenSounds.has('evolve_5'));
  assert.ok(seenSounds.has('roulette_tick'));
  assert.ok(seenSounds.has('cash_out'));
  assert.ok(seenSounds.has('end_fanfare'));
});
