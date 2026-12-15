import React, { useMemo, useState } from 'react';
import { Copy } from '../../PixelIcons';
import { AdminCard, type AdminSectionProps, inputCls } from '../AdminUi';

export const ReferralsSection: React.FC<AdminSectionProps> = ({ data, onNotify }) => {
  const [search, setSearch] = useState('');
  const [passFilter, setPassFilter] = useState<'all' | 'active' | 'locked'>('all');

  const playerMap = useMemo(() => {
    const map = new Map<string, (typeof data.players)[number]>();
    for (const p of data.players) {
      map.set(p.walletAddress.toLowerCase(), p);
    }
    return map;
  }, [data.players]);

  const redemptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data.referralRedemptions ?? []).filter((r) => {
      const referrer = playerMap.get(r.referrerWallet.toLowerCase());
      const referee = playerMap.get(r.refereeWallet.toLowerCase());
      if (!q) return true;
      return (
        r.referralCode.toLowerCase().includes(q) ||
        r.referrerWallet.toLowerCase().includes(q) ||
        r.refereeWallet.toLowerCase().includes(q) ||
        (referrer?.profile.nickname ?? '').toLowerCase().includes(q) ||
        (referee?.profile.nickname ?? '').toLowerCase().includes(q)
      );
    });
  }, [data.referralRedemptions, playerMap, search]);

  const playerRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.players
      .filter((p) => {
        if (passFilter === 'active' && !p.profile.hasEarnerPass) return false;
        if (passFilter === 'locked' && p.profile.hasEarnerPass) return false;
        if (!q) return true;
        return (
          p.walletAddress.toLowerCase().includes(q) ||
          p.profile.nickname.toLowerCase().includes(q) ||
          (p.profile.referralCode ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.profile.referralCount ?? 0) - (a.profile.referralCount ?? 0));
  }, [data.players, passFilter, search]);

  const totalReferrals = data.referralRedemptions?.length ?? 0;
  const activePassCount = data.players.filter((p) => p.profile.hasEarnerPass).length;
  const totalGemsDistributed = (data.referralRedemptions ?? []).reduce(
    (sum, r) => sum + (r.referrerRewardGems ?? 0) + (r.refereeRewardGems ?? 0),
    0,
  );

  const copyText = (val: string, label: string) => {
    void navigator.clipboard?.writeText(val);
    onNotify(`Copied ${label}: ${val}`);
  };

  return (
    <div className="space-y-4">
      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
          <div className="text-[11px] font-bold text-slate-400">Total Referrals Activated</div>
          <div className="mt-1 text-2xl font-black text-amber-300 tabular-nums">
            {totalReferrals}
          </div>
        </div>
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
          <div className="text-[11px] font-bold text-slate-400">Active SlimePass Holders</div>
          <div className="mt-1 text-2xl font-black text-emerald-300 tabular-nums">
            {activePassCount} / {data.players.length}
          </div>
        </div>
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
          <div className="text-[11px] font-bold text-slate-400">Referral Gems Distributed</div>
          <div className="mt-1 text-2xl font-black text-fuchsia-300 tabular-nums">
            {totalGemsDistributed.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by nickname, wallet, or referral code (e.g. SLM-...)..."
          className={`${inputCls} flex-1`}
        />
        <div className="flex gap-1.5 shrink-0">
          {(['all', 'active', 'locked'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setPassFilter(mode)}
              className={`px-3 py-2 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                passFilter === mode
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {mode === 'all' ? 'All Users' : mode === 'active' ? 'Pass Active' : 'Pass Locked'}
            </button>
          ))}
        </div>
      </div>

      {/* Referral Relationships (Who Invited Whom) */}
      <AdminCard
        featureId={12}
        title="Referral Activity Log (Who Invited Whom)"
        subtitle={`${redemptions.length} activation(s)`}
      >
        {redemptions.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            No referral activations recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-3">Inviter (Referrer)</th>
                  <th className="py-2 pr-3">Invited (Referee)</th>
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Rewards (Mail)</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {redemptions.map((r) => {
                  const inviter = playerMap.get(r.referrerWallet.toLowerCase());
                  const invited = playerMap.get(r.refereeWallet.toLowerCase());
                  return (
                    <tr key={r.id} className="hover:bg-slate-950/60">
                      <td className="py-2.5 pr-3">
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <span>{inviter?.profile.nickname ?? 'Unknown'}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                              inviter?.profile.hasEarnerPass
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {inviter?.profile.hasEarnerPass ? 'PASS ACTIVE' : 'NO PASS'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(r.referrerWallet, 'inviter wallet')}
                          className="text-[10px] font-mono text-slate-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer mt-0.5"
                        >
                          <span>{r.referrerWallet.slice(0, 8)}...{r.referrerWallet.slice(-6)}</span>
                          <Copy className="w-3 h-3" />
                        </button>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <span>{invited?.profile.nickname ?? 'Unknown'}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                              invited?.profile.hasEarnerPass
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {invited?.profile.hasEarnerPass ? 'PASS ACTIVE' : 'NO PASS'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(r.refereeWallet, 'referee wallet')}
                          className="text-[10px] font-mono text-slate-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer mt-0.5"
                        >
                          <span>{r.refereeWallet.slice(0, 8)}...{r.refereeWallet.slice(-6)}</span>
                          <Copy className="w-3 h-3" />
                        </button>
                      </td>
                      <td className="py-2.5 pr-3 font-mono font-black text-amber-300">
                        {r.referralCode}
                      </td>
                      <td className="py-2.5 pr-3 text-[11px]">
                        <span className="text-emerald-300 font-bold">+{r.referrerRewardGems}</span>
                        <span className="text-slate-500"> / </span>
                        <span className="text-sky-300 font-bold">+{r.refereeRewardGems} Gems</span>
                      </td>
                      <td className="py-2.5 text-[11px] text-slate-400 whitespace-nowrap">
                        {r.createdAt.slice(0, 16).replace('T', ' ')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {/* All Players Referral Directory */}
      <AdminCard
        featureId={11}
        title="Player Referral Status Directory"
        subtitle={`${playerRows.length} player(s)`}
      >
        <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-800 sticky top-0 bg-slate-900">
              <tr>
                <th className="py-2 pr-3">Player</th>
                <th className="py-2 pr-3">Referral Code</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Invited By</th>
                <th className="py-2 pr-3">Invited</th>
                <th className="py-2">Gems Earned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {playerRows.map((p) => {
                const inviter = p.referredByWallet
                  ? playerMap.get(p.referredByWallet.toLowerCase())
                  : undefined;
                return (
                  <tr key={p.walletAddress} className="hover:bg-slate-950/60">
                    <td className="py-2 pr-3">
                      <div className="font-bold text-white">{p.profile.nickname}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {p.walletAddress.slice(0, 8)}...{p.walletAddress.slice(-6)}
                      </div>
                    </td>
                    <td className="py-2 pr-3 font-mono font-bold text-amber-300">
                      {p.profile.referralCode ?? '—'}
                    </td>
                    <td className="py-2 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-black ${
                          p.profile.hasEarnerPass
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {p.profile.hasEarnerPass ? 'ACTIVE' : 'LOCKED (No Pass)'}
                      </span>
                    </td>
                    <td className="py-2 pr-3">
                      {p.referredByWallet ? (
                        <div>
                          <div className="font-bold text-sky-300">
                            {inviter?.profile.nickname ?? 'Unknown'}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {inviter?.profile.referralCode ?? p.referredByWallet.slice(0, 10)}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-2 pr-3 font-black text-white tabular-nums">
                      {p.profile.referralCount ?? 0}
                    </td>
                    <td className="py-2 font-black text-fuchsia-300 tabular-nums">
                      {(p.profile.referralGemsEarned ?? 0).toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </AdminCard>
    </div>
  );
};
