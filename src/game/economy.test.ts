import test from 'node:test';
import assert from 'node:assert/strict';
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
  buyEarnerPass,
  buyOperatorAtkBuff,
  buyOperatorGoldBuff,
  buyOperatorTicket,
  buySlimeFromShop,
  createDefaultQuests,
  creditOrichalcumToVault,
  exchangeOrichalcumToUsd,
  generateArenaOpponents,
  getAccountAgeDays,
  getDailyUnlockCap,
  getPlayerSquadPower,
  getSlimeGemPrice,
  getTotalVaultOrichalcum,
  processVaultVesting,
  regenerateTickets,
  requestUsdWithdrawal,
  resolveArenaMatch,
  syncReadyOrichalcum,
} from './economy';
import { applyDailyResetIfNeeded, createInitialProfile, migrateSavedProfile } from './storage';
import {
  ELEMENT_META,
  SLIME_CATALOG,
  SLIME_MAP,
  getSlimeGlowProfile,
  getSlimeSpriteSheetUrl,
} from './slimeCatalog';

const DAY_MS = 86_400_000;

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

test('catalog has >=12 slimes across 4 elements and rarities, and players start with 3 Common slimes', () => {
  assert.ok(SLIME_CATALOG.length >= 12);
  const byRarity = {
    Common: SLIME_CATALOG.filter((s) => s.rarity === 'Common'),
    Rare: SLIME_CATALOG.filter((s) => s.rarity === 'Rare'),
    Epic: SLIME_CATALOG.filter((s) => s.rarity === 'Epic'),
    Legendary: SLIME_CATALOG.filter((s) => s.rarity === 'Legendary'),
  };
  assert.ok(byRarity.Common.length >= 3);
  assert.ok(byRarity.Rare.length >= 4);
  assert.ok(byRarity.Epic.length >= 3);
  assert.ok(byRarity.Legendary.length >= 2);

  for (const elem of ['Fire', 'Ice', 'Lightning', 'Nature'] as const) {
    assert.ok(SLIME_CATALOG.some((s) => s.element === elem), `Missing element ${elem}`);
  }

  for (const s of SLIME_CATALOG) {
    assert.ok(s.critChance > 0 && s.critDamage >= 150);
  }

  const profile = createInitialProfile(1_000_000);
  const ownedIds = Object.keys(profile.ownedSlimes);
  assert.equal(ownedIds.length, 3);
  for (const id of STARTER_SLIME_IDS) {
    assert.ok(profile.ownedSlimes[id]);
    assert.equal(SLIME_MAP[id].rarity, 'Common');
  }
  assert.equal('coins' in (profile as unknown as Record<string, unknown>), false);
});

test('direct slime shop uses rarity Gem prices (50/120/300/800) and blocks duplicates', () => {
  assert.equal(getSlimeGemPrice('Common'), 50);
  assert.equal(getSlimeGemPrice('Rare'), 120);
  assert.equal(getSlimeGemPrice('Epic'), 300);
  assert.equal(getSlimeGemPrice('Legendary'), 800);

  const profile = {
    ...createInitialProfile(),
    gems: 400,
  };

  const rarePurchase = buySlimeFromShop(profile, 'frost_blossom');
  assert.equal(rarePurchase.purchased, true);
  assert.equal(rarePurchase.price, 120);
  assert.equal(rarePurchase.profile.gems, 280);
  assert.ok(rarePurchase.profile.ownedSlimes.frost_blossom);

  const duplicate = buySlimeFromShop(rarePurchase.profile, 'frost_blossom');
  assert.equal(duplicate.purchased, false);
  assert.ok(duplicate.error?.includes('Already owned'));

  const tooExpensive = buySlimeFromShop(rarePurchase.profile, 'crimson_king');
  assert.equal(tooExpensive.purchased, false);
  assert.ok(tooExpensive.error?.includes('Not enough Gems'));
});

test('ORI_PER_USD constant, 1/14 vault vesting math, and daily unlock cap by account age', () => {
  assert.equal(ORI_PER_USD, 10000);

  // Account age caps: days 1-7 -> 150, 8-30 -> 300, 31-60 -> 500, 61+ -> 800
  assert.equal(getDailyUnlockCap(1), 150);
  assert.equal(getDailyUnlockCap(7), 150);
  assert.equal(getDailyUnlockCap(8), 300);
  assert.equal(getDailyUnlockCap(30), 300);
  assert.equal(getDailyUnlockCap(31), 500);
  assert.equal(getDailyUnlockCap(60), 500);
  assert.equal(getDailyUnlockCap(61), 800);

  const day1 = Date.UTC(2026, 0, 1, 12, 0, 0);
  assert.equal(getAccountAgeDays(day1, day1), 1);
  assert.equal(getAccountAgeDays(day1, day1 + 7 * DAY_MS), 8);

  // 1,400 Ori batched on Day 1 => 1/14 = 100/day, under Day 2's 150 cap
  let p = syncReadyOrichalcum(createInitialProfile(day1), 0);
  p = creditOrichalcumToVault(p, 1400, day1);
  assert.equal(getTotalVaultOrichalcum(p), 1400);
  assert.equal(p.orichalcumReady, 0);

  // Advance 1 day -> unlocks floor(1400 / 14) = 100 Ready
  const stepDay2 = processVaultVesting(p, day1 + DAY_MS);
  assert.equal(stepDay2.unlockedAmount, 100);
  assert.equal(stepDay2.dailyCap, 150);
  assert.equal(stepDay2.profile.orichalcumReady, 100);
  assert.equal(getTotalVaultOrichalcum(stepDay2.profile), 1300);

  // Re-running on same day does not double unlock
  const sameDay = processVaultVesting(stepDay2.profile, day1 + DAY_MS + 3600_000);
  assert.equal(sameDay.unlockedAmount, 0);

  // Huge batch (14,000 Ori -> 1,000/day due) is capped at 150/day on account day 2
  const bigAccountDay1 = Date.UTC(2026, 1, 1, 12, 0, 0);
  let pCap = syncReadyOrichalcum(createInitialProfile(bigAccountDay1), 0);
  pCap = creditOrichalcumToVault(pCap, 14000, bigAccountDay1);
  const cappedUnlock = processVaultVesting(pCap, bigAccountDay1 + DAY_MS);
  assert.equal(cappedUnlock.dailyCap, 150);
  assert.equal(cappedUnlock.unlockedAmount, 150);
  assert.equal(cappedUnlock.profile.orichalcumReady, 150);
});

