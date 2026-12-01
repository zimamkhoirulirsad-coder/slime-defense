import React, { useState } from 'react';
import { Copy, Download, Upload } from 'lucide-react';
import { downloadTextFile, fetchSqlSchema } from '../adminApi';
import {
  AdminCard,
  type AdminSectionProps,
  btnPrimary,
  btnSecondary,
  btnSuccess,
  inputCls,
} from '../AdminUi';

export const DatabaseSection: React.FC<AdminSectionProps> = ({
  data,
  busy,
  onAction,
  onNotify,
  token,
}) => {
  const [sbUrl, setSbUrl] = useState('');
  const [sbKey, setSbKey] = useState('');
  const [sqlText, setSqlText] = useState<string | null>(null);
  const [previewTable, setPreviewTable] = useState('players');
  const [previewRows, setPreviewRows] = useState<unknown[] | null>(null);
  const [integrityReport, setIntegrityReport] = useState<Record<string, unknown> | null>(null);

  const loadSql = async () => {
    const res = await fetchSqlSchema(token);
    setSqlText(res.sql);
    return res;
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* #081 Live Supabase Connection Tester */}
        <AdminCard
          featureId={81}
          title="Supabase Connection Tester & Runtime Connect"
          subtitle={`Current mode: ${data.supabaseStatus.mode} · ${data.supabaseStatus.error || 'Connected OK'}`}
        >
          <div className="space-y-2">
            <input
              value={sbUrl}
              onChange={(e) => setSbUrl(e.target.value)}
              placeholder="https://YOUR_PROJECT_REF.supabase.co (optional override)"
              className={inputCls}
            />
            <input
              type="password"
              value={sbKey}
              onChange={(e) => setSbKey(e.target.value)}
              placeholder="SUPABASE_SERVICE_ROLE_KEY (optional override)"
              className={inputCls}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void onAction(
                    'database.test_supabase',
                    { url: sbUrl || undefined, key: sbKey || undefined },
                    81,
                    'Supabase connection tested (#081)',
                  )
                }
                className={btnPrimary}
              >
                Test Connection (#081)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void onAction(
                    'database.sync_supabase',
                    {},
                    86,
                    'Local data synced to Supabase (#086)',
                  )
                }
                className={btnSuccess}
              >
                Sync Local → Supabase (#086)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void onAction('database.seed_demo', {}, 85, 'Demo data seeded (#085)')
                }
                className={btnSecondary}
              >
                Seed Sample Data (#085)
              </button>
            </div>
          </div>
        </AdminCard>

        {/* #082 #083 #087 #088 #089 Schema, Backup & Integrity */}
        <AdminCard
          featureId={82}
          title="SQL Schema, Backup & Integrity Tools (#082–#083, #087–#089)"
        >
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void loadSql()}
              className={btnPrimary}
            >
              View SQL Schema (#082)
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await loadSql();
                await navigator.clipboard.writeText(res.sql).catch(() => {});
                onNotify('SQL schema copied to clipboard (#082).');
              }}
              className={`${btnSecondary} flex items-center gap-1.5`}
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy SQL</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await loadSql();
                downloadTextFile(res.filename, res.sql, 'text/sql');
                onNotify('SQL migration file downloaded (#083).');
              }}
              className={`${btnSecondary} flex items-center gap-1.5`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .SQL (#083)</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                const res = (await onAction('database.export_backup', {}, 87)) as {
                  backup?: unknown;
                };
                if (res?.backup) {
                  downloadTextFile(
                    `slime-db-backup-${new Date().toISOString().slice(0, 10)}.json`,
                    JSON.stringify(res.backup, null, 2),
                    'application/json',
                  );
                  onNotify('Full JSON backup downloaded (#087).');
                }
              }}
              className={btnSecondary}
            >
              Export Backup JSON (#087)
            </button>
            <label className={`${btnSecondary} inline-flex items-center gap-1.5`}>
              <Upload className="w-3.5 h-3.5" />
              <span>Restore JSON (#088)</span>
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const text = await file.text();
                  const parsed = JSON.parse(text) as Record<string, unknown>;
                  await onAction('database.import_backup', { backup: parsed }, 88, 'Database restored from JSON (#088)');
                }}
              />
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                const res = (await onAction('database.integrity_check', {}, 89)) as {
                  report?: Record<string, unknown>;
                };
                if (res?.report) setIntegrityReport(res.report);
              }}
              className={btnSuccess}
            >
              Integrity Check (#089)
            </button>
          </div>

          {integrityReport && (
            <pre className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-[11px] text-emerald-300 overflow-x-auto">
              {JSON.stringify(integrityReport, null, 2)}
            </pre>
          )}
        </AdminCard>
      </div>

      {sqlText && (
        <AdminCard
          featureId={82}
          title="supabase/migrations/001_initial_schema.sql"
          right={
            <button type="button" onClick={() => setSqlText(null)} className={btnSecondary}>
              Hide SQL
            </button>
          }
        >
          <pre className="max-h-72 overflow-auto rounded-xl bg-slate-950 border border-slate-800 p-3 text-[11px] font-mono text-sky-200">
            {sqlText}
          </pre>
        </AdminCard>
      )}

      {/* #084 21-Table Row Inspector & #090 Safe Previewer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AdminCard featureId={84} title="21-Table Row Count Inspector">
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800">
                  <th className="py-1.5">Table</th>
                  <th className="py-1.5">Local Rows</th>
                  <th className="py-1.5">Supabase Rows</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data.tableHealth.map((t) => (
                  <tr key={t.table}>
                    <td className="py-1.5 font-mono text-white">{t.table}</td>
                    <td className="py-1.5 tabular-nums text-sky-300">{t.localCount}</td>
                    <td className="py-1.5 tabular-nums text-emerald-300">
                      {t.supabaseCount === null ? '—' : t.supabaseCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AdminCard>

        <AdminCard
          featureId={90}
          title="Safe Table Row Previewer (Read-Only)"
          right={
            <div className="flex gap-2">
              <select
                value={previewTable}
                onChange={(e) => setPreviewTable(e.target.value)}
                className="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
              >
                {data.tableHealth.map((t) => (
                  <option key={t.table} value={t.table}>
                    {t.table}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const res = (await onAction('database.preview_table', { table: previewTable, limit: 20 }, 90)) as {
                    rows?: unknown[];
                  };
                  if (res?.rows) setPreviewRows(res.rows);
                }}
                className={btnPrimary}
              >
                Preview
              </button>
            </div>
          }
        >
          <pre className="max-h-72 overflow-auto rounded-xl bg-slate-950 border border-slate-800 p-3 text-[11px] font-mono text-slate-200">
            {previewRows
              ? JSON.stringify(previewRows, null, 2)
              : 'Pilih tabel lalu klik Preview untuk menginspeksi isi baris.'}
          </pre>
        </AdminCard>
      </div>
    </div>
  );
};
