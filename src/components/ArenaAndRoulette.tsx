import React, { useMemo, useState } from 'react';
import { Award, Swords, Trophy } from 'lucide-react';
import {
  ARENA_DAILY_LIMIT,
  ARENA_ORICHALCUM_BY_TIER,
  ROULETTE_SLICES,
  applyRewardToProfile,
  generateArenaOpponents,
  getArenaOrichalcumReward,
  getLeagueTier,
  getPlayerSquadPower,
  incrementQuestProgress,
  resolveArenaMatch,
  spinRouletteSlice,
} from '../game/economy';
import { SLIME_MAP } from '../game/slimeCatalog';
import { soundFx } from '../game/sound';
import type { ArenaOpponent, PlayerProfile } from '../game/types';
import { GemIcon, OrichalcumIcon, SlimeSprite, TicketIcon } from './SlimeSprite';
import { SubScreenHeader } from './ShopExchangeMarket';

export const ArenaScreen: React.FC<{
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  onBack: () => void;
}> = ({ profile, onUpdateProfile, onBack }) => {
  const [matchResult, setMatchResult] = useState<{
    opponentName: string;
    won: boolean;
    playerScore: number;
    opponentScore: number;
    pointsDelta: number;
    orichalcumReward: number;
  } | null>(null);

  const playerPower = getPlayerSquadPower(profile);
  const battlesToday = profile.arenaBattlesToday ?? 0;
  const limitReached = battlesToday >= ARENA_DAILY_LIMIT;
  const currentTier = getLeagueTier(profile.leaguePoints);
  const winTierReward = getArenaOrichalcumReward(profile.leaguePoints);

  const opponents = useMemo(() => {
    let seed = (playerPower * 31 + profile.leaguePoints * 17 + battlesToday * 13 + 7) % 233280;
    const seededRng = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    return generateArenaOpponents(playerPower, profile.leaguePoints, seededRng);
  }, [playerPower, profile.leaguePoints, battlesToday]);

  const handleChallenge = (opp: ArenaOpponent) => {
    if (limitReached) {
      soundFx.playError();
      return;
    }
    const res = resolveArenaMatch(profile, opp);
    if (res.limitReached) {
      soundFx.playError();
      return;
    }
    if (res.won) {
      soundFx.playWin();
    } else {
      soundFx.playHurt();
    }
    const updatedProfile: PlayerProfile = {
      ...res.profile,
      quests: incrementQuestProgress(res.profile.quests, 'arena', 1),
    };
    onUpdateProfile(updatedProfile);
    setMatchResult({
      opponentName: opp.name,
      won: res.won,
      playerScore: res.playerScore,
      opponentScore: res.opponentScore,
      pointsDelta: res.pointsDelta,
      orichalcumReward: res.orichalcumReward,
    });
  };

  const leaderboard = [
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
    <div className="min-h-screen bg-gradient-to-b from-rose-950 via-slate-900 to-slate-950 text-white pb-12">
      <SubScreenHeader title="Ranked Arena" profile={profile} onBack={onBack} />

      <main className="max-w-5xl mx-auto px-4 pt-5 space-y-6">
        {/* Colosseum Hero */}
        <div className="relative rounded-3xl overflow-hidden border-2 border-rose-400/40 shadow-xl">
          <img
            src="/src/assets/images/arena_colosseum_bg_1795263335438.jpg"
            alt="Whimsical fantasy stone colosseum arena"
            referrerPolicy="no-referrer"
            className="w-full h-44 sm:h-52 object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent p-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-black text-amber-300">
                {currentTier} League · Win +{winTierReward} Ori (Vault)
              </span>
              <h2 className="font-display text-2xl font-bold text-white">
                {profile.nickname}’s Defense Squad
              </h2>
              <div className="flex items-center gap-1.5 mt-1.5">
                {profile.equippedDeckIds.map((id) => {
                  const def = SLIME_MAP[id];
                  if (!def) return null;
                  return (
                    <div
                      key={id}
                      className="w-8 h-8 rounded-lg bg-slate-900/85 border border-white/15 flex items-center justify-center"
                      title={def.name}
                    >
                      <SlimeSprite slime={def} size={26} />
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-4 flex-wrap">
              <div className="text-right">
                <div className="text-xs text-slate-300 font-bold">Daily Limit</div>
                <div
                  className={`font-display text-xl font-bold tabular-nums ${
                    limitReached ? 'text-rose-300' : 'text-sky-300'
                  }`}
                >
                  {battlesToday}/{ARENA_DAILY_LIMIT}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-300 font-bold">League Points</div>
                <div className="font-display text-2xl font-bold text-amber-300 tabular-nums">
                  {profile.leaguePoints} LP
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-300 font-bold">Squad Power</div>
                <div className="font-display text-2xl font-bold text-emerald-300 tabular-nums">
                  {playerPower}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tier Reward Info Strip */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-700 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-300">
          <span>
            Matched within ±20% of your Squad Power · Win: +35 LP &amp; Tier Ori (Vault) · Loss: -15 LP, 0 Ori
          </span>
          <span className="text-purple-200 tabular-nums">
            Tiers: Bronze {ARENA_ORICHALCUM_BY_TIER.Bronze} · Silver {ARENA_ORICHALCUM_BY_TIER.Silver} · Gold{' '}
            {ARENA_ORICHALCUM_BY_TIER.Gold} · Plat {ARENA_ORICHALCUM_BY_TIER.Platinum} · Diamond{' '}
            {ARENA_ORICHALCUM_BY_TIER.Diamond} · Master {ARENA_ORICHALCUM_BY_TIER.Master}
          </span>
        </div>

        {/* Opponents & Leaderboard */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-5">
          <section className="space-y-3">
            <h3 className="font-display text-lg font-bold text-white">
              Challenge AI Defense Formations
            </h3>
            {opponents.map((opp) => {
              const avatar = SLIME_MAP[opp.avatarSlimeId] ?? SLIME_MAP.sunny_hero;
              return (
                <div
                  key={opp.id}
                  className="rounded-2xl bg-slate-800/85 border border-slate-700 p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-slate-950 flex items-center justify-center shrink-0">
                      <SlimeSprite slime={avatar} size={42} />
                    </div>
                    <div>
                      <div className="font-display text-base font-bold text-white">
                        {opp.name}
                      </div>
                      <div className="text-xs font-bold text-slate-300 tabular-nums">
                        {opp.rankTitle} · {opp.leaguePoints} LP · Power {opp.powerScore}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={limitReached}
                    onClick={() => handleChallenge(opp)}
                    className="btn-gloss-rose px-4 py-2 rounded-xl text-xs font-black text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Swords className="w-4 h-4" />
                    <span>{limitReached ? 'Come back tomorrow' : 'Battle'}</span>
                  </button>
                </div>
              );
            })}
          </section>

          <section className="rounded-3xl bg-slate-800/80 border border-slate-700 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Trophy className="w-5 h-5 text-amber-300" />
              <h3 className="font-display text-lg font-bold text-white">Season Leaderboard</h3>
            </div>
            <div className="space-y-2">
              {leaderboard.map((entry, idx) => (
                <div
                  key={`${entry.name}_${idx}`}
                  className={`rounded-xl px-3 py-2.5 flex items-center justify-between text-sm ${
                    entry.isPlayer
                      ? 'bg-amber-400/20 border border-amber-300/60 font-black'
                      : 'bg-slate-900/70 border border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 text-center font-black text-amber-300 tabular-nums">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="text-white">{entry.name}</div>
                      <div className="text-[11px] text-slate-400">{entry.rank}</div>
                    </div>
                  </div>
                  <span className="font-black text-amber-200 tabular-nums">
                    {entry.points} LP
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>

      {matchResult && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Arena Match Result"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border-4 border-amber-300 p-6 text-center shadow-2xl">
            <Award
              className={`w-12 h-12 mx-auto mb-2 ${
                matchResult.won ? 'text-amber-300' : 'text-rose-400'
              }`}
            />
            <h3 className="font-display text-2xl font-bold text-white">
              {matchResult.won ? 'Arena Victory!' : 'Defeated in Arena'}
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              vs {matchResult.opponentName} ({matchResult.playerScore} vs {matchResult.opponentScore})
            </p>
            <div className="grid grid-cols-2 gap-2.5 my-4">
              <div className="rounded-xl bg-slate-800 p-2.5">
                <div className="text-[11px] text-slate-400 font-bold">League Points</div>
                <div
                  className={`font-black text-lg tabular-nums ${
                    matchResult.pointsDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {matchResult.pointsDelta >= 0 ? `+${matchResult.pointsDelta}` : matchResult.pointsDelta} LP
                </div>
              </div>
              <div className="rounded-xl bg-slate-800 p-2.5">
                <div className="text-[11px] text-slate-400 font-bold">Vault Orichalcum</div>
                <div className="font-black text-lg text-purple-200 tabular-nums">
                  +{matchResult.orichalcumReward}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.playModalClose();
                setMatchResult(null);
              }}
              className="btn-gloss-yellow w-full py-2.5 rounded-2xl font-black text-amber-950 cursor-pointer"
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const RouletteScreen: React.FC<{
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  onBack: () => void;
}> = ({ profile, onUpdateProfile, onBack }) => {
  const [spinning, setSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [wonPrize, setWonPrize] = useState<{ label: string; rewardType: string; amount: number } | null>(
    null,
  );

  const sliceAngle = 360 / ROULETTE_SLICES.length;

  const triggerSpin = (useFreeSpin: boolean) => {
    if (spinning) return;
    if (useFreeSpin && !profile.freeRouletteAvailable) return;
    if (!useFreeSpin && profile.gems < 50) return;

    const pickedIdx = spinRouletteSlice();
    const targetSliceCenter = pickedIdx * sliceAngle + sliceAngle / 2;
    const extraSpins = 360 * 5;
    const nextRotation = rotationDeg + extraSpins + (360 - (rotationDeg % 360)) + (360 - targetSliceCenter);

    setSpinning(true);
    setWonPrize(null);
    setRotationDeg(nextRotation);
    soundFx.playRouletteSpin();

    let nextProfile = useFreeSpin
      ? { ...profile, freeRouletteAvailable: false }
      : { ...profile, gems: profile.gems - 50 };

    setTimeout(() => {
      const slice = ROULETTE_SLICES[pickedIdx];
      nextProfile = applyRewardToProfile(nextProfile, slice.rewardType, slice.amount, Date.now());
      onUpdateProfile(nextProfile);
      soundFx.playWin();
      setWonPrize({
        label: slice.label,
        rewardType: slice.rewardType,
        amount: slice.amount,
      });
      setSpinning(false);
    }, 2400);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-950 via-indigo-950 to-slate-950 text-white pb-12">
      <SubScreenHeader title="Lucky Slime Roulette" profile={profile} onBack={onBack} />

      <main className="max-w-3xl mx-auto px-4 pt-6 flex flex-col items-center gap-6">
        <div className="text-center">
          <h2 className="font-display text-2xl font-bold text-amber-300">
            Daily Prize Wheel
          </h2>
          <p className="text-sm text-purple-200 mt-1">
            1 Free Spin every day! Win Orichalcum (credited to Harvest Vault), Gems, or Infinity Tickets.
          </p>
        </div>

        {/* Wheel Container */}
        <div className="relative w-[300px] h-[300px] sm:w-[340px] sm:h-[340px] flex items-center justify-center">
          {/* Top Pointer */}
          <div
            aria-hidden="true"
            className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[14px] border-r-[14px] border-t-[24px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-lg"
          />

          <svg
            viewBox="0 0 200 200"
            className="w-full h-full rounded-full border-8 border-amber-400 shadow-[0_12px_36px_rgba(0,0,0,0.6)]"
            style={{
              transform: `rotate(${rotationDeg}deg)`,
              transition: spinning ? 'transform 2.35s cubic-bezier(0.15, 0.85, 0.2, 1)' : 'none',
            }}
          >
            {ROULETTE_SLICES.map((slice, idx) => {
              const startAngle = (idx * sliceAngle - 90) * (Math.PI / 180);
              const endAngle = ((idx + 1) * sliceAngle - 90) * (Math.PI / 180);
              const x1 = 100 + 98 * Math.cos(startAngle);
              const y1 = 100 + 98 * Math.sin(startAngle);
              const x2 = 100 + 98 * Math.cos(endAngle);
              const y2 = 100 + 98 * Math.sin(endAngle);
              const midDeg = idx * sliceAngle + sliceAngle / 2;

              const [amountText, ...unitParts] = slice.label.split(' ');
              const unitText = unitParts.join(' ');

              return (
                <g key={slice.id}>
                  <path
                    d={`M100,100 L${x1},${y1} A98,98 0 0,1 ${x2},${y2} Z`}
                    fill={slice.color}
                    stroke="#0f172a"
                    strokeWidth="1.5"
                  />
                  <text
                    x="100"
                    y="28"
                    textAnchor="middle"
                    fill="#ffffff"
                    stroke="#0f172a"
                    strokeWidth="2.4"
                    paintOrder="stroke fill"
                    fontWeight="800"
                    transform={`rotate(${midDeg} 100 100)`}
                  >
                    <tspan x="100" dy="0" fontSize="10.5">{amountText}</tspan>
                    <tspan x="100" dy="9.5" fontSize="6.8">{unitText}</tspan>
                  </text>
                </g>
              );
            })}
            <circle cx="100" cy="100" r="18" fill="#fef08a" stroke="#78350f" strokeWidth="3" />
          </svg>
        </div>

        {/* Prize Feedback */}
        {wonPrize && (
          <div className="px-5 py-3 rounded-2xl bg-emerald-500/20 border-2 border-emerald-400 text-center">
            <div className="text-xs font-bold text-emerald-300">Prize Claimed!</div>
            <div className="font-display text-xl font-bold text-white flex items-center justify-center gap-2 mt-0.5">
              {wonPrize.rewardType === 'orichalcum' && <OrichalcumIcon className="w-5 h-5" />}
              {wonPrize.rewardType === 'gems' && <GemIcon className="w-5 h-5" />}
              {wonPrize.rewardType === 'tickets' && <TicketIcon className="w-5 h-5" />}
              <span>{wonPrize.label}</span>
            </div>
          </div>
        )}

        {/* Spin CTAs */}
        <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-md">
          <button
            type="button"
            disabled={spinning || !profile.freeRouletteAvailable}
            onClick={() => triggerSpin(true)}
            className="btn-gloss-yellow flex-1 py-3 px-5 rounded-2xl font-display text-lg font-bold text-amber-950 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {profile.freeRouletteAvailable ? 'FREE DAILY SPIN' : 'Daily Free Used'}
          </button>

          <button
            type="button"
            disabled={spinning || profile.gems < 50}
            onClick={() => triggerSpin(false)}
            className="btn-gloss-blue py-3 px-5 rounded-2xl font-black text-sm text-white flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <GemIcon className="w-4 h-4" />
            <span>Spin · 50</span>
          </button>
        </div>
      </main>
    </div>
  );
};