test('exchange minimum ($5 = 50,000 Ori), Earner Pass gate, and 5% fee Friday withdrawal queue', () => {
  const now = Date.UTC(2026, 3, 1, 12, 0, 0);
  let profile = syncReadyOrichalcum(createInitialProfile(now), 60_000);

  // Gate: cannot exchange without Earner Pass
  const noPass = exchangeOrichalcumToUsd(profile, MIN_EXCHANGE_ORI);
  assert.equal(noPass.exchanged, false);
  assert.ok(noPass.error?.includes('Earner Pass'));

  // Buy Earner Pass ($1 simulation)
  const passRes = buyEarnerPass(profile);
  assert.equal(passRes.purchased, true);
  assert.equal(passRes.profile.hasEarnerPass, true);
  profile = passRes.profile;

  // Below minimum 50,000 Ori is rejected
  const belowMin = exchangeOrichalcumToUsd(profile, 40_000);
  assert.equal(belowMin.exchanged, false);
  assert.ok(belowMin.error?.includes('Minimum exchange'));

  // Valid exchange of 50,000 Ori -> $5.00 USD
  const okEx = exchangeOrichalcumToUsd(profile, MIN_EXCHANGE_ORI);
  assert.equal(okEx.exchanged, true);
  assert.equal(okEx.usdGained, 5);
  assert.equal(okEx.profile.orichalcumReady, 10_000);
  assert.equal(okEx.profile.usdBalance, 5);

  // Withdrawal below $5 rejected, $5 succeeds with 5% fee & Friday batch status
  const lowWd = requestUsdWithdrawal(okEx.profile, MIN_WITHDRAW_USD - 1, now);
  assert.equal(lowWd.requested, false);

  const okWd = requestUsdWithdrawal(okEx.profile, 5, now);
  assert.equal(okWd.requested, true);
  assert.equal(okWd.profile.usdBalance, 0);
  assert.equal(okWd.request?.grossUsd, 5);
  assert.equal(okWd.request?.feeUsd, 0.25);
  assert.equal(okWd.request?.netUsd, 4.75);
  assert.equal(okWd.request?.status, 'Queued — Friday batch');
  assert.equal(okWd.profile.withdrawalRequests.length, 1);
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

  // Adding operator ATK buff or upgrading squad increases calculated squad power
  const strongerProfile = {
    ...baseProfile,
    ownedSlimes: { ...baseProfile.ownedSlimes, crimson_king: { slimeId: 'crimson_king' } },
    equippedDeckIds: ['crimson_king', 'aqua_shell', 'sprout_hop'],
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

  // Tier rewards go to Harvest Vault on win (+35 LP), loss = -15 LP & 0 Ori
  const goldProfile = { ...baseProfile, leaguePoints: 1550 }; // Gold tier = 35 Ori
  const weakOpp = { ...opps[0], powerScore: 100 };
  const winRes = resolveArenaMatch(goldProfile, weakOpp, () => 0.5, 1_000_000);
  assert.equal(winRes.won, true);
  assert.equal(winRes.pointsDelta, 35);
  assert.equal(winRes.orichalcumReward, ARENA_ORICHALCUM_BY_TIER.Gold);
  assert.equal(getTotalVaultOrichalcum(winRes.profile), ARENA_ORICHALCUM_BY_TIER.Gold);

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

test('roulette and quest Orichalcum rewards enter Harvest Vault and never use Coins', () => {
  for (const slice of ROULETTE_SLICES) {
    assert.notEqual(slice.rewardType as string, 'coins');
  }
  const quests = createDefaultQuests();
  const mergeQuest = quests.find((q) => q.id === 'q_merges');
  assert.equal(mergeQuest?.rewardType, 'orichalcum');

  const profile = createInitialProfile();
  const rewarded = applyRewardToProfile(profile, 'orichalcum', 30);
  assert.equal(getTotalVaultOrichalcum(rewarded), 30);
});

test('save migration preserves operator fields (vault, pass, usdBalance, withdrawals) and migrates legacy orichalcum to Ready', () => {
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

  // Legacy plain orichalcum migrates into orichalcumReady
  assert.equal(profile.orichalcumReady, 750);
  assert.equal(profile.orichalcum, 750);

  // Operator fields are PRESERVED, never deleted
  assert.equal(getTotalVaultOrichalcum(profile), 420);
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
