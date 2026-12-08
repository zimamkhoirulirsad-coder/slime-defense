import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Check, Dices, Lock, Shield, Sparkles, Swords, Trophy } from 'lucide-react';
import arenaColosseumBgUrl from '../assets/images/arena_colosseum_bg_1795263335438.jpg';
import { apiArenaFight, apiSpinSlimeGacha } from '../game/apiClient';
import {
  ARENA_DAILY_LIMIT,
  ARENA_ORICHALCUM_BY_TIER,
  GACHA_WHEEL_TIERS,
  applySlimeGachaSpin,
  generateArenaOpponents,
  getArenaOrichalcumReward,
  getGachaPoolForTier,
  getLeagueTier,
  getPlayerSquadPower,
  incrementQuestProgress,
  resolveArenaMatch,
  rollSlimeGacha,
  type GachaWheelTierId,
} from '../game/economy';
import { ELEMENT_META, RARITY_META, SLIME_CATALOG, SLIME_MAP } from '../game/slimeCatalog';
import { soundFx } from '../game/sound';
import type { ArenaOpponent, GameScreen, PlayerProfile, RarityTier, SlimeDefinition } from '../game/types';
import { GemIcon, OrichalcumIcon, SlimeSprite } from './SlimeSprite';
import { SubScreenHeader } from './ShopExchangeMarket';

