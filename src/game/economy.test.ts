import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ARENA_DAILY_LIMIT,
  ARENA_ORICHALCUM_BY_TIER,
  MIN_EXCHANGE_ORI,
  MIN_WITHDRAW_USD,
  OPERATOR_BUFF_COST_ORI,
  OPERATOR_BUFF_MAX_LEVEL,
  OPERATOR_TICKET_COST_ORI,
  ORI_PER_USD,
  ROULETTE_SLICES,
  STARTER_SLIME_IDS,
  TICKET_MAX,
  TICKET_REGEN_MS,
  applyRewardToProfile,
  applySlimeGachaSpin,
  buyEarnerPass,
  buyOperatorAtkBuff,
  buyOperatorGoldBuff,
  buyOperatorTicket,
  createDefaultQuests,
  creditOrichalcum,
  generateArenaOpponents,
  getEffectiveBattleSpeed,
  getGachaPoolForTier,
  getPlayerSquadPower,
  isStarterSlime,
  regenerateTickets,
  resolveArenaMatch,
  rollSlimeGacha,
  syncReadyOrichalcum,
  upgradeSlimeForArena,
  withdrawOrichalcumAsUsd,
} from './economy';
import { applyDailyResetIfNeeded, createInitialProfile, migrateSavedProfile } from './storage';
import {
  ELEMENT_META,
  SLIME_CATALOG,
  SLIME_MAP,
  getSlimeGlowProfile,
  getSlimeSpriteSheetUrl,
} from './slimeCatalog';

test('regenerateTickets refills up to maxTickets based on elapsed time', () => {
  const now = 1_000_000;
  const profile = {
    ...createInitialProfile(now),
    tickets: 1,
    lastTicketUpdateMs: now,
  };

  const afterTwoIntervals = regenerateTickets(profile, now + TICKET_REGEN_MS * 2 + 5000);
  assert.equal(afterTwoIntervals.tickets, 3);

  const afterLongTime = regenerateTickets(profile, now + TICKET_REGEN_MS * 20);
  assert.equal(afterLongTime.tickets, TICKET_MAX);
});

