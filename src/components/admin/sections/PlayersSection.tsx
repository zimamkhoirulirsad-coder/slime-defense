import React, { useMemo, useState } from 'react';
import { Download } from '../../PixelIcons';
import { getLeagueTier } from '../../../game/economy';
import { SLIME_MAP } from '../../../game/slimeCatalog';
import { downloadTextFile } from '../adminApi';
import {
  AdminCard,
  type AdminSectionProps,
  FeatureBadge,
  btnDanger,
  btnPrimary,
  btnSecondary,
  btnSuccess,
  inputCls,
} from '../AdminUi';

export const PlayersSection: React.FC<AdminSectionProps> = ({
  data,
  busy,
  onAction,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'pass' | 'banned'>('all');
  const [selectedWallet, setSelectedWallet] = useState<string>(
    data.players[0]?.walletAddress ?? '',
  );

  const [nicknameDraft, setNicknameDraft] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [currencyType, setCurrencyType] = useState<
    'gems' | 'orichalcum' | 'usd' | 'tickets' | 'leaguePoints'
  >('gems');
  const [currencyDelta, setCurrencyDelta] = useState('100');
  const [currencyReason, setCurrencyReason] = useState('Admin reward adjustment');
  const [banReason, setBanReason] = useState('Suspicious activity');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.players.filter((p) => {
      if (filterMode === 'pass' && !p.profile.hasEarnerPass) return false;
      if (filterMode === 'banned' && !p.isBanned) return false;
      if (!q) return true;
      return (
        p.walletAddress.toLowerCase().includes(q) ||
        p.profile.nickname.toLowerCase().includes(q)
      );
    });
  }, [data.players, search, filterMode]);

  const selected = useMemo(
    () =>
      data.players.find((p) => p.walletAddress.toLowerCase() === selectedWallet.toLowerCase()) ??
      filtered[0] ??
      null,
    [data.players, selectedWallet, filtered],
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
      {/* #011 Search & Directory */}
      <AdminCard
        featureId={11}
        title="Player Directory & Filter"
        subtitle={`${filtered.length} of ${data.players.length} accounts shown`}
      >
        <div className="space-y-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search wallet address or nickname..."
            className={inputCls}
          />
          <div className="flex gap-1.5">
            {(['all', 'pass', 'banned'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setFilterMode(m)}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-black capitalize cursor-pointer ${
                  filterMode === m
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-950 text-slate-400 border border-slate-800'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[460px] overflow-y-auto space-y-1.5 pr-1">
          {filtered.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              No players yet. Sign in to the game or click Seed Sample Data in Overview.
            </p>
          ) : (
            filtered.map((p) => {
              const active = selected?.walletAddress === p.walletAddress;
              return (
                <button
                  key={p.walletAddress}
                  type="button"
                  onClick={() => {
                    setSelectedWallet(p.walletAddress);
                    setNicknameDraft(p.profile.nickname);
                    setNotesDraft(p.adminNotes);
                  }}
                  className={`w-full text-left rounded-xl p-2.5 border transition cursor-pointer ${
                    active
                      ? 'bg-indigo-950/70 border-indigo-400/70'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-white truncate">
                      {p.profile.nickname}
                    </span>
                    <div className="flex items-center gap-1">
                      {p.profile.hasEarnerPass && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-[9px] font-black text-emerald-300">
                          PASS
                        </span>
                      )}
                      {p.hideFromLeaderboard && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-[9px] font-black text-amber-300">
                          HIDDEN LB
                        </span>
                      )}
                      {p.isBanned && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-[9px] font-black text-rose-300">
                          BANNED
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                    {p.walletAddress}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-300 mt-1">
                    <span>Gems: {p.profile.gems}</span>
                    <span>Ori: {p.profile.orichalcumReady}</span>
                    <span>R{p.profile.bestRound}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </AdminCard>

      {/* #012 - #020 Dossier & Actions */}
      <div className="xl:col-span-2 space-y-4">
        {!selected ? (
          <AdminCard featureId={12} title="Player Dossier">
            <p className="text-xs text-slate-400">Select a player on the left to manage their account.</p>
          </AdminCard>
        ) : (
          <>
            <AdminCard
              featureId={12}
              title={`Dossier: ${selected.profile.nickname}`}
              subtitle={selected.walletAddress}
              right={
                <button
                  type="button"
                  onClick={() => {
                    downloadTextFile(
                      `player-${selected.walletAddress.slice(0, 10)}.json`,
                      JSON.stringify(selected, null, 2),
                      'application/json',
                    );
                    onNotify('Player dossier exported (#020).');
                  }}
                  className={`${btnSecondary} flex items-center gap-1.5`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON (#020)</span>
                </button>
              }
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="rounded-xl bg-slate-950 p-2.5 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Gems</div>
                  <div className="font-black text-sky-300">{selected.profile.gems.toLocaleString()}</div>
                </div>
                <div className="rounded-xl bg-slate-950 p-2.5 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Ready Orichalcum</div>
                  <div className="font-black text-purple-300">
                    {selected.profile.orichalcumReady.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950 p-2.5 border border-slate-800">
                  <div className="text-[10px] text-slate-400">USD / League</div>
                  <div className="font-black text-emerald-300">
                    ${selected.profile.usdBalance.toFixed(2)} · {getLeagueTier(selected.profile.leaguePoints)} ({selected.profile.leaguePoints})
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950 p-2.5 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Tickets / Best</div>
                  <div className="font-black text-amber-300">
                    {selected.profile.tickets}/{selected.profile.maxTickets} · R{selected.profile.bestRound}
                  </div>
                </div>
              </div>
              <div className="text-[11px] text-slate-400 flex flex-wrap gap-3">
                <span>Owned Slimes: {Object.keys(selected.profile.ownedSlimes).length}</span>
                <span>Deck: {selected.profile.equippedDeckIds.join(', ')}</span>
                <span>Kills: {selected.profile.totalKills}</span>
                <span>Merges: {selected.profile.totalMerges}</span>
              </div>
            </AdminCard>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* #013 Edit Identity */}
              <AdminCard featureId={13} title="Edit Nickname, Avatar & CRM Notes">
                <div className="space-y-2">
                  <input
                    value={nicknameDraft || selected.profile.nickname}
                    onChange={(e) => setNicknameDraft(e.target.value)}
                    placeholder="Nickname"
                    className={inputCls}
                  />
                  <select
                    defaultValue={selected.profile.avatarSlimeId}
                    onChange={(e) =>
                      void onAction(
                        'player.update_identity',
                        { walletAddress: selected.walletAddress, avatarSlimeId: e.target.value },
                        13,
                        'Avatar slime updated',
                      )
                    }
                    className={inputCls}
                  >
                    {Object.values(SLIME_MAP).map((s) => (
                      <option key={s.id} value={s.id}>
                        Avatar: {s.name} ({s.element})
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="Internal CRM notes..."
                    className={inputCls}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onAction(
                        'player.update_identity',
                        {
                          walletAddress: selected.walletAddress,
                          nickname: nicknameDraft || selected.profile.nickname,
                          adminNotes: notesDraft,
                        },
                        13,
                        'Player identity & notes saved (#013)',
                      )
                    }
                    className={btnPrimary}
                  >
                    Save Identity & Notes
                  </button>
                </div>
              </AdminCard>

              {/* #014 #015 #016 Currency Adjustment */}
              <AdminCard
                featureId={14}
                title="Adjust Gems, Orichalcum, USD & LP"
                subtitle="Covers #014 (Gems), #015 (Orichalcum), #016 (USD & League Points)"
              >
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <select
                      value={currencyType}
                      onChange={(e) => setCurrencyType(e.target.value as typeof currencyType)}
                      className={inputCls}
                    >
                      <option value="gems">Gems (#014)</option>
                      <option value="orichalcum">Ready Crystal (#015)</option>
                      <option value="usd">USD Balance (#016)</option>
                      <option value="leaguePoints">League Points (#016)</option>
                      <option value="tickets">Tickets (#017)</option>
                    </select>
                    <input
                      type="number"
                      value={currencyDelta}
                      onChange={(e) => setCurrencyDelta(e.target.value)}
                      placeholder="+/- amount"
                      className={inputCls}
                    />
                  </div>
                  <input
                    value={currencyReason}
                    onChange={(e) => setCurrencyReason(e.target.value)}
                    placeholder="Audit reason..."
                    className={inputCls}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void onAction(
                          'player.adjust_currency',
                          {
                            walletAddress: selected.walletAddress,
                            currency: currencyType,
                            delta: Number(currencyDelta),
                            reason: currencyReason,
                          },
                          currencyType === 'orichalcum' ? 15 : currencyType === 'gems' ? 14 : 16,
                          Number(currencyDelta) > 0 &&
                            (currencyType === 'gems' ||
                              currencyType === 'orichalcum' ||
                              currencyType === 'tickets')
                            ? `Sent +${currencyDelta} ${currencyType} to player's Mail (manual claim)`
                            : `Adjusted ${currencyType} by ${currencyDelta}`,
                        )
                      }
                      className={btnSuccess}
                    >
                      Send / Grant (+)
                    </button>
                    <button
                      type="button"
                      disabled={busy || !Number.isFinite(Number(currencyDelta)) || Number(currencyDelta) === 0}
                      onClick={() => {
                        const deductAmt = -Math.abs(Number(currencyDelta));
                        void onAction(
                          'player.adjust_currency',
                          {
                            walletAddress: selected.walletAddress,
                            currency: currencyType,
                            delta: deductAmt,
                            reason: currencyReason || 'Admin deduction',
                          },
                          currencyType === 'orichalcum' ? 15 : currencyType === 'gems' ? 14 : 16,
                          `Deducted ${Math.abs(deductAmt)} ${currencyType}`,
                        );
                      }}
                      className={btnSecondary}
                    >
                      Deduct (-)
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void onAction(
                          'player.adjust_currency',
                          {
                            walletAddress: selected.walletAddress,
                            currency: currencyType,
                            clear: true,
                            reason: currencyReason || 'Admin cleared balance',
                          },
                          currencyType === 'orichalcum' ? 15 : currencyType === 'gems' ? 14 : 16,
                          `Cleared ${currencyType} to 0`,
                        )
                      }
                      className={btnDanger}
                    >
                      Clear to 0
                    </button>
                  </div>
                </div>
              </AdminCard>

              {/* #017 #018 Perks & Daily Reset */}
              <AdminCard
                featureId={18}
                title="SlimePass, Operator Buffs & Daily Reset"
                subtitle="Toggle SlimePass, Operator ATK/Gold (0-5) & refill tickets (#017)"
              >
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-300">SlimePass Active</span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void onAction(
                          'player.update_perks',
                          {
                            walletAddress: selected.walletAddress,
                            hasEarnerPass: !selected.profile.hasEarnerPass,
                          },
                          18,
                          'SlimePass toggled',
                        )
                      }
                      className={selected.profile.hasEarnerPass ? btnSuccess : btnSecondary}
                    >
                      {selected.profile.hasEarnerPass ? 'ACTIVE (Click to Revoke)' : 'INACTIVE (Click to Grant)'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-400">Operator ATK Lv (0-5)</span>
                      <input
                        type="number"
                        min={0}
                        max={5}
                        value={selected.profile.operatorAtkLevel}
                        onChange={(e) =>
                          void onAction(
                            'player.update_perks',
                            {
                              walletAddress: selected.walletAddress,
                              operatorAtkLevel: Number(e.target.value),
                            },
                            18,
                            'Operator ATK level updated',
                          )
                        }
                        className={inputCls}
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-slate-400">Operator Gold Lv (0-5)</span>
                      <input
                        type="number"
                        min={0}
                        max={5}
                        value={selected.profile.operatorGoldLevel}
                        onChange={(e) =>
                          void onAction(
                            'player.update_perks',
                            {
                              walletAddress: selected.walletAddress,
                              operatorGoldLevel: Number(e.target.value),
                            },
                            18,
                            'Operator Gold level updated',
                          )
                        }
                        className={inputCls}
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onAction(
                        'player.reset_daily',
                        { walletAddress: selected.walletAddress },
                        17,
                        'Tickets refilled & daily Arena/Roulette limits reset (#017)',
                      )
                    }
                    className={`${btnSecondary} w-full flex items-center justify-center gap-2`}
                  >
                    <FeatureBadge id={17} />
                    <span>Refill Tickets & Reset Daily Limits</span>
                  </button>

                  <div className="flex items-center justify-between pt-1">
                    <span className="font-bold text-slate-300">Global Leaderboard Visibility</span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void onAction(
                          'player.toggle_leaderboard_hide',
                          {
                            walletAddress: selected.walletAddress,
                            hideFromLeaderboard: !selected.hideFromLeaderboard,
                          },
                          19,
                          selected.hideFromLeaderboard
                            ? 'Player restored to Global Leaderboard'
                            : 'Player hidden from Global Leaderboard',
                        )
                      }
                      className={selected.hideFromLeaderboard ? btnSecondary : btnSuccess}
                    >
                      {selected.hideFromLeaderboard
                        ? 'HIDDEN (Click to Show)'
                        : 'VISIBLE (Click to Hide)'}
                    </button>
                  </div>
                </div>
              </AdminCard>

              {/* #019 Ban / Unban */}
              <AdminCard featureId={19} title="Account Moderation (Ban / Unban)">
                <div className="space-y-2">
                  <input
                    value={banReason}
                    onChange={(e) => setBanReason(e.target.value)}
                    placeholder="Ban reason..."
                    className={inputCls}
                  />
                  {selected.isBanned ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void onAction(
                          'player.toggle_ban',
                          { walletAddress: selected.walletAddress, isBanned: false },
                          19,
                          'Player account unbanned',
                        )
                      }
                      className={`${btnSuccess} w-full`}
                    >
                      Unban Account
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void onAction(
                          'player.toggle_ban',
                          {
                            walletAddress: selected.walletAddress,
                            isBanned: true,
                            reason: banReason,
                          },
                          19,
                          'Player account suspended',
                        )
                      }
                      className={`${btnDanger} w-full`}
                    >
                      Ban / Suspend Account
                    </button>
                  )}
                </div>
              </AdminCard>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
