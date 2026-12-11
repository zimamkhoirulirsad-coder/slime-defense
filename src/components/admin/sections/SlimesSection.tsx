import React, { useMemo, useState } from 'react';
import type { SlimeAdminEntry } from '../../../game/adminTypes';
import type { RarityTier } from '../../../game/types';
import {
  AdminCard,
  type AdminSectionProps,
  btnDanger,
  btnPrimary,
  btnSecondary,
  btnSuccess,
  inputCls,
} from '../AdminUi';

export const SlimesSection: React.FC<AdminSectionProps> = ({ data, busy, onAction }) => {
  const [search, setSearch] = useState('');
  const [elementFilter, setElementFilter] = useState('ALL');
  const [bulkElement, setBulkElement] = useState('ALL');
  const [bulkAtkPct, setBulkAtkPct] = useState('10');
  const [bulkSpdPct, setBulkSpdPct] = useState('0');
  const [targetWallet, setTargetWallet] = useState(data.players[0]?.walletAddress ?? '');
  const [grantSlimeId, setGrantSlimeId] = useState(data.slimes[0]?.id ?? 'ember_pup');
  const [editing, setEditing] = useState<SlimeAdminEntry | null>(null);
  const [prices, setPrices] = useState<Record<RarityTier, number>>(
    data.config.economy.rarityGemPrices,
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.slimes.filter((s) => {
      if (elementFilter !== 'ALL' && s.element !== elementFilter) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
    });
  }, [data.slimes, search, elementFilter]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* #028 Bulk Multiplier */}
        <AdminCard featureId={28} title="Bulk Stat Scaling (%)" subtitle="Scale ATK & SPD per element">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={bulkElement}
              onChange={(e) => setBulkElement(e.target.value)}
              className={inputCls}
            >
              <option value="ALL">All Elements</option>
              <option value="Fire">Fire</option>
              <option value="Ice">Ice</option>
              <option value="Lightning">Lightning</option>
              <option value="Nature">Nature</option>
              <option value="Earth">Earth</option>
              <option value="Arcane">Arcane</option>
            </select>
            <input
              type="number"
              value={bulkAtkPct}
              onChange={(e) => setBulkAtkPct(e.target.value)}
              placeholder="ATK %"
              className={inputCls}
            />
            <input
              type="number"
              value={bulkSpdPct}
              onChange={(e) => setBulkSpdPct(e.target.value)}
              placeholder="SPD %"
              className={inputCls}
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void onAction(
                  'slime.bulk_scale',
                  { element: bulkElement, atkPct: Number(bulkAtkPct), spdPct: Number(bulkSpdPct) },
                  28,
                  'Bulk slime stats scaled',
                )
              }
              className={btnPrimary}
            >
              Apply Scale
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void onAction('slime.reset_defaults', {}, 30, 'Slime catalog reset to defaults (#030)')
              }
              className={btnDanger}
            >
              Reset Defaults (#030)
            </button>
          </div>
        </AdminCard>

        {/* #026 #027 Grant / Revoke Slime */}
        <AdminCard
          featureId={26}
          title="Grant / Revoke Slime (#026–#027)"
          subtitle="Assign or remove slime units on a player account"
        >
          <div className="space-y-2">
            <select
              value={targetWallet}
              onChange={(e) => setTargetWallet(e.target.value)}
              className={inputCls}
            >
              {data.players.map((p) => (
                <option key={p.walletAddress} value={p.walletAddress}>
                  {p.profile.nickname} ({p.walletAddress.slice(0, 8)}...)
                </option>
              ))}
            </select>
            <select
              value={grantSlimeId}
              onChange={(e) => setGrantSlimeId(e.target.value)}
              className={inputCls}
            >
              {data.slimes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.rarity} · {s.element})
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy || !targetWallet}
                onClick={() =>
                  void onAction(
                    'player.grant_slime',
                    { walletAddress: targetWallet, slimeId: grantSlimeId },
                    26,
                    'Slime granted to player',
                  )
                }
                className={`${btnSuccess} flex-1`}
              >
                Grant (#026)
              </button>
              <button
                type="button"
                disabled={busy || !targetWallet}
                onClick={() =>
                  void onAction(
                    'player.revoke_slime',
                    { walletAddress: targetWallet, slimeId: grantSlimeId },
                    27,
                    'Slime revoked from player',
                  )
                }
                className={`${btnDanger} flex-1`}
              >
                Revoke (#027)
              </button>
            </div>
          </div>
        </AdminCard>

        {/* #029 Rarity Gem Prices */}
        <AdminCard featureId={29} title="Shop Gem Prices by Rarity">
          <div className="grid grid-cols-2 gap-2">
            {(['Common', 'Rare', 'Epic', 'Legendary'] as RarityTier[]).map((r) => (
              <label key={r} className="space-y-1">
                <span className="text-[10px] text-slate-400">{r}</span>
                <input
                  type="number"
                  value={prices[r]}
                  onChange={(e) => setPrices({ ...prices, [r]: Number(e.target.value) })}
                  className={inputCls}
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void onAction(
                'config.update',
                { section: 'economy', value: { rarityGemPrices: prices } },
                29,
                'Shop Gem prices updated',
              )
            }
            className={btnPrimary}
          >
            Save Shop Prices
          </button>
        </AdminCard>
      </div>

      {/* #021 Catalog Table & #022-#025 Live Editor */}
      <AdminCard
        featureId={21}
        title="Slime Catalog & Stat Tuning (#021–#025)"
        subtitle="Click Edit on any slime to tune ATK, SPD, Crit, Range, Element Bonus, & Status Effects"
        right={
          <div className="flex gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search slime..."
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white"
            />
            <select
              value={elementFilter}
              onChange={(e) => setElementFilter(e.target.value)}
              className="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
            >
              <option value="ALL">All Elements</option>
              <option value="Fire">Fire</option>
              <option value="Ice">Ice</option>
              <option value="Lightning">Lightning</option>
              <option value="Nature">Nature</option>
              <option value="Earth">Earth</option>
              <option value="Arcane">Arcane</option>
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800">
                <th className="py-2 pr-3">Slime</th>
                <th className="py-2 pr-3">Element / Rarity</th>
                <th className="py-2 pr-3">ATK / SPD</th>
                <th className="py-2 pr-3">Crit / Range</th>
                <th className="py-2 pr-3">Effect</th>
                <th className="py-2 pr-3">Price</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-950/60">
                  <td className="py-2 pr-3 font-black text-white">
                    {s.name}
                    <div className="text-[10px] font-normal text-slate-400">{s.id}</div>
                  </td>
                  <td className="py-2 pr-3 text-slate-300">
                    {s.element} · {s.rarity}
                  </td>
                  <td className="py-2 pr-3 tabular-nums">
                    {s.baseAtk} ATK · {s.baseSpd}/s
                  </td>
                  <td className="py-2 pr-3 tabular-nums">
                    {s.critChance}% ({s.critDamage}%) · {s.rangeTiles}t
                  </td>
                  <td className="py-2 pr-3 text-slate-300">
                    {s.effectType} ({s.effectBaseChancePct}%, {s.effectBaseDurationSec}s)
                  </td>
                  <td className="py-2 pr-3 font-bold text-sky-300">{s.gemPrice} Gems</td>
                  <td className="py-2 text-right">
                    <button
                      type="button"
                      onClick={() => setEditing({ ...s })}
                      className={btnSecondary}
                    >
                      Tune Stats
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {editing && (
          <div className="mt-3 rounded-2xl bg-slate-950 border border-indigo-500/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-black text-sm text-indigo-200">
                Tuning: {editing.name} ({editing.id}) — Features #022–#025
              </div>
              <button type="button" onClick={() => setEditing(null)} className={btnSecondary}>
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              {(
                [
                  ['baseAtk', 'Base ATK (#022)'],
                  ['baseSpd', 'Base SPD (#022)'],
                  ['critChance', 'Crit % (#023)'],
                  ['critDamage', 'Crit DMG % (#023)'],
                  ['rangeTiles', 'Range Tiles (#023)'],
                  ['elementBonusPct', 'Element Bonus % (#024)'],
                  ['projectileSpeed', 'Proj Speed (#024)'],
                  ['effectBaseChancePct', 'Effect Chance % (#025)'],
                  ['effectBaseDurationSec', 'Effect Duration s (#025)'],
                  ['effectBaseTargets', 'Chain Targets (#025)'],
                  ['gemPrice', 'Shop Gem Price'],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className="space-y-1">
                  <span className="text-[10px] text-slate-400">{label}</span>
                  <input
                    type="number"
                    step="0.05"
                    value={editing[field]}
                    onChange={(e) =>
                      setEditing({ ...editing, [field]: Number(e.target.value) })
                    }
                    className={inputCls}
                  />
                </label>
              ))}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                void onAction('slime.update', editing as unknown as Record<string, unknown>, 22, `Updated ${editing.name}`);
                setEditing(null);
              }}
              className={btnPrimary}
            >
              Save Slime Parameters
            </button>
          </div>
        )}
      </AdminCard>
    </div>
  );
};
