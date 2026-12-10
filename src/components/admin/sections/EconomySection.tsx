import React, { useMemo, useState } from 'react';
import { Download } from '../../PixelIcons';
import { downloadTextFile, toCsv } from '../adminApi';
import {
  AdminCard,
  type AdminSectionProps,
  btnDanger,
  btnPrimary,
  btnSecondary,
  btnSuccess,
  inputCls,
} from '../AdminUi';

export const EconomySection: React.FC<AdminSectionProps> = ({
  data,
  busy,
  onAction,
  onNotify,
}) => {
  const [wdFilter, setWdFilter] = useState<'ALL' | 'Queued — Friday batch' | 'Processing' | 'Paid' | 'Rejected'>('ALL');
  const [txHashDraft, setTxHashDraft] = useState<Record<string, string>>({});
  const [econDraft, setEconDraft] = useState(data.config.economy);
  const [ledgerFilter, setLedgerFilter] = useState('');

  const filteredWithdrawals = useMemo(
    () =>
      data.withdrawals.filter((w) => wdFilter === 'ALL' || w.status === wdFilter),
    [data.withdrawals, wdFilter],
  );

  const filteredLedger = useMemo(() => {
    const q = ledgerFilter.trim().toLowerCase();
    return data.economyTransactions
      .filter(
        (t) =>
          !q ||
          t.walletAddress.toLowerCase().includes(q) ||
          t.currency.toLowerCase().includes(q) ||
          t.txType.toLowerCase().includes(q),
      )
      .slice(0, 60);
  }, [data.economyTransactions, ledgerFilter]);

  const handleExportCsv = () => {
    const csv = toCsv(
      filteredWithdrawals.map((w) => ({
        id: w.id,
        walletAddress: w.walletAddress,
        oriAmount: w.oriAmount,
        grossUsd: w.grossUsd,
        feeUsd: w.feeUsd,
        netUsd: w.netUsd,
        status: w.status,
        txHash: w.txHash ?? '',
        createdAtDate: w.createdAtDate,
      })),
    );
    downloadTextFile(
      `friday-payout-batch-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv',
    );
    onNotify('Withdrawal batch exported to CSV (#040).');
  };

  return (
    <div className="space-y-4">
      {/* #031 - #035 & #040 Withdrawal Queue */}
      <AdminCard
        featureId={31}
        title="Withdrawal Payout Queue (#031–#035, #040)"
        subtitle="Approve, process, reject with refund, batch approve, or export Friday payout CSV"
        right={
          <div className="flex flex-wrap gap-2">
            <select
              value={wdFilter}
              onChange={(e) => setWdFilter(e.target.value as typeof wdFilter)}
              className="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="Queued — Friday batch">Queued</option>
              <option value="Processing">Processing</option>
              <option value="Paid">Paid</option>
              <option value="Rejected">Rejected</option>
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void onAction('withdrawal.batch_approve', {}, 35, 'Batch approved queued withdrawals (#035)')
              }
              className={btnSuccess}
            >
              Batch Approve (#035)
            </button>
            <button type="button" onClick={handleExportCsv} className={`${btnSecondary} flex items-center gap-1.5`}>
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV (#040)</span>
            </button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800">
                <th className="py-2 pr-3">ID / Date</th>
                <th className="py-2 pr-3">Wallet</th>
                <th className="py-2 pr-3">Ori / Net USD</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">TX Hash</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredWithdrawals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    No withdrawal requests match filter.
                  </td>
                </tr>
              ) : (
                filteredWithdrawals.map((w) => (
                  <tr key={w.id}>
                    <td className="py-2 pr-3">
                      <div className="font-mono text-[11px] text-white">{w.id}</div>
                      <div className="text-[10px] text-slate-400">{w.createdAtDate}</div>
                    </td>
                    <td className="py-2 pr-3 font-mono text-[11px] text-slate-300">
                      {w.walletAddress.slice(0, 10)}...{w.walletAddress.slice(-4)}
                    </td>
                    <td className="py-2 pr-3 tabular-nums">
                      <span className="text-purple-300 font-bold">{w.oriAmount.toLocaleString()} ORI</span>
                      <div className="text-[10px] text-emerald-300 font-black">
                        ${w.netUsd.toFixed(2)} net (fee ${w.feeUsd.toFixed(2)})
                      </div>
                    </td>
                    <td className="py-2 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                          w.status === 'Paid'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : w.status === 'Rejected'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {w.status}
                      </span>
                    </td>
                    <td className="py-2 pr-3">
                      <input
                        value={txHashDraft[w.id] ?? w.txHash ?? ''}
                        onChange={(e) => setTxHashDraft({ ...txHashDraft, [w.id]: e.target.value })}
                        placeholder="0x tx hash..."
                        className="w-36 rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] text-white"
                      />
                    </td>
                    <td className="py-2 text-right space-x-1 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void onAction(
                            'withdrawal.update_status',
                            { id: w.id, status: 'Processing' },
                            33,
                            'Marked as Processing (#033)',
                          )
                        }
                        className={btnSecondary}
                      >
                        Process (#033)
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void onAction(
                            'withdrawal.update_status',
                            { id: w.id, status: 'Paid', txHash: txHashDraft[w.id] || `0x${Date.now().toString(16)}` },
                            32,
                            'Marked as Paid (#032)',
                          )
                        }
                        className={btnSuccess}
                      >
                        Pay (#032)
                      </button>
                      <button
                        type="button"
                        disabled={busy || w.status === 'Rejected'}
                        onClick={() =>
                          void onAction(
                            'withdrawal.update_status',
                            { id: w.id, status: 'Rejected', reviewNote: 'Rejected & refunded' },
                            34,
                            'Rejected & refunded to player (#034)',
                          )
                        }
                        className={btnDanger}
                      >
                        Reject (#034)
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AdminCard>

      {/* #036 - #038 Economy Parameters */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AdminCard
          featureId={36}
          title="Economy Conversion, Fees & Operator Costs (#036–#038)"
        >
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">ORI per $1 USD (#036)</span>
              <input
                type="number"
                value={econDraft.oriPerUsd}
                onChange={(e) => setEconDraft({ ...econDraft, oriPerUsd: Number(e.target.value) })}
                className={inputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Min Withdraw USD (#036)</span>
              <input
                type="number"
                value={econDraft.minWithdrawUsd}
                onChange={(e) =>
                  setEconDraft({ ...econDraft, minWithdrawUsd: Number(e.target.value) })
                }
                className={inputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Withdraw Fee Rate 0..1 (#037)</span>
              <input
                type="number"
                step="0.01"
                value={econDraft.withdrawFeeRate}
                onChange={(e) =>
                  setEconDraft({ ...econDraft, withdrawFeeRate: Number(e.target.value) })
                }
                className={inputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">SlimePass Price USD (#037)</span>
              <input
                type="number"
                step="0.5"
                value={econDraft.earnerPassPriceUsd}
                onChange={(e) =>
                  setEconDraft({ ...econDraft, earnerPassPriceUsd: Number(e.target.value) })
                }
                className={inputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Operator Buff Ori Cost (#038)</span>
              <input
                type="number"
                value={econDraft.operatorBuffCostOri}
                onChange={(e) =>
                  setEconDraft({ ...econDraft, operatorBuffCostOri: Number(e.target.value) })
                }
                className={inputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Operator Ticket Ori Cost (#038)</span>
              <input
                type="number"
                value={econDraft.operatorTicketCostOri}
                onChange={(e) =>
                  setEconDraft({ ...econDraft, operatorTicketCostOri: Number(e.target.value) })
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
                'config.update',
                { section: 'economy', value: econDraft },
                36,
                'Economy configuration saved (#036–#038)',
              )
            }
            className={btnPrimary}
          >
            Save Economy Config
          </button>
        </AdminCard>

        {/* #039 Global Economy Ledger */}
        <AdminCard
          featureId={39}
          title="Global Economy Transactions Ledger"
          right={
            <input
              value={ledgerFilter}
              onChange={(e) => setLedgerFilter(e.target.value)}
              placeholder="Filter wallet/type..."
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white"
            />
          }
        >
          <div className="max-h-64 overflow-y-auto space-y-1.5">
            {filteredLedger.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No economy transactions yet.</p>
            ) : (
              filteredLedger.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">
                      {t.txType} · <span className="font-mono text-slate-400">{t.walletAddress.slice(0, 10)}...</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">{t.note}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={t.delta >= 0 ? 'font-black text-emerald-300' : 'font-black text-rose-300'}>
                      {t.delta >= 0 ? `+${t.delta}` : t.delta} {t.currency}
                    </div>
                    <div className="text-[10px] text-slate-500">bal {t.balanceAfter}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </AdminCard>
      </div>
    </div>
  );
};
