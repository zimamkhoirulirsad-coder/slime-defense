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

export const FeatureBadge: React.FC<{ id: number; label?: string }> = () => null;

export const AdminCard: React.FC<{
  title: string;
  featureId?: number;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, right, children, className = '' }) => (
  <section
    className={`rounded-2xl bg-slate-900/80 border border-slate-800/90 p-3.5 sm:p-5 space-y-3.5 sm:space-y-4 shadow-sm min-w-0 ${className}`}
  >
    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-800/80">
      <div className="min-w-0">
        <h3 className="text-sm sm:text-base font-bold text-slate-100 tracking-tight">{title}</h3>
        {subtitle && <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{subtitle}</p>}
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
}> = ({ label, value, hint, accent = 'text-white' }) => (
  <div className="rounded-2xl bg-slate-900/85 border border-slate-800/90 p-3 sm:p-4 space-y-1 sm:space-y-1.5 shadow-sm min-w-0">
    <div className="text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase tracking-wider truncate">{label}</div>
    <div className={`text-xl sm:text-2xl font-bold tabular-nums tracking-tight ${accent}`}>{value}</div>
    {hint && <div className="text-[11px] sm:text-xs text-slate-400">{hint}</div>}
  </div>
);

export const inputCls =
  'w-full rounded-xl bg-slate-950/90 border border-slate-700/80 px-3.5 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400/40';

export const btnPrimary =
  'px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm';

export const btnSecondary =
  'px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

export const btnDanger =
  'px-3.5 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-xs font-semibold text-white transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

export const btnSuccess =
  'px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
