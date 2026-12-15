import React, { useMemo, useState } from 'react';
import {
  AdminCard,
  type AdminSectionProps,
  btnDanger,
  btnPrimary,
  btnSecondary,
  inputCls,
} from '../AdminUi';

export const BattleArenaSection: React.FC<AdminSectionProps> = ({ data, busy, onAction }) => {
  const [battleDraft, setBattleDraft] = useState(data.config.battle);
  const [lpWallet, setLpWallet] = useState(data.players[0]?.walletAddress ?? '');
  const [lpDelta, setLpDelta] = useState('50');
  const [customHours, setCustomHours] = useState('24');

  const unlockAtMs = data.config.liveops.leaderboardUnlockAtMs ?? 0;
  const remainingMs = Math.max(0, unlockAtMs - Date.now());
  const isLocked = remainingMs > 0;
  const remDays = Math.floor(remainingMs / 86400000);
  const remHours = Math.floor((remainingMs % 86400000) / 3600000);
  const remMins = Math.floor((remainingMs % 3600000) / 60000);

  const leaderboard = useMemo(
    () =>
      [...data.players]
        .sort((a, b) => b.profile.bestRound - a.profile.bestRound || b.profile.leaguePoints - a.profile.leaguePoints)
        .slice(0, 20),
    [data.players],
  );

  const winRate = useMemo(() => {
    if (data.arenaMatches.length === 0) return 0;
    const wins = data.arenaMatches.filter((m) => m.won).length;
    return Math.round((wins / data.arenaMatches.length) * 100);
  }, [data.arenaMatches]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* #044 - #046 & #048 Battle & Arena Formulas */}
        <AdminCard
          featureId={44}
          title="Wave Scaling, Boss & Arena Rules (#044–#046, #048)"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Base Enemy HP (#044)</span>
              <input
                type="number"
                value={battleDraft.baseEnemyHp}
                onChange={(e) => setBattleDraft({ ...battleDraft, baseEnemyHp: Number(e.target.value) })}
                className={inputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Round Scaling (#044)</span>
              <input
                type="number"
                step="0.01"
                value={battleDraft.roundScaling}
                onChange={(e) => setBattleDraft({ ...battleDraft, roundScaling: Number(e.target.value) })}
                className={inputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Boss HP Mult (#045)</span>
              <input
                type="number"
                value={battleDraft.bossHpMultiplier}
                onChange={(e) => setBattleDraft({ ...battleDraft, bossHpMultiplier: Number(e.target.value) })}
                className={inputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Boss Interval (#045)</span>
              <input
                type="number"
                value={battleDraft.bossInterval}
                onChange={(e) => setBattleDraft({ ...battleDraft, bossInterval: Number(e.target.value) })}
                className={inputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Summon Gold (#046)</span>
              <input
                type="number"
                value={battleDraft.summonCostGold}
                onChange={(e) => setBattleDraft({ ...battleDraft, summonCostGold: Number(e.target.value) })}
                className={inputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Max Upgrade Lv (#046)</span>
              <input
                type="number"
                value={battleDraft.maxUpgradeLevel}
                onChange={(e) => setBattleDraft({ ...battleDraft, maxUpgradeLevel: Number(e.target.value) })}
                className={inputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Arena Daily Limit (#048)</span>
              <input
                type="number"
                value={battleDraft.arenaDailyLimit}
                onChange={(e) => setBattleDraft({ ...battleDraft, arenaDailyLimit: Number(e.target.value) })}
                className={inputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Arena Win LP (#048)</span>
              <input
                type="number"
                value={battleDraft.arenaWinLp}
                onChange={(e) => setBattleDraft({ ...battleDraft, arenaWinLp: Number(e.target.value) })}
                className={inputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Arena Loss LP (#048)</span>
              <input
                type="number"
                value={battleDraft.arenaLossLp}
                onChange={(e) => setBattleDraft({ ...battleDraft, arenaLossLp: Number(e.target.value) })}
                className={inputCls}
              />
            </label>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void onAction(
                'config.update',
                { section: 'battle', value: battleDraft },
                44,
                'Battle & Arena parameters updated',
              )
            }
            className={btnPrimary}
          >
            Save Battle & Arena Rules
          </button>
        </AdminCard>

        {/* #049 Quick Player LP & #047 Arena Analytics */}
        <AdminCard
          featureId={47}
          title={`Arena Analytics (${winRate}% Win Rate) & LP Control (#049)`}
        >
          <div className="flex flex-wrap gap-2">
            <select
              value={lpWallet}
              onChange={(e) => setLpWallet(e.target.value)}
              className={`${inputCls} flex-1`}
            >
              {data.players.map((p) => (
                <option key={p.walletAddress} value={p.walletAddress}>
                  {p.profile.nickname} (LP: {p.profile.leaguePoints})
                </option>
              ))}
            </select>
            <input
              type="number"
              value={lpDelta}
              onChange={(e) => setLpDelta(e.target.value)}
              className="w-24 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
            />
            <button
              type="button"
              disabled={busy || !lpWallet}
              onClick={() =>
                void onAction(
                  'player.adjust_currency',
                  {
                    walletAddress: lpWallet,
                    currency: 'leaguePoints',
                    delta: Number(lpDelta),
                    reason: 'Arena LP adjustment',
                  },
                  49,
                  'Player League Points adjusted (#049)',
                )
              }
              className={btnPrimary}
            >
              Adjust LP (#049)
            </button>
          </div>

          <div className="max-h-48 overflow-y-auto space-y-1.5">
            {data.arenaMatches.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No arena matches logged yet.</p>
            ) : (
              data.arenaMatches.slice(0, 20).map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 flex items-center justify-between text-xs"
                >
                  <span>
                    <strong className="text-white">{m.nickname}</strong> vs {m.opponentName}
                  </span>
                  <span className={m.won ? 'text-emerald-300 font-black' : 'text-rose-300 font-black'}>
                    {m.won ? `WIN (+${m.pointsDelta} LP, +${m.orichalcumReward} Ori)` : `LOSS (${m.pointsDelta} LP)`}
                  </span>
                </div>
              ))
            )}
          </div>
        </AdminCard>
      </div>

      {/* #041 - #043 Battle Telemetry & Anti-Cheat */}
      <AdminCard
        featureId={41}
        title="Battle Runs Telemetry & Anti-Cheat Inspector (#041–#043)"
        subtitle="Inspect round duration vs anti-cheat score; flag & clawback suspicious Orichalcum"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800">
                <th className="py-2 pr-3">Player</th>
                <th className="py-2 pr-3">Round / Kills / Bosses</th>
                <th className="py-2 pr-3">Ori Earned</th>
                <th className="py-2 pr-3">Duration / AC Score (#042)</th>
                <th className="py-2 text-right">Moderation (#043)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {data.battleRuns.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-5 text-center text-slate-400">
                    No battle runs recorded yet.
                  </td>
                </tr>
              ) : (
                data.battleRuns.slice(0, 30).map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3">
                      <div className="font-bold text-white">{r.nickname}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {r.walletAddress.slice(0, 10)}...
                      </div>
                    </td>
                    <td className="py-2 pr-3">
                      R{r.roundReached} · {r.kills} kills · {r.bossesDefeated} boss
                    </td>
                    <td className="py-2 pr-3 text-purple-300 font-bold">
                      +{r.orichalcumEarned + r.bonusOrichalcum} Ori
                    </td>
                    <td className="py-2 pr-3">
                      <span>{r.durationSec}s · </span>
                      <span
                        className={
                          r.antiCheatScore < 60
                            ? 'text-rose-400 font-black'
                            : 'text-emerald-300 font-bold'
                        }
                      >
                        Score {r.antiCheatScore}/100
                      </span>
                      {r.flagReason && (
                        <div className="text-[10px] text-rose-300">{r.flagReason}</div>
                      )}
                    </td>
                    <td className="py-2 text-right space-x-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void onAction(
                            'battle.toggle_flag',
                            { id: r.id, flagged: !r.flagged, clawback: !r.flagged },
                            43,
                            r.flagged ? 'Run unflagged' : 'Run flagged & Orichalcum clawed back (#043)',
                          )
                        }
                        className={r.flagged ? btnSecondary : btnDanger}
                      >
                        {r.flagged ? 'Unflag' : 'Flag & Clawback'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AdminCard>

      {/* Leaderboard Cooldown / Unlock Control */}
      <AdminCard
        featureId={50}
        title="Leaderboard Cooldown Control"
        subtitle={
          isLocked
            ? `LOCKED for players · ${remDays}d ${remHours}h ${remMins}m remaining`
            : 'UNLOCKED · Public leaderboard is live for players'
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          {[
            ['-1 Day', -24],
            ['-6 Hours', -6],
            ['-1 Hour', -1],
            ['+1 Hour', 1],
            ['+6 Hours', 6],
            ['+1 Day', 24],
          ].map(([label, delta]) => (
            <button
              key={String(label)}
              type="button"
              disabled={busy}
              onClick={() =>
                void onAction(
                  'liveops.set_leaderboard_cooldown',
                  { deltaHours: Number(delta) },
                  50,
                  `Leaderboard cooldown adjusted (${label})`,
                )
              }
              className={Number(delta) < 0 ? btnSecondary : btnPrimary}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void onAction(
                'liveops.set_leaderboard_cooldown',
                { setDays: 3 },
                50,
                'Leaderboard cooldown reset to 3 days',
              )
            }
            className={btnSecondary}
          >
            Set 3 Days
          </button>
          <button
            type="button"
            disabled={busy || !isLocked}
            onClick={() =>
              void onAction(
                'liveops.set_leaderboard_cooldown',
                { unlockNow: true },
                50,
                'Leaderboard unlocked immediately',
              )
            }
            className={btnDanger}
          >
            Unlock Now
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <input
            type="number"
            value={customHours}
            onChange={(e) => setCustomHours(e.target.value)}
            placeholder="Hours (+/-)"
            className={`${inputCls} max-w-[140px]`}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void onAction(
                'liveops.set_leaderboard_cooldown',
                { deltaHours: Number(customHours) || 0 },
                50,
                `Leaderboard cooldown adjusted by ${Number(customHours) || 0}h`,
              )
            }
            className={btnPrimary}
          >
            Apply Hours (+/-)
          </button>
        </div>
      </AdminCard>

      {/* #050 Top 20 Leaderboard */}
      <AdminCard featureId={50} title="Top 20 Live Leaderboard">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {leaderboard.map((p, idx) => (
            <div
              key={p.walletAddress}
              className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 flex items-center justify-between text-xs"
            >
              <div className="min-w-0">
                <div className="font-black text-white truncate">
                  #{idx + 1} {p.profile.nickname}
                </div>
                <div className="text-[10px] text-slate-400">
                  {p.profile.totalKills.toLocaleString()} kills · {p.profile.leaguePoints} LP
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-black">
                R{p.profile.bestRound}
              </span>
            </div>
          ))}
        </div>
      </AdminCard>
    </div>
  );
};
