import React, { useState } from 'react';
import type { RouletteSliceConfig } from '../../../game/adminTypes';
import {
  AdminCard,
  type AdminSectionProps,
  btnDanger,
  btnPrimary,
  btnSecondary,
  btnSuccess,
  inputCls,
} from '../AdminUi';

export const QuestsPromoSection: React.FC<AdminSectionProps> = ({ data, busy, onAction }) => {
  const [qTitle, setQTitle] = useState('');
  const [qDesc, setQDesc] = useState('');
  const [qType, setQType] = useState<'kills' | 'summons' | 'merges' | 'rounds' | 'arena'>('kills');
  const [qTarget, setQTarget] = useState('30');
  const [qRewardType, setQRewardType] = useState<'gems' | 'orichalcum' | 'tickets'>('orichalcum');
  const [qRewardAmount, setQRewardAmount] = useState('45');

  const [slicesDraft, setSlicesDraft] = useState<RouletteSliceConfig[]>(data.rouletteSlices);

  const [promoCode, setPromoCode] = useState('');
  const [promoRewardType, setPromoRewardType] = useState<'gems' | 'orichalcum' | 'tickets'>('gems');
  const [promoAmount, setPromoAmount] = useState('200');
  const [promoMaxUses, setPromoMaxUses] = useState('100');
  const [spinWallet, setSpinWallet] = useState('ALL');

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* #051 - #053 Quests */}
        <AdminCard
          featureId={51}
          title="Daily Quest Templates (#051–#053)"
          right={
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void onAction(
                  'quest.push_to_all',
                  {},
                  53,
                  'Active quest templates pushed to all players (#053)',
                )
              }
              className={btnSuccess}
            >
              Push Quests to All (#053)
            </button>
          }
        >
          <div className="grid grid-cols-2 gap-2">
            <input
              value={qTitle}
              onChange={(e) => setQTitle(e.target.value)}
              placeholder="Quest title"
              className={inputCls}
            />
            <select
              value={qType}
              onChange={(e) => setQType(e.target.value as typeof qType)}
              className={inputCls}
            >
              <option value="kills">Type: Kills</option>
              <option value="summons">Type: Summons</option>
              <option value="merges">Type: Merges</option>
              <option value="rounds">Type: Rounds</option>
              <option value="arena">Type: Arena</option>
            </select>
            <input
              value={qDesc}
              onChange={(e) => setQDesc(e.target.value)}
              placeholder="Quest description"
              className={`${inputCls} col-span-2`}
            />
            <input
              type="number"
              value={qTarget}
              onChange={(e) => setQTarget(e.target.value)}
              placeholder="Target"
              className={inputCls}
            />
            <div className="flex gap-2">
              <select
                value={qRewardType}
                onChange={(e) => setQRewardType(e.target.value as typeof qRewardType)}
                className={inputCls}
              >
                <option value="orichalcum">Orichalcum</option>
                <option value="gems">Gems</option>
                <option value="tickets">Tickets</option>
              </select>
              <input
                type="number"
                value={qRewardAmount}
                onChange={(e) => setQRewardAmount(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
          <button
            type="button"
            disabled={busy || !qTitle.trim()}
            onClick={() => {
              void onAction(
                'quest.upsert',
                {
                  title: qTitle,
                  description: qDesc || qTitle,
                  type: qType,
                  target: Number(qTarget),
                  rewardType: qRewardType,
                  rewardAmount: Number(qRewardAmount),
                },
                51,
                'Quest template saved (#051)',
              );
              setQTitle('');
              setQDesc('');
            }}
            className={btnPrimary}
          >
            Add Quest Template (#051)
          </button>

          <div className="space-y-1.5 max-h-52 overflow-y-auto pt-1">
            {data.questTemplates.map((q) => (
              <div
                key={q.id}
                className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">{q.title}</div>
                  <div className="text-[10px] text-slate-400">
                    {q.type} × {q.target} → +{q.rewardAmount} {q.rewardType}
                  </div>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onAction(
                        'quest.upsert',
                        { ...q, target: q.target + 5 },
                        52,
                        'Quest target incremented +5 (#052)',
                      )
                    }
                    className={btnSecondary}
                  >
                    +5 Target (#052)
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onAction(
                        'quest.upsert',
                        { ...q, isActive: !q.isActive },
                        53,
                        `Quest ${q.isActive ? 'disabled' : 'enabled'}`,
                      )
                    }
                    className={q.isActive ? btnSuccess : btnSecondary}
                  >
                    {q.isActive ? 'Active' : 'Off'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </AdminCard>

        {/* #056 - #060 Promo Codes & Global Reset / Free Spin */}
        <AdminCard
          featureId={56}
          title="Promo Codes, Daily Reset & Free Spins (#056–#060)"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <input
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder="CODE2026"
              className={inputCls}
            />
            <select
              value={promoRewardType}
              onChange={(e) => setPromoRewardType(e.target.value as typeof promoRewardType)}
              className={inputCls}
            >
              <option value="gems">Gems</option>
              <option value="orichalcum">Orichalcum</option>
              <option value="tickets">Tickets</option>
            </select>
            <input
              type="number"
              value={promoAmount}
              onChange={(e) => setPromoAmount(e.target.value)}
              placeholder="Amount"
              className={inputCls}
            />
            <input
              type="number"
              value={promoMaxUses}
              onChange={(e) => setPromoMaxUses(e.target.value)}
              placeholder="Max uses"
              className={inputCls}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || !promoCode.trim()}
              onClick={() => {
                void onAction(
                  'promo.create',
                  {
                    code: promoCode,
                    rewardType: promoRewardType,
                    rewardAmount: Number(promoAmount),
                    maxUses: Number(promoMaxUses),
                  },
                  56,
                  `Promo code ${promoCode} created (#056)`,
                );
                setPromoCode('');
              }}
              className={btnPrimary}
            >
              Create Promo Code (#056)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void onAction(
                  'system.global_daily_reset',
                  {},
                  59,
                  'Global daily reset triggered for all players (#059)',
                )
              }
              className={btnSecondary}
            >
              Global Daily Reset (#059)
            </button>
          </div>

          <div className="flex gap-2 pt-1">
            <select
              value={spinWallet}
              onChange={(e) => setSpinWallet(e.target.value)}
              className={inputCls}
            >
              <option value="ALL">All Players</option>
              {data.players.map((p) => (
                <option key={p.walletAddress} value={p.walletAddress}>
                  {p.profile.nickname}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void onAction(
                  'roulette.grant_free_spin',
                  { walletAddress: spinWallet },
                  60,
                  'Free roulette spin granted (#060)',
                )
              }
              className={`${btnSuccess} whitespace-nowrap`}
            >
              Grant Free Spin (#060)
            </button>
          </div>

          <div className="space-y-1.5 max-h-40 overflow-y-auto pt-1">
            {data.promoCodes.map((c) => (
              <div
                key={c.code}
                className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-mono font-black text-amber-300">{c.code}</span>
                  <span className="text-slate-400 ml-2">
                    +{c.rewardAmount} {c.rewardType} ({c.usesCount}/{c.maxUses})
                  </span>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onAction('promo.toggle', { code: c.code }, 57, 'Promo toggled')}
                    className={c.isActive ? btnSuccess : btnSecondary}
                  >
                    {c.isActive ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onAction('promo.delete', { code: c.code }, 57, 'Promo deleted')}
                    className={btnDanger}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {data.promoRedemptions.length > 0 && (
            <div className="text-[11px] text-slate-400 pt-1">
              Recent redemptions (#058):{' '}
              {data.promoRedemptions
                .slice(0, 5)
                .map((r) => `${r.code} (${r.walletAddress.slice(0, 8)}...)`)
                .join(', ')}
            </div>
          )}
        </AdminCard>
      </div>

      {/* #054 #055 Roulette Tuning & Spin History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AdminCard featureId={54} title="Roulette Segment Weights & Rewards">
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {slicesDraft.map((s, idx) => (
              <div key={s.id} className="grid grid-cols-4 gap-2 items-center text-xs">
                <input
                  value={s.label}
                  onChange={(e) => {
                    const copy = [...slicesDraft];
                    copy[idx] = { ...s, label: e.target.value };
                    setSlicesDraft(copy);
                  }}
                  className={inputCls}
                />
                <select
                  value={s.rewardType}
                  onChange={(e) => {
                    const copy = [...slicesDraft];
                    copy[idx] = { ...s, rewardType: e.target.value as typeof s.rewardType };
                    setSlicesDraft(copy);
                  }}
                  className={inputCls}
                >
                  <option value="orichalcum">Orichalcum</option>
                  <option value="gems">Gems</option>
                  <option value="tickets">Tickets</option>
                </select>
                <input
                  type="number"
                  value={s.amount}
                  onChange={(e) => {
                    const copy = [...slicesDraft];
                    copy[idx] = { ...s, amount: Number(e.target.value) };
                    setSlicesDraft(copy);
                  }}
                  className={inputCls}
                />
                <input
                  type="number"
                  value={s.weight}
                  onChange={(e) => {
                    const copy = [...slicesDraft];
                    copy[idx] = { ...s, weight: Number(e.target.value) };
                    setSlicesDraft(copy);
                  }}
                  className={inputCls}
                />
              </div>
            ))}
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void onAction(
                'roulette.update_slices',
                { slices: slicesDraft },
                54,
                'Roulette weights saved (#054)',
              )
            }
            className={btnPrimary}
          >
            Save Roulette Config
          </button>
        </AdminCard>

        <AdminCard featureId={55} title="Roulette Spin & Payout Audit Log">
          <div className="max-h-60 overflow-y-auto space-y-1.5">
            {data.rouletteSpins.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No roulette spins logged yet.</p>
            ) : (
              data.rouletteSpins.slice(0, 30).map((sp) => (
                <div
                  key={sp.id}
                  className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 flex items-center justify-between text-xs"
                >
                  <span className="font-mono text-slate-300">{sp.walletAddress.slice(0, 12)}...</span>
                  <span className="font-bold text-amber-300">{sp.label}</span>
                </div>
              ))
            )}
          </div>
        </AdminCard>
      </div>
    </div>
  );
};
