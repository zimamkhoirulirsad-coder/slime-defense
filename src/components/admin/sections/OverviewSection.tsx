import React, { useMemo } from 'react';
import { Download, RefreshCw } from '../../PixelIcons';
import { downloadTextFile } from '../adminApi';
import { AdminCard, type AdminSectionProps, KpiBox, btnPrimary, btnSecondary } from '../AdminUi';

export const OverviewSection: React.FC<AdminSectionProps> = ({
  data,
  busy,
  onAction,
  onRefresh,
  onNotify,
  onJumpTab,
}) => {
  const stats = useMemo(() => {
    const players = data.players;
    const now = Date.now();
    const dayAgo = now - 24 * 60 * 60 * 1000;
    const recentPlayers = players.filter((p) => new Date(p.createdAt).getTime() >= dayAgo).length;
    const totalOri = players.reduce((s, p) => s + p.profile.orichalcumReady, 0);
    const totalGems = players.reduce((s, p) => s + p.profile.gems, 0);
    const totalUsd = players.reduce((s, p) => s + p.profile.usdBalance, 0);
    const pendingWd = data.withdrawals.filter(
      (w) => w.status === 'Queued — Friday batch' || w.status === 'Processing',
    );
    const pendingUsd = pendingWd.reduce((s, w) => s + w.netUsd, 0);
    const totalKills = players.reduce((s, p) => s + p.profile.totalKills, 0);
    const totalBattles = players.reduce((s, p) => s + p.profile.totalBattles, 0);
    const bestRound = players.reduce((m, p) => Math.max(m, p.profile.bestRound), 1);
    const passHolders = players.filter((p) => p.profile.hasEarnerPass).length;
    const passPct = players.length > 0 ? Math.round((passHolders / players.length) * 100) : 0;

    return {
      totalPlayers: players.length,
      recentPlayers,
      totalOri,
      totalGems,
      totalUsd,
      pendingCount: pendingWd.length,
      pendingUsd,
      totalKills,
      totalBattles,
      bestRound,
      passHolders,
      passPct,
    };
  }, [data]);

  const trendBars = useMemo(() => {
    const days: Array<{ label: string; runs: number; tx: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000);
      const key = d.toISOString().slice(0, 10);
      const runs = data.battleRuns.filter((r) => r.createdAt.startsWith(key)).length;
      const tx = data.economyTransactions.filter((t) => t.createdAt.startsWith(key)).length;
      days.push({ label: key.slice(5), runs, tx });
    }
    const maxVal = Math.max(1, ...days.map((d) => Math.max(d.runs, d.tx)));
    return { days, maxVal };
  }, [data.battleRuns, data.economyTransactions]);

  const handleExportSnapshot = () => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      stats,
      supabaseStatus: data.supabaseStatus,
      apiMetrics: data.apiMetrics,
      config: data.config,
    };
    downloadTextFile(
      `slime-telemetry-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(snapshot, null, 2),
      'application/json',
    );
    onNotify('System telemetry snapshot exported (#010).');
  };

  return (
    <div className="space-y-4">
      {/* KPIs #001 - #007 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiBox
          featureId={1}
          label="Total Players"
          value={stats.totalPlayers}
          hint={`${stats.recentPlayers} registered last 24h`}
          accent="text-sky-300"
        />
        <KpiBox
          featureId={2}
          label="Active Sessions"
          value={data.activeSessions.length}
          hint={`${data.walletBlacklist.length} blacklisted wallets`}
          accent="text-emerald-300"
        />
        <KpiBox
          featureId={3}
          label="Ready Orichalcum"
          value={stats.totalOri.toLocaleString()}
          hint={`≈ $${(stats.totalOri / data.config.economy.oriPerUsd).toFixed(2)} gross`}
          accent="text-purple-300"
        />
        <KpiBox
          featureId={4}
          label="Gems & USD Supply"
          value={`${stats.totalGems.toLocaleString()} Gems`}
          hint={`$${stats.totalUsd.toFixed(2)} player USD balance`}
          accent="text-amber-300"
        />
        <KpiBox
          featureId={5}
          label="Pending Withdrawals"
          value={`$${stats.pendingUsd.toFixed(2)}`}
          hint={`${stats.pendingCount} requests queued`}
          accent="text-rose-300"
        />
        <KpiBox
          featureId={6}
          label="Combat & Best Round"
          value={`R${stats.bestRound}`}
          hint={`${stats.totalBattles.toLocaleString()} battles · ${stats.totalKills.toLocaleString()} kills`}
          accent="text-orange-300"
        />
        <KpiBox
          featureId={7}
          label="SlimePass Adoption"
          value={`${stats.passPct}%`}
          hint={`${stats.passHolders} of ${stats.totalPlayers} players active`}
          accent="text-teal-300"
        />
        <KpiBox
          featureId={9}
          label="Database Status"
          value={data.supabaseStatus.connected ? 'Supabase LIVE' : 'Local Fallback'}
          hint={`API latency avg ${data.apiMetrics.avgLatencyMs}ms`}
          accent={data.supabaseStatus.connected ? 'text-emerald-300' : 'text-amber-300'}
        />
      </div>

      {/* #008 7-day SVG Chart & #009/#010 Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <AdminCard
          className="lg:col-span-2"
          featureId={8}
          title="7-Day Activity & Economy Trend"
          subtitle="Battle runs (indigo) vs economy ledger transactions (emerald) per day"
        >
          <div className="h-48 flex items-end gap-3 pt-4 px-2 bg-slate-950/70 rounded-xl border border-slate-800/80">
            {trendBars.days.map((d) => {
              const runPct = Math.round((d.runs / trendBars.maxVal) * 100);
              const txPct = Math.round((d.tx / trendBars.maxVal) * 100);
              return (
                <div key={d.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-1 h-32">
                    <div
                      title={`${d.runs} battle runs`}
                      className="w-3 sm:w-4 rounded-t bg-indigo-500/85 transition-all"
                      style={{ height: `${Math.max(4, runPct)}%` }}
                    />
                    <div
                      title={`${d.tx} economy tx`}
                      className="w-3 sm:w-4 rounded-t bg-emerald-500/85 transition-all"
                      style={{ height: `${Math.max(4, txPct)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">{d.label}</span>
                </div>
              );
            })}
          </div>
        </AdminCard>

        <AdminCard
          featureId={10}
          title="Quick Ops & Telemetry Export"
          subtitle="Seed sample data, test DB, or download full system snapshot"
        >
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={handleExportSnapshot}
              className={`${btnPrimary} w-full flex items-center justify-center gap-2`}
            >
              <Download className="w-4 h-4" />
              <span>Export JSON Telemetry Snapshot (#010)</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void onAction('database.seed_demo', {}, 85, 'Sample players & runs seeded!')
              }
              className={`${btnSecondary} w-full`}
            >
              Seed Sample Players & Activity (#085)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void onRefresh()}
              className={`${btnSecondary} w-full flex items-center justify-center gap-2`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh All Telemetry</span>
            </button>
            <button
              type="button"
              onClick={() => onJumpTab?.('database')}
              className={`${btnSecondary} w-full`}
            >
              Open Supabase Setup & SQL Schema →
            </button>
          </div>
        </AdminCard>
      </div>
    </div>
  );
};