export const ArenaScreen: React.FC<{
  profile: PlayerProfile;
  authToken?: string | null;
  onUpdateProfile: (next: PlayerProfile) => void;
  onBack: () => void;
  onNavigate?: (screen: GameScreen) => void;
}> = ({ profile, authToken, onUpdateProfile, onBack, onNavigate }) => {
  const playerPower = useMemo(() => getPlayerSquadPower(profile), [profile]);
  const [refreshSeed, setRefreshSeed] = useState(0);
  const [lastResult, setLastResult] = useState<{
    opponentName: string;
    won: boolean;
    pointsDelta: number;
    orichalcumReward: number;
    limitReached?: boolean;
  } | null>(null);

  const opponents = useMemo(
    () => generateArenaOpponents(playerPower, profile.leaguePoints),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [playerPower, profile.leaguePoints, refreshSeed],
  );

  const battlesUsed = profile.arenaBattlesToday ?? 0;
  const battlesRemaining = Math.max(0, ARENA_DAILY_LIMIT - battlesUsed);
  const currentTier = getLeagueTier(profile.leaguePoints);
  const winTierReward = getArenaOrichalcumReward(profile.leaguePoints);

  const handleFight = async (opp: ArenaOpponent) => {
    if (authToken) {
      try {
        const res = await apiArenaFight(authToken, opp);
        if (res.won) soundFx.playWin();
        else soundFx.playHit();
        onUpdateProfile(res.profile);
        setLastResult({
          opponentName: opp.name,
          won: res.won,
          pointsDelta: res.pointsDelta,
          orichalcumReward: res.orichalcumReward,
        });
        setRefreshSeed((s) => s + 1);
      } catch (err) {
        soundFx.playError();
        const msg = err instanceof Error ? err.message : '';
        setLastResult({
          opponentName: opp.name,
          won: false,
          pointsDelta: 0,
          orichalcumReward: 0,
          limitReached: msg.toLowerCase().includes('limit'),
        });
      }
      return;
    }

    const res = resolveArenaMatch(profile, opp);
    if (res.limitReached) {
      soundFx.playError();
      setLastResult({
        opponentName: opp.name,
        won: false,
        pointsDelta: 0,
        orichalcumReward: 0,
        limitReached: true,
      });
      return;
    }

    if (res.won) {
      soundFx.playWin();
    } else {
      soundFx.playHit();
    }

    const updatedQuests = incrementQuestProgress(res.profile.quests, 'arena', 1);
    onUpdateProfile({
      ...res.profile,
      quests: updatedQuests,
    });

    setLastResult({
      opponentName: opp.name,
      won: res.won,
      pointsDelta: res.pointsDelta,
      orichalcumReward: res.orichalcumReward,
    });
    setRefreshSeed((s) => s + 1);
  };

  const leaderboardRows = [
    { name: 'Aether Sovereign', rank: 'Master', points: 2580, isPlayer: false },
    { name: 'Crystal Warden', rank: 'Diamond', points: 2210, isPlayer: false },
    { name: 'Pyro Monarch', rank: 'Platinum', points: 1860, isPlayer: false },
    ...opponents.map((o) => ({
      name: o.name,
      rank: o.rankTitle,
      points: o.leaguePoints,
      isPlayer: false,
    })),
    {
      name: profile.nickname,
      rank: currentTier,
      points: profile.leaguePoints,
      isPlayer: true,
    },
  ].sort((a, b) => b.points - a.points);

  return (
    <div className="pixel-screen-shell text-white pb-10">
      <SubScreenHeader title="Ranked Colosseum Arena" profile={profile} onBack={onBack} />

      <main className="max-w-5xl mx-auto safe-px pt-3 sm:pt-5 space-y-3.5 sm:space-y-5">
        {/* Pixel Colosseum Squad Banner */}
        <section className="pixel-panel relative overflow-hidden min-h-[116px] sm:min-h-[144px] mobile-landscape:min-h-[96px] flex items-center">
          <img
            src={arenaColosseumBgUrl}
            alt="Pixel stone colosseum arena"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-55 [image-rendering:pixelated]"
          />
          <div className="relative z-10 w-full bg-gradient-to-r from-[#090d22]/92 via-[#090d22]/72 to-[#090d22]/90 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="pixel-tag px-2 py-0.5 bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                  {currentTier} League
                </span>
                <span className="text-xs font-extrabold text-purple-200 tabular-nums">
                  Win +{winTierReward} Ready Ori
                </span>
              </div>
              <h2 className="font-display text-lg sm:text-2xl mobile-landscape:text-base font-bold text-white mt-0.5 truncate">
                {profile.nickname}’s Defense Squad
              </h2>
              <div className="flex items-center gap-1.5 mt-1">
                {(profile.equippedDeckIds ?? []).map((id) => {
                  const def = SLIME_MAP[id];
                  if (!def) return null;
                  return (
                    <div
                      key={id}
                      className={`pixel-rarity-${def.rarity} w-8 h-8 mobile-landscape:w-7 mobile-landscape:h-7 rounded flex items-center justify-center`}
                      title={def.name}
                    >
                      <SlimeSprite slime={def} size={24} staticMode />
                    </div>
                  );
                })}
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      onNavigate('profile');
                    }}
                    className="lobby-icon-tile px-2.5 h-8 mobile-landscape:h-7 rounded text-[10px] font-black text-sky-200 hover:brightness-115 cursor-pointer"
                  >
                    Edit Squad
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              <div className="pixel-inset px-2 sm:px-2.5 py-1 sm:py-1.5 text-center">
                <div className="text-[8px] sm:text-[9px] font-bold uppercase text-slate-400">Daily Fights</div>
                <div className="font-display text-xs sm:text-lg font-bold text-rose-300 tabular-nums">
                  {battlesRemaining}/{ARENA_DAILY_LIMIT}
                </div>
              </div>
              <div className="pixel-inset px-2 sm:px-2.5 py-1 sm:py-1.5 text-center">
                <div className="text-[8px] sm:text-[9px] font-bold uppercase text-slate-400">Squad Power</div>
                <div className="font-display text-xs sm:text-lg font-bold text-amber-300 tabular-nums">
                  {playerPower}
                </div>
              </div>
              <div className="pixel-inset px-2 sm:px-2.5 py-1 sm:py-1.5 text-center">
                <div className="text-[8px] sm:text-[9px] font-bold uppercase text-slate-400">League Pts</div>
                <div className="font-display text-xs sm:text-lg font-bold text-sky-300 tabular-nums">
                  {profile.leaguePoints} LP
                </div>
              </div>
            </div>
          </div>
        </section>

        {lastResult && (
          <div
            className={`pixel-panel px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 ${
              lastResult.limitReached
                ? 'border-amber-400'
                : lastResult.won
                  ? 'border-emerald-400'
                  : 'border-rose-500'
            }`}
          >
            {lastResult.limitReached ? (
              <div className="font-display text-sm font-bold text-amber-300">
                Daily Arena limit reached ({ARENA_DAILY_LIMIT}/{ARENA_DAILY_LIMIT}) — resets at 00:00!
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <span
                    className={`pixel-tag px-2 py-0.5 text-[10px] font-black ${
                      lastResult.won ? 'bg-emerald-500 text-slate-950' : 'bg-rose-600 text-white'
                    }`}
                  >
                    {lastResult.won ? 'VICTORY' : 'DEFEAT'}
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-white">
                    vs {lastResult.opponentName} ({lastResult.pointsDelta >= 0 ? '+' : ''}
                    {lastResult.pointsDelta} LP)
                  </span>
                </div>
                {lastResult.won && (
                  <div className="flex items-center gap-1.5 text-xs font-black text-purple-200 tabular-nums">
                    <OrichalcumIcon className="w-4 h-4" />
                    <span>+{lastResult.orichalcumReward} Ready Ori</span>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Responsive 2-Column Split on Desktop & Mobile Landscape */}
        <div className="grid grid-cols-1 lg:grid-cols-3 mobile-landscape:grid-cols-[1.4fr_1fr] gap-3 sm:gap-4">
          {/* Challengers List */}
          <section className="lg:col-span-2 space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <h3 className="font-display text-base sm:text-lg font-bold text-amber-300 flex items-center gap-2">
                <Swords className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400 shrink-0" />
                <span>Select Challenger</span>
              </h3>
              <span className="text-[10px] sm:text-[11px] font-bold text-slate-400">
                Matched ±20% Power
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {opponents.map((opp) => {
                const avatar = SLIME_MAP[opp.avatarSlimeId] ?? SLIME_MAP.ember_pup;
                const oppReward =
                  ARENA_ORICHALCUM_BY_TIER[opp.rankTitle as keyof typeof ARENA_ORICHALCUM_BY_TIER] ??
                  winTierReward;
                return (
                  <div
                    key={opp.id}
                    className="pixel-panel p-2.5 sm:p-3 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="pixel-inset w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center shrink-0">
                        <SlimeSprite slime={avatar} size={34} staticMode />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-display text-sm sm:text-base font-bold text-white truncate">
                            {opp.name}
                          </span>
                          <span className="pixel-tag px-1.5 py-0.5 bg-rose-600/80 text-[9px] font-black text-white shrink-0">
                            {opp.rankTitle}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-300 font-bold tabular-nums mt-0.5 whitespace-nowrap">
                          PWR <strong className="text-amber-300">{opp.powerScore}</strong> ·{' '}
                          {opp.leaguePoints} LP
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={battlesRemaining <= 0}
                      onClick={() => handleFight(opp)}
                      className="lobby-cmd-btn min-w-[78px] px-3 py-1.5 sm:px-3.5 sm:py-2 rounded bg-gradient-to-b from-rose-500 to-rose-700 hover:brightness-110 text-xs font-black text-white flex flex-col items-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                    >
                      <span className="flex items-center gap-1">
                        <Swords className="w-3.5 h-3.5" />
                        <span>FIGHT</span>
                      </span>
                      <span className="text-[9px] text-amber-200 tabular-nums">+{oppReward} Ori</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Live League Standings */}
          <aside className="pixel-panel p-3.5 flex flex-col gap-2.5 h-fit">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <h3 className="font-display text-base font-bold text-amber-200">League Standings</h3>
            </div>

            <div className="space-y-1.5 max-h-[270px] overflow-y-auto pr-0.5">
              {leaderboardRows.map((row, idx) => (
                <div
                  key={`${row.name}-${idx}`}
                  className={`px-2.5 py-1.5 rounded border-2 flex items-center justify-between text-xs ${
                    row.isPlayer
                      ? 'bg-amber-400/20 border-amber-400 font-black text-amber-200'
                      : 'bg-[#0b1026] border-[#050814] text-slate-200 font-bold'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 text-center font-black text-amber-300 tabular-nums">
                      #{idx + 1}
                    </span>
                    <span className="truncate">{row.name}</span>
                  </div>
                  <span className="tabular-nums font-black shrink-0">{row.points} LP</span>
                </div>
              ))}
            </div>

            <div className="pixel-inset p-2.5 text-[10px] text-slate-300 space-y-1">
              <div className="font-black text-purple-200 flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-purple-300" />
                <span>Win Rewards by Tier</span>
              </div>
              <div className="grid grid-cols-3 gap-1 tabular-nums text-[10px]">
                <span>Bronze +{ARENA_ORICHALCUM_BY_TIER.Bronze}</span>
                <span>Silver +{ARENA_ORICHALCUM_BY_TIER.Silver}</span>
                <span>Gold +{ARENA_ORICHALCUM_BY_TIER.Gold}</span>
                <span>Plat +{ARENA_ORICHALCUM_BY_TIER.Platinum}</span>
                <span>Dia +{ARENA_ORICHALCUM_BY_TIER.Diamond}</span>
                <span className="text-amber-300 font-black">Master +{ARENA_ORICHALCUM_BY_TIER.Master}</span>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

/* ========================================================================== */
/* STUMBLE-GUYS-STYLE SLIME GACHA SPINNER (Exclusive Slime Unlock System!)    */
/* ========================================================================== */
const REEL_CARD_WIDTH = 104;
const REEL_CARD_GAP = 8;
const REEL_PITCH = REEL_CARD_WIDTH + REEL_CARD_GAP; // 112px
const REEL_TOTAL_CARDS = 44;
const REEL_WINNER_INDEX = 35;

function buildIdleReel(tierId: GachaWheelTierId): SlimeDefinition[] {
  const pool = getGachaPoolForTier(tierId);
  return Array.from({ length: 16 }, (_, idx) => pool[idx % pool.length] ?? SLIME_CATALOG[0]);
}

export const RouletteScreen: React.FC<{
  profile: PlayerProfile;
  authToken?: string | null;
  onUpdateProfile: (next: PlayerProfile) => void;
  onBack: () => void;
}> = ({ profile, authToken, onUpdateProfile, onBack }) => {
  const [tierId, setTierId] = useState<GachaWheelTierId>('standard');
  const [spinning, setSpinning] = useState(false);
  const [reelCards, setReelCards] = useState<SlimeDefinition[]>(() => buildIdleReel('standard'));
  const [reelOffsetPx, setReelOffsetPx] = useState(0);
  const [transitionActive, setTransitionActive] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [revealResult, setRevealResult] = useState<{
    slime: SlimeDefinition;
    isDuplicate: boolean;
    newDuplicateCount: number;
  } | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const tickRafRef = useRef<number | null>(null);
  const spinTimerRef = useRef<number | null>(null);

  const activeTier = GACHA_WHEEL_TIERS[tierId];
  const tierPool = useMemo(() => getGachaPoolForTier(tierId), [tierId]);
  const ownedCount = Object.keys(profile.ownedSlimes).length;

  useEffect(() => {
    return () => {
      if (tickRafRef.current !== null) cancelAnimationFrame(tickRafRef.current);
      if (spinTimerRef.current !== null) window.clearTimeout(spinTimerRef.current);
    };
  }, []);

  const handleSelectTier = (nextTier: GachaWheelTierId) => {
    if (spinning) return;
    soundFx.playTab();
    setTierId(nextTier);
    setErrorBanner(null);
    setRevealResult(null);
    setTransitionActive(false);
    setReelOffsetPx(0);
    setReelCards(buildIdleReel(nextTier));
  };

  const triggerStumbleSpin = async (useFreeDaily: boolean) => {
    if (spinning) return;
    setErrorBanner(null);

    const isFree = useFreeDaily && activeTier.allowsFreeDaily;
    if (isFree && !profile.freeRouletteAvailable) {
      soundFx.playError();
      setErrorBanner('Free Daily Spin already claimed today — spin with Gems or return tomorrow!');
      return;
    }
    if (!isFree && profile.gems < activeTier.gemCost) {
      soundFx.playError();
      setErrorBanner(`Not enough Gems! Need ${activeTier.gemCost} Gems (you have ${profile.gems}).`);
      return;
    }

    let wonSlime: SlimeDefinition;
    let outcomeProfile: PlayerProfile;
    let isDuplicate: boolean;
    let newDuplicateCount: number;

    if (authToken) {
      try {
        const res = await apiSpinSlimeGacha(authToken, tierId, isFree);
        wonSlime = res.wonSlime;
        outcomeProfile = res.profile;
        isDuplicate = res.isDuplicate;
        newDuplicateCount = res.newDuplicateCount;
      } catch (err) {
        soundFx.playError();
        setErrorBanner(err instanceof Error ? err.message : 'Unable to spin');
        return;
      }
    } else {
      wonSlime = rollSlimeGacha(tierId);
      const outcome = applySlimeGachaSpin(profile, tierId, isFree, wonSlime);
      if (!outcome.ok) {
        soundFx.playError();
        setErrorBanner(outcome.error ?? 'Unable to spin');
        return;
      }
      outcomeProfile = outcome.profile;
      isDuplicate = outcome.isDuplicate;
      newDuplicateCount = outcome.newDuplicateCount;
    }

    // Build 44-card horizontal Stumble Guys reel with exciting rarity mix and wonSlime at index 35
    const generated: SlimeDefinition[] = [];
    for (let i = 0; i < REEL_TOTAL_CARDS; i++) {
      if (i === REEL_WINNER_INDEX) {
        generated.push(wonSlime);
      } else {
        generated.push(rollSlimeGacha(tierId));
      }
    }

    // Reset strip to start position synchronously, then kick off smooth deceleration roll
    setRevealResult(null);
    setTransitionActive(false);
    setReelCards(generated);
    setReelOffsetPx(0);
    setSpinning(true);
    soundFx.playPop();

    const viewportW = viewportRef.current?.clientWidth ?? 560;
    const winnerCenterX = REEL_WINNER_INDEX * REEL_PITCH + REEL_CARD_WIDTH * 0.5;
    // Slight natural landing offset inside the winning card (±18px) for authentic Stumble Guys feel
    const naturalJitter = Math.round((Math.random() - 0.5) * 32);
    const targetTranslate = Math.round(viewportW * 0.5 - winnerCenterX + naturalJitter);

    // Track real-time card crossings for authentic Stumble Guys tick-tick-tick sound cadence!
    let lastTickSlot = -1;
    const monitorTicks = () => {
      const el = trackRef.current;
      if (el) {
        const matrix = window.getComputedStyle(el).transform;
        if (matrix && matrix !== 'none') {
          const parts = matrix.match(/matrix.*\((.+)\)/);
          if (parts?.[1]) {
            const vals = parts[1].split(',').map((v) => Number(v.trim()));
            const curTx = vals.length === 6 ? vals[4] : vals[12];
            if (Number.isFinite(curTx)) {
              const centerOnStrip = viewportW * 0.5 - curTx;
              const slot = Math.floor(centerOnStrip / REEL_PITCH);
              if (slot !== lastTickSlot && slot >= 0) {
                lastTickSlot = slot;
                soundFx.playClick();
              }
            }
          }
        }
      }
      tickRafRef.current = requestAnimationFrame(monitorTicks);
    };

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTransitionActive(true);
        setReelOffsetPx(targetTranslate);
        tickRafRef.current = requestAnimationFrame(monitorTicks);
      });
    });

    spinTimerRef.current = window.setTimeout(() => {
      if (tickRafRef.current !== null) {
        cancelAnimationFrame(tickRafRef.current);
        tickRafRef.current = null;
      }
      if (isDuplicate) {
        soundFx.playCoin();
      } else {
        soundFx.playWin();
      }
      onUpdateProfile(outcomeProfile);
      setRevealResult({
        slime: wonSlime,
        isDuplicate,
        newDuplicateCount,
      });
      setSpinning(false);
    }, 3250);
  };

  const handleEquipRevealed = (slime: SlimeDefinition) => {
    soundFx.playSelect();
    const curDeck = profile.equippedDeckIds ?? [];
    const nextDeck = curDeck.includes(slime.id)
      ? curDeck
      : curDeck.length < 3
        ? [...curDeck, slime.id]
        : [slime.id, curDeck[0], curDeck[1]].filter(Boolean);
    onUpdateProfile({
      ...profile,
      avatarSlimeId: slime.id,
      equippedDeckIds: nextDeck,
    });
  };

  return (
    <div className="pixel-screen-shell text-white pb-8">
      <SubScreenHeader title="Slime Gacha Spin" profile={profile} onBack={onBack} />

      <main className="max-w-5xl mx-auto safe-px pt-3 sm:pt-4 space-y-3 sm:space-y-4">
        {/* Top Gacha Banner + 3 Wheel Tier Tabs */}
        <section className="pixel-panel p-3 sm:p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Dices className="w-5 h-5 text-amber-300 shrink-0" />
              <div>
                <h2 className="font-display text-base sm:text-xl font-bold text-amber-300 leading-tight">
                  Guardian Slime Wheel
                </h2>
                <p className="text-[11px] text-slate-300">
                  Exclusive Slime Gacha! All 17 non-starter Guardians unlock here (duplicates upgrade slimes for Arena).
                </p>
              </div>
            </div>
            <span className="pixel-inset px-2.5 py-1 text-xs font-black text-emerald-300 tabular-nums">
              Collection: {ownedCount}/{SLIME_CATALOG.length} Slimes
            </span>
          </div>

          {/* 3 Stumble-Style Wheel Selectors */}
          <div className="grid grid-cols-3 gap-2">
            {(['standard', 'elite', 'mythic'] as const).map((id) => {
              const cfg = GACHA_WHEEL_TIERS[id];
              const active = tierId === id;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={spinning}
                  onClick={() => handleSelectTier(id)}
                  className={`lobby-cmd-btn relative px-2.5 py-2 rounded text-left cursor-pointer transition disabled:opacity-65 ${
                    active ? 'ring-2 ring-amber-300 brightness-110' : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{
                    background:
                      id === 'mythic'
                        ? 'linear-gradient(180deg, #b45309 0%, #78350f 100%)'
                        : id === 'elite'
                          ? 'linear-gradient(180deg, #7e22ce 0%, #4c1d95 100%)'
                          : 'linear-gradient(180deg, #0284c7 0%, #0c4a6e 100%)',
                  }}
                >
                  <div className="font-display text-xs sm:text-sm font-bold text-white truncate">
                    {cfg.name}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-[10px] font-black text-amber-200 tabular-nums">
                    <GemIcon className="w-3 h-3 shrink-0" />
                    <span>{cfg.gemCost} Gems</span>
                  </div>
                  {id === 'standard' && profile.freeRouletteAvailable && (
                    <span className="pixel-tag absolute -top-2 right-1.5 px-1.5 py-0.5 bg-amber-300 text-slate-950 text-[8px] font-black leading-none">
                      1x FREE
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Rarity Drop Rates Strip */}
          <div className="pixel-inset px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-xs font-black tabular-nums">
            <span className="text-slate-400 uppercase tracking-wider">Drop Odds:</span>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {(['Common', 'Rare', 'Epic', 'Legendary'] as RarityTier[]).map((r) => {
                const pct = activeTier.rates[r];
                const tone =
                  r === 'Legendary'
                    ? 'text-amber-300'
                    : r === 'Epic'
                      ? 'text-purple-300'
                      : r === 'Rare'
                        ? 'text-sky-300'
                        : 'text-slate-300';
                return (
                  <span key={r} className={`${tone} ${pct === 0 ? 'opacity-35 line-through' : ''}`}>
                    {r} {pct}%
                  </span>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* STUMBLE-GUYS HORIZONTAL HIGH-SPEED SLIME REEL                    */}
        {/* ================================================================ */}
        <section className="pixel-panel-gold p-3 sm:p-4 space-y-3">
          <div
            ref={viewportRef}
            className="relative w-full h-[142px] sm:h-[156px] mobile-landscape:h-[126px] rounded bg-[#060918] border-2 border-[#040611] overflow-hidden flex items-center shadow-inner"
          >
            {/* Left & Right edge dark vignettes */}
            <div className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-20 bg-gradient-to-r from-[#060918] to-transparent z-20" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-20 bg-gradient-to-l from-[#060918] to-transparent z-20" />

            {/* Golden Center Selector Laser & Top/Bottom Stumble Pointers */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[110px] border-x-2 border-amber-300/85 bg-amber-300/5 z-20"
            >
              <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[14px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow" />
              <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[10px] border-r-[10px] border-b-[14px] border-l-transparent border-r-transparent border-b-amber-300 drop-shadow" />
            </div>

            {/* Scrolling Horizontal Slime Cards Strip */}
            <div
              ref={trackRef}
              className="flex items-center will-change-transform pl-3"
              style={{
                gap: `${REEL_CARD_GAP}px`,
                transform: `translate3d(${reelOffsetPx}px, 0, 0)`,
                transition: transitionActive
                  ? 'transform 3.15s cubic-bezier(0.10, 0.88, 0.16, 1)'
                  : 'none',
              }}
            >
              {reelCards.map((slime, idx) => {
                const owned = Boolean(profile.ownedSlimes[slime.id]);
                return (
                  <div
                    key={`${slime.id}-${idx}`}
                    style={{ width: `${REEL_CARD_WIDTH}px` }}
                    className={`pixel-rarity-${slime.rarity} shrink-0 h-[118px] sm:h-[130px] mobile-landscape:h-[108px] rounded p-1.5 flex flex-col items-center justify-between text-center select-none relative`}
                  >
                    <span className="w-full flex items-center justify-between text-[8px] font-black uppercase px-1">
                      <span className="truncate">{slime.rarity}</span>
                      {owned && <span className="text-emerald-300">✓</span>}
                    </span>
                    <div className="my-auto flex items-center justify-center">
                      <SlimeSprite slime={slime} size={52} glow staticMode={spinning} />
                    </div>
                    <div className="w-full bg-black/55 rounded px-1 py-0.5 text-[10px] font-black text-white truncate">
                      {slime.name}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {errorBanner && (
            <div className="pixel-inset border-rose-500/70 px-3 py-2 text-xs font-black text-rose-200 text-center">
              {errorBanner}
            </div>
          )}

          {/* Winner / Duplicate Token Reveal Banner */}
          {revealResult && (
            <div className="pixel-panel border-amber-300 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-amber-950/55 via-indigo-950/80 to-purple-950/60">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`pixel-rarity-${revealResult.slime.rarity} w-14 h-14 rounded flex items-center justify-center shrink-0`}
                >
                  <SlimeSprite slime={revealResult.slime} size={46} glow animate />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`pixel-tag px-2 py-0.5 text-[10px] font-black ${
                        revealResult.isDuplicate
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-amber-300 text-slate-950'
                      }`}
                    >
                      {revealResult.isDuplicate ? 'DUPLICATE SHARD BOUNTY' : 'NEW GUARDIAN UNLOCKED!'}
                    </span>
                    <span className={`pixel-tag px-1.5 py-0.5 text-[10px] font-black ${RARITY_META[revealResult.slime.rarity].badgeBg}`}>
                      {revealResult.slime.rarity}
                    </span>
                    <span className={`text-xs font-extrabold ${ELEMENT_META[revealResult.slime.element].textClass}`}>
                      {revealResult.slime.element}
                    </span>
                  </div>
                  <div className="font-display text-lg font-bold text-white mt-0.5 truncate">
                    {revealResult.slime.name} — {revealResult.slime.title}
                  </div>
                  {revealResult.isDuplicate ? (
                    <div className="text-xs font-black text-emerald-300 flex items-center gap-2 mt-0.5 tabular-nums">
                      <span>+1 Duplicate Shard gained! (Total: {revealResult.newDuplicateCount} — upgrade in Profile for Arena)</span>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-200 mt-0.5">
                      ATK {revealResult.slime.baseAtk} · SPD {revealResult.slime.baseSpd} · RNG{' '}
                      {revealResult.slime.rangeTiles.toFixed(1)} · CRIT {revealResult.slime.critChance}%
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleEquipRevealed(revealResult.slime)}
                className="lobby-cmd-btn px-3.5 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-black text-white flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Shield className="w-4 h-4" />
                <span>
                  {profile.avatarSlimeId === revealResult.slime.id ? 'Equipped ✓' : 'Equip & Set Avatar'}
                </span>
              </button>
            </div>
          )}

          {/* Spin Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {activeTier.allowsFreeDaily && profile.freeRouletteAvailable && (
              <button
                type="button"
                disabled={spinning}
                onClick={() => triggerStumbleSpin(true)}
                className="lobby-infinite-cta flex-1 min-w-[200px] max-w-sm h-12 mobile-landscape:h-10 px-5 rounded flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-5 h-5 text-[#3b1704]" />
                <span className="font-display text-base sm:text-lg font-black text-[#2f1503]">
                  {spinning ? 'ROLLING...' : 'FREE DAILY SPIN'}
                </span>
              </button>
            )}

            <button
              type="button"
              disabled={spinning || profile.gems < activeTier.gemCost}
              onClick={() => triggerStumbleSpin(false)}
              className="btn-gloss-blue flex-1 min-w-[200px] max-w-sm h-12 mobile-landscape:h-10 px-5 rounded border-2 border-[#060916] flex items-center justify-center gap-2 font-display text-base sm:text-lg font-bold text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Dices className="w-5 h-5 text-amber-200" />
              <span>{spinning ? 'SPINNING WHEEL...' : `SPIN · ${activeTier.gemCost}`}</span>
              <GemIcon className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Wheel Prize Pool & Duplicate Bounty Guide */}
        <section className="pixel-panel p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm sm:text-base font-bold text-amber-200">
              {activeTier.name} Prize Pool ({tierPool.length} Guardians)
            </h3>
            <span className="text-[11px] font-bold text-slate-300">
              Duplicates stack shards to upgrade non-starter Guardians for Arena!
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 mobile-landscape:grid-cols-5 gap-2">
            {tierPool.map((slime) => {
              const owned = Boolean(profile.ownedSlimes[slime.id]);
              return (
                <div
                  key={slime.id}
                  className={`pixel-rarity-${slime.rarity} rounded p-2 flex flex-col items-center text-center gap-1 relative ${
                    owned ? '' : 'opacity-85'
                  }`}
                >
                  <div className="w-full flex items-center justify-between text-[9px] font-black">
                    <span>{slime.rarity}</span>
                    {owned ? (
                      <span className="px-1 rounded bg-emerald-500 text-slate-950 flex items-center gap-0.5">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    ) : (
                      <Lock className="w-3 h-3 text-slate-200/80" />
                    )}
                  </div>
                  <SlimeSprite slime={slime} size={42} staticMode />
                  <div className="w-full text-[11px] font-black text-white truncate">
                    {slime.name}
                  </div>
                  <div className="text-[9px] font-bold text-slate-200/90 tabular-nums">
                    {slime.element} · ATK {slime.baseAtk}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
