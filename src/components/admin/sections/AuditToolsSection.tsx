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
import { ADMIN_FEATURES } from '../featureCatalog';

export const AuditToolsSection: React.FC<AdminSectionProps> = ({
  data,
  busy,
  onAction,
  onNotify,
  onJumpTab,
}) => {
  const [auditSearch, setAuditSearch] = useState('');
  const [featureQuery, setFeatureQuery] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [flagsDraft, setFlagsDraft] = useState(data.config.featureFlags);

  const filteredLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return data.auditLogs
      .filter(
        (l) =>
          !q ||
          l.action.toLowerCase().includes(q) ||
          l.actor.toLowerCase().includes(q) ||
          (l.target ?? '').toLowerCase().includes(q),
      )
      .slice(0, 80);
  }, [data.auditLogs, auditSearch]);

  const filteredFeatures = useMemo(() => {
    const q = featureQuery.trim().toLowerCase();
    return ADMIN_FEATURES.filter(
      (f) =>
        !q ||
        f.title.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        String(f.id).includes(q),
    );
  }, [featureQuery]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* #095 Feature Flags */}
        <AdminCard featureId={95} title="Global Feature Flags">
          <div className="space-y-2 text-xs">
            {(
              [
                ['arenaEnabled', 'PvP Arena'],
                ['rouletteEnabled', 'Daily Roulette'],
                ['exchangeEnabled', 'Orichalcum → USD Exchange'],
                ['shopEnabled', 'Slime & Operator Shop'],
                ['promoEnabled', 'Promo Code Redemption'],
              ] as const
            ).map(([key, label]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-xl bg-slate-950 border border-slate-800 px-3 py-2"
              >
                <span className="font-bold text-white">{label}</span>
                <button
                  type="button"
                  onClick={() => setFlagsDraft({ ...flagsDraft, [key]: !flagsDraft[key] })}
                  className={flagsDraft[key] ? btnSuccess : btnSecondary}
                >
                  {flagsDraft[key] ? 'ON' : 'OFF'}
                </button>
              </div>
            ))}
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void onAction(
                  'config.update',
                  { section: 'featureFlags', value: flagsDraft },
                  95,
                  'Feature flags updated (#095)',
                )
              }
              className={`${btnPrimary} w-full`}
            >
              Save Feature Flags
            </button>
          </div>
        </AdminCard>

        {/* #094 & #098 Admin Password & Config Reset */}
        <AdminCard featureId={94} title="Admin Access & System Reset (#094, #098)">
          <div className="space-y-2.5">
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New admin password (min 6 chars)..."
              className={inputCls}
            />
            <button
              type="button"
              disabled={busy || newPassword.length < 6}
              onClick={() => {
                void onAction(
                  'admin.update_password',
                  { newPassword },
                  94,
                  'Admin password updated (#094)',
                );
                setNewPassword('');
              }}
              className={`${btnPrimary} w-full`}
            >
              Update Admin Password (#094)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void onAction(
                  'config.reset_defaults',
                  {},
                  98,
                  'All configs reset to factory defaults (#098)',
                )
              }
              className={`${btnDanger} w-full`}
            >
              Reset All Configs to Defaults (#098)
            </button>
          </div>
        </AdminCard>

        {/* #096 & #097 API Latency & Client Error Logs */}
        <AdminCard featureId={96} title="API Health (#096) & Client Logs (#097)">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
              <div className="text-[10px] text-slate-400">API Requests</div>
              <div className="font-black text-sky-300">{data.apiMetrics.totalRequests}</div>
            </div>
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
              <div className="text-[10px] text-slate-400">Avg Latency</div>
              <div className="font-black text-emerald-300">{data.apiMetrics.avgLatencyMs} ms</div>
            </div>
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
              <div className="text-[10px] text-slate-400">5xx Errors</div>
              <div className="font-black text-rose-300">{data.apiMetrics.errorCount}</div>
            </div>
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
              <div className="text-[10px] text-slate-400">Uptime</div>
              <div className="font-black text-amber-300">{data.apiMetrics.uptimeSec}s</div>
            </div>
          </div>
          <div className="max-h-28 overflow-y-auto space-y-1 text-[11px]">
            {data.clientLogs.length === 0 ? (
              <div className="text-slate-500">No client logs collected (#097).</div>
            ) : (
              data.clientLogs.slice(0, 10).map((c) => (
                <div key={c.id} className="rounded bg-slate-950 px-2 py-1 text-slate-300">
                  [{c.level}] {c.source}: {c.message}
                </div>
              ))
            )}
          </div>
        </AdminCard>
      </div>

      {/* #091 - #093 Audit Logs */}
      <AdminCard
        featureId={91}
        title="Admin Audit Log Viewer (#091–#093)"
        right={
          <div className="flex flex-wrap gap-2">
            <input
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              placeholder="Filter action/actor..."
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => {
                const csv = toCsv(filteredLogs as unknown as Array<Record<string, unknown>>);
                downloadTextFile('admin-audit-logs.csv', csv, 'text/csv');
                onNotify('Audit logs exported to CSV (#092).');
              }}
              className={`${btnSecondary} flex items-center gap-1.5`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV (#092)</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void onAction('audit.clear_old', { days: 30 }, 93, 'Old audit logs cleared (#093)')
              }
              className={btnDanger}
            >
              Prune &gt;30d (#093)
            </button>
          </div>
        }
      >
        <div className="max-h-56 overflow-y-auto space-y-1.5">
          {filteredLogs.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No audit logs yet.</p>
          ) : (
            filteredLogs.map((l) => (
              <div
                key={l.id}
                className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-mono text-indigo-300 mr-2">
                    {l.featureId ? `#${String(l.featureId).padStart(3, '0')}` : '#SYS'}
                  </span>
                  <span className="font-bold text-white">{l.action}</span>
                  {l.target && <span className="text-slate-400 ml-2">→ {l.target}</span>}
                </div>
                <div className="text-[10px] text-slate-400 shrink-0">
                  {l.actor} · {l.createdAt.slice(11, 19)}
                </div>
              </div>
            ))
          )}
        </div>
      </AdminCard>

      {/* #099 Full 100-Feature Interactive Directory */}
      <AdminCard
        featureId={99}
        title={`Interactive 100-Feature Directory (${ADMIN_FEATURES.length} Features)`}
        right={
          <input
            value={featureQuery}
            onChange={(e) => setFeatureQuery(e.target.value)}
            placeholder="Search any of 100 features..."
            className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white"
          />
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-96 overflow-y-auto pr-1">
          {filteredFeatures.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onJumpTab?.(f.tab)}
              className="text-left rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-400/60 p-2.5 transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black text-indigo-300">
                  #{String(f.id).padStart(3, '0')}
                </span>
                <span className="text-[10px] uppercase text-slate-500 font-bold">{f.tab}</span>
              </div>
              <div className="text-xs font-black text-white mt-0.5">{f.title}</div>
              <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{f.description}</div>
            </button>
          ))}
        </div>
      </AdminCard>
    </div>
  );
};