test('catalog contains only asset-backed slimes across all 5 star tiers and players start with them', () => {
  assert.equal(SLIME_CATALOG.length, 20);
  for (const elem of ['Fire', 'Ice', 'Lightning', 'Nature', 'Earth', 'Arcane'] as const) {
    assert.ok(SLIME_CATALOG.some((s) => s.element === elem), `Missing element ${elem}`);
  }

  for (const s of SLIME_CATALOG) {
    assert.ok(s.critChance > 0 && s.critDamage >= 150);
    assert.ok(s.spriteFolder, `Missing spriteFolder for ${s.id}`);
    for (const star of [1, 2, 3, 4, 5] as const) {
      const url = getSlimeSpriteSheetUrl(s, star);
      assert.ok(url, `Missing spritesheet URL for ${s.id} ${star}★`);
      const diskPath = path.join(process.cwd(), 'public', url.replace(/^\//, ''));
      assert.equal(fs.existsSync(diskPath), true, `Missing spritesheet on disk: ${diskPath}`);
    }
  }

  const profile = createInitialProfile(1_000_000);
  const ownedIds = Object.keys(profile.ownedSlimes);
  assert.equal(ownedIds.length, 3);
  for (const id of STARTER_SLIME_IDS) {
    assert.ok(profile.ownedSlimes[id]);
  }
  assert.equal('coins' in (profile as unknown as Record<string, unknown>), false);
});

test('Lucky Slime Gacha excludes starters, grants duplicates, and upgrades non-starters for Arena', () => {
  for (const tier of ['standard', 'elite', 'mythic'] as const) {
    const pool = getGachaPoolForTier(tier);
    assert.ok(pool.length > 0);
    for (const s of pool) {
      assert.equal(isStarterSlime(s.id), false, `Starter ${s.id} should not appear in ${tier} gacha`);
    }
    const rolled = rollSlimeGacha(tier, () => 0.42);
    assert.equal(isStarterSlime(rolled.id), false);
  }

  const baseProfile = {
    ...createInitialProfile(),
    gems: 400,
    freeRouletteAvailable: true,
    equippedDeckIds: ['ember_pup'],
  };
  const cinder = SLIME_MAP.cinder_pop;

  // 1. Free daily spin unlocks cinder_pop
  const firstSpin = applySlimeGachaSpin(baseProfile, 'standard', true, cinder);
  assert.equal(firstSpin.ok, true);
  assert.equal(firstSpin.isDuplicate, false);
  assert.ok(firstSpin.profile.ownedSlimes.cinder_pop);
  assert.equal(firstSpin.profile.freeRouletteAvailable, false);

  // 2. Second spin landing on cinder_pop grants +1 duplicate shard
  const dupSpin = applySlimeGachaSpin(firstSpin.profile, 'standard', false, cinder);
  assert.equal(dupSpin.ok, true);
  assert.equal(dupSpin.isDuplicate, true);
  assert.equal(dupSpin.newDuplicateCount, 1);
  assert.equal(dupSpin.profile.ownedSlimes.cinder_pop.duplicates, 1);

  // 3. Starters cannot be upgraded
  const starterFail = upgradeSlimeForArena(dupSpin.profile, 'ember_pup');
  assert.equal(starterFail.ok, false);

  // 4. Non-starter slime upgrades with 1 duplicate + 25 Gems and boosts Arena Squad Power
  const beforePower = getPlayerSquadPower(dupSpin.profile);
  const upg = upgradeSlimeForArena(dupSpin.profile, 'cinder_pop');
  assert.equal(upg.ok, true);
  assert.equal(upg.newLevel, 2);
  assert.equal(upg.profile.ownedSlimes.cinder_pop.duplicates, 0);
  assert.ok(getPlayerSquadPower(upg.profile) > beforePower);
});

test('ORI_PER_USD constant and direct Orichalcum crediting into Ready balance', () => {
  assert.equal(ORI_PER_USD, 5000);

  const day1 = Date.UTC(2026, 0, 1, 12, 0, 0);
  let p = syncReadyOrichalcum(createInitialProfile(day1), 0);
  p = creditOrichalcum(p, 1400);
  assert.equal(p.orichalcumReady, 1400);
  assert.equal(p.orichalcum, 1400);

  p = creditOrichalcum(p, 600);
  assert.equal(p.orichalcumReady, 2000);
  assert.equal(p.orichalcum, 2000);
});

test('direct ORI->USD withdrawal minimum ($1 = 5,000 Ori), Earner Pass gate, and 5% fee Friday batch', () => {
  const now = Date.UTC(2026, 3, 1, 12, 0, 0);
  let profile = syncReadyOrichalcum(createInitialProfile(now), 10_000);

  // Gate: cannot withdraw without SlimePass
  const noPass = withdrawOrichalcumAsUsd(profile, MIN_EXCHANGE_ORI, now);
  assert.equal(noPass.requested, false);
  assert.ok(noPass.error?.includes('SlimePass'));

  // Buy SlimePass ($0.30 simulation)
  const passRes = buyEarnerPass(profile);
  assert.equal(passRes.purchased, true);
  assert.equal(passRes.profile.hasEarnerPass, true);
  profile = passRes.profile;

  // Below minimum 5,000 Ori is rejected
  const belowMin = withdrawOrichalcumAsUsd(profile, 3_000, now);
  assert.equal(belowMin.requested, false);
  assert.ok(belowMin.error?.includes('Minimum withdrawal'));

  // Valid direct WD of 5,000 Ori -> $1.00 gross, $0.05 fee, $0.95 net queued for Friday
  const okWd = withdrawOrichalcumAsUsd(profile, MIN_EXCHANGE_ORI, now);
  assert.equal(okWd.requested, true);
  assert.equal(okWd.grossUsd, 1);
  assert.equal(okWd.feeUsd, 0.05);
  assert.equal(okWd.netUsd, 0.95);
  assert.equal(okWd.profile.orichalcumReady, 5_100);
  assert.equal(okWd.profile.usdBalance, 0.95);
  assert.equal(okWd.request?.grossUsd, 1);
  assert.equal(okWd.request?.feeUsd, 0.05);
  assert.equal(okWd.request?.netUsd, 0.95);
  assert.equal(okWd.request?.status, 'Queued — Friday batch');
  assert.equal(okWd.profile.withdrawalRequests.length, 1);
  assert.equal(MIN_WITHDRAW_USD, 1);
});

test('Operator Shop sells +5% ATK (max 5), +5% Gold (max 5), and Infinity Tickets for Ready Ori', () => {
  let profile = syncReadyOrichalcum(createInitialProfile(), 25_000);
  profile = { ...profile, tickets: 2 };

  for (let i = 0; i < OPERATOR_BUFF_MAX_LEVEL; i++) {
    const res = buyOperatorAtkBuff(profile);
    assert.equal(res.purchased, true);
    profile = res.profile;
  }
  assert.equal(profile.operatorAtkLevel, 5);
  assert.equal(profile.orichalcumReady, 25_000 - 5 * OPERATOR_BUFF_COST_ORI);

  const atkMaxed = buyOperatorAtkBuff(profile);
  assert.equal(atkMaxed.purchased, false);

  const goldRes = buyOperatorGoldBuff(profile);
  assert.equal(goldRes.purchased, true);
  profile = goldRes.profile;
  assert.equal(profile.operatorGoldLevel, 1);

  const oriBeforeTicket = profile.orichalcumReady;
  const tktRes = buyOperatorTicket(profile);
  assert.equal(tktRes.purchased, true);
  assert.equal(tktRes.profile.tickets, 3);
  assert.equal(tktRes.profile.orichalcumReady, oriBeforeTicket - OPERATOR_TICKET_COST_ORI);
});

test('arena squad power, +-20% dynamic bot opponents, 10/day limit, and tier rewards', () => {
  const baseProfile = createInitialProfile();
  const basePower = getPlayerSquadPower(baseProfile);
  assert.ok(basePower > 0);

  // Adding operator ATK buff increases calculated squad power
  const strongerProfile = {
    ...baseProfile,
    operatorAtkLevel: 2,
  };
  assert.ok(getPlayerSquadPower(strongerProfile) > basePower);

  // All 4 generated opponents stay within +-20% of player's power
  const opps = generateArenaOpponents(basePower, baseProfile.leaguePoints, () => 0.5);
  assert.equal(opps.length, 4);
  for (const opp of opps) {
    assert.ok(
      opp.powerScore >= Math.floor(basePower * 0.8) &&
        opp.powerScore <= Math.ceil(basePower * 1.2),
      `Opponent power ${opp.powerScore} outside +-20% of ${basePower}`,
    );
  }

  // Tier rewards go directly to Ready Orichalcum on win (+35 LP), loss = -15 LP & 0 Ori
  const goldProfile = { ...baseProfile, leaguePoints: 1550 }; // Gold tier = 35 Ori
  const weakOpp = { ...opps[0], powerScore: 100 };
  const winRes = resolveArenaMatch(goldProfile, weakOpp, () => 0.5, 1_000_000);
  assert.equal(winRes.won, true);
  assert.equal(winRes.pointsDelta, 35);
  assert.equal(winRes.orichalcumReward, ARENA_ORICHALCUM_BY_TIER.Gold);
  assert.equal(
    winRes.profile.orichalcumReady,
    goldProfile.orichalcumReady + ARENA_ORICHALCUM_BY_TIER.Gold,
  );

  const bossOpp = { ...opps[3], powerScore: 999_999 };
  const lossRes = resolveArenaMatch(goldProfile, bossOpp, () => 0.5, 1_000_000);
  assert.equal(lossRes.won, false);
  assert.equal(lossRes.pointsDelta, -15);
  assert.equal(lossRes.orichalcumReward, 0);

  // 10/day daily limit blocks 11th battle and resets next day
  const maxedArena = { ...baseProfile, arenaBattlesToday: ARENA_DAILY_LIMIT };
  const blocked = resolveArenaMatch(maxedArena, opps[0], () => 0.5, 1_000_000);
  assert.equal(blocked.limitReached, true);

  const nextDayReset = applyDailyResetIfNeeded(
    { ...maxedArena, lastDailyResetDate: '2026-01-01' },
    Date.UTC(2026, 0, 2, 12, 0, 0),
  );
  assert.equal(nextDayReset.arenaBattlesToday, 0);
});

test('roulette and quest Orichalcum rewards go directly to Ready Orichalcum and never use Coins', () => {
  for (const slice of ROULETTE_SLICES) {
    assert.notEqual(slice.rewardType as string, 'coins');
  }
  const quests = createDefaultQuests();
  const mergeQuest = quests.find((q) => q.id === 'q_merges');
  assert.equal(mergeQuest?.rewardType, 'orichalcum');

  const profile = createInitialProfile();
  const rewarded = applyRewardToProfile(profile, 'orichalcum', 30);
  assert.equal(rewarded.orichalcumReady, profile.orichalcumReady + 30);
});

test('save migration folds legacy vault into Ready Orichalcum and preserves operator fields', () => {
  const legacySave = {
    nickname: 'OperatorVeteran',
    avatarSlimeId: 'sunny_hero',
    accountCreatedAtMs: 500_000,
    tickets: 4,
    maxTickets: 5,
    lastTicketUpdateMs: 900_000,
    orichalcum: 750,
    orichalcumVault: 420,
    hasEarnerPass: true,
    usdBalance: 12.5,
    withdrawalRequests: [
      {
        id: 'wd_old_1',
        createdAtDate: '2026-10-01',
        grossUsd: 10,
        feeUsd: 0.5,
        netUsd: 9.5,
        status: 'Queued — Friday batch',
      },
    ],
    operatorAtkLevel: 2,
    operatorGoldLevel: 3,
    arenaBattlesToday: 4,
    gems: 200,
    coins: 2450,
    eggs: 2,
    unhatchedEggs: ['royal_egg'],
    bestRound: 18,
    totalKills: 420,
    totalBattles: 12,
    totalMerges: 55,
    leaguePoints: 1380,
    ownedSlimes: {
      ember_pup: { slimeId: 'ember_pup', level: 4, cards: 6 },
      sunny_hero: { slimeId: 'sunny_hero', level: 2, cards: 3 },
    },
    equippedDeckIds: ['ember_pup', 'sunny_hero'],
    quests: [
      {
        id: 'q_merges',
        title: 'Star Evolution',
        description: 'Merge slimes 4 times',
        type: 'merges',
        target: 4,
        progress: 2,
        rewardType: 'coins',
        rewardAmount: 400,
        claimed: false,
      },
    ],
  };

  const { profile, didMigrate } = migrateSavedProfile(legacySave, 1_000_000);
  assert.equal(didMigrate, true);

  // Legacy Coins/Eggs still convert to Gems cleanly
  assert.equal(profile.gems, 524);

  // Legacy plain orichalcum + legacy orichalcumVault fold directly into orichalcumReady
  assert.equal(profile.orichalcumReady, 750 + 420);
  assert.equal(profile.orichalcum, 750 + 420);

  // Operator fields are PRESERVED, never deleted
  assert.equal(profile.hasEarnerPass, true);
  assert.equal(profile.usdBalance, 12.5);
  assert.equal(profile.withdrawalRequests.length, 1);
  assert.equal(profile.withdrawalRequests[0].status, 'Queued — Friday batch');
  assert.equal(profile.accountCreatedAtMs, 500_000);
  assert.equal(profile.operatorAtkLevel, 2);
  assert.equal(profile.operatorGoldLevel, 3);
  assert.equal(profile.arenaBattlesToday, 4);

  // Strip only non-operator legacy fields
  const rawMigrated = profile as unknown as Record<string, unknown>;
  assert.equal('coins' in rawMigrated, false);
  assert.equal('eggs' in rawMigrated, false);
  assert.equal('unhatchedEggs' in rawMigrated, false);
  assert.equal('eggInventory' in rawMigrated, false);
});

test('getSlimeGlowProfile intensifies glow and all 5 star sprite sheet URLs resolve per element', () => {
  const rareFire = SLIME_MAP.ember_pup;
  const epicVolt = SLIME_MAP.sunny_hero;

  assert.equal(getSlimeSpriteSheetUrl(rareFire, 1), '/assets/slimes/fire/bintang_1/spritesheet.png');
  assert.equal(getSlimeSpriteSheetUrl(SLIME_MAP.frost_blossom, 2), '/assets/slimes/ice/bintang_2/spritesheet.png');
  assert.equal(getSlimeSpriteSheetUrl(epicVolt, 3), '/assets/slimes/lightning/bintang_3/spritesheet.png');
  assert.equal(getSlimeSpriteSheetUrl(rareFire, 4), '/assets/slimes/fire/bintang_4/spritesheet.png');
  assert.equal(getSlimeSpriteSheetUrl(epicVolt, 5), '/assets/slimes/lightning/bintang_5/spritesheet.png');

  const lowGlow = getSlimeGlowProfile(rareFire, { starLevel: 1 });
  const fourStar = getSlimeGlowProfile(rareFire, { starLevel: 4 });
  const fiveStar = getSlimeGlowProfile(epicVolt, { starLevel: 5 });

  assert.equal(lowGlow.color, ELEMENT_META[rareFire.element].color);
  assert.ok(fourStar.blurMaxPx > lowGlow.blurMaxPx);
  assert.ok(fiveStar.blurMaxPx >= fourStar.blurMaxPx);
});

test('SlimePass gates x2 battle speed while Slime Range Ring remains free', () => {
  const base = createInitialProfile(1_000_000);
  assert.equal(base.hasEarnerPass, false);
  assert.equal(base.settings.showRangeRing, true);
  assert.equal(getEffectiveBattleSpeed(base, 2), 1);

  // Legacy save with defaultBattleSpeed=2 without SlimePass resets to 1, while showRangeRing stays free
  const legacyNoPass = migrateSavedProfile(
    {
      ...base,
      hasEarnerPass: false,
      settings: { ...base.settings, defaultBattleSpeed: 2, showRangeRing: false },
    },
    1_000_000,
  ).profile;
  assert.equal(legacyNoPass.settings.defaultBattleSpeed, 1);
  assert.equal(legacyNoPass.settings.showRangeRing, false);
  assert.equal(getEffectiveBattleSpeed(legacyNoPass, 2), 1);

  // Unlocking SlimePass enables x2 battle speed and grants +100 Crystal & +100 Gems
  const withSlimePass = buyEarnerPass(base).profile;
  assert.equal(base.orichalcumReady, 0);
  assert.equal(base.gems, 0);
  assert.equal(base.nickname, '');
  assert.equal(withSlimePass.orichalcumReady, 100);
  assert.equal(withSlimePass.gems, 100);
  const configuredWithPass = {
    ...withSlimePass,
    settings: { ...withSlimePass.settings, defaultBattleSpeed: 2 as const },
  };
  assert.equal(getEffectiveBattleSpeed(configuredWithPass), 2);
  assert.equal(getEffectiveBattleSpeed(configuredWithPass, 1), 1);
});
