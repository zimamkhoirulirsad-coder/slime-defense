import React from 'react';
import type { AdminBootstrapPayload } from '../../game/adminTypes';

export interface AdminSectionProps {
  data: AdminBootstrapPayload;
  busy: boolean;
  onAction: (
    action: string,
    payload?: Record<string, unknown>,
    featureId?: number,
    successMsg?: string,
  ) => Promise<unknown>;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'ok' | 'err') => void;
  onJumpTab?: (tab: string) => void;
  token: string;
  compact?: boolean;
}

export const FeatureBadge: React.FC<{ id: number; label?: string }> = ({ id, label }) => (
  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/20 border border-indigo-400/35 text-[10px] font-black text-indigo-200 tracking-wide">
    #{String(id).padStart(3, '0')}
    {label ? <span className="text-slate-300 font-bold">· {label}</span> : null}
  </span>
);

export const AdminCard: React.FC<{
  title: string;
  featureId?: number;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ title, featureId, subtitle, right, children, className = '' }) => (
  <section
    className={`rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-3 shadow-lg ${className}`}
  >
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <div className="flex items-center gap-2 flex-wrap">
          {featureId !== undefined && <FeatureBadge id={featureId} />}
          <h3 className="text-sm font-black text-white">{title}</h3>
        </div>
        {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {right}
    </div>
    {children}
  </section>
);

export const KpiBox: React.FC<{
  featureId: number;
  label: string;
  value: string | number;
  hint?: string;
  accent?: string;
}> = ({ featureId, label, value, hint, accent = 'text-white' }) => (
  <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-3.5 space-y-1.5">
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{label}</span>
      <FeatureBadge id={featureId} />
    </div>
    <div className={`text-2xl font-black tabular-nums ${accent}`}>{value}</div>
    {hint && <div className="text-[11px] text-slate-400">{hint}</div>}
  </div>
);

export const inputCls =
  'w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400';

export const btnPrimary =
  'px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-black text-white transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

export const btnSecondary =
  'px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

export const btnDanger =
  'px-3 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-xs font-black text-white transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

export const btnSuccess =
  'px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-black text-white transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
