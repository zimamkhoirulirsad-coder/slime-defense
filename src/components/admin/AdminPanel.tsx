import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Coins,
  Database,
  Gift,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Users,
  Wallet,
  Wrench,
  X,
} from '../PixelIcons';
import type { AdminBootstrapPayload } from '../../game/adminTypes';
import { discoverInjectedWallets, signInWithInjectedWallet } from '../../game/walletClient';
import {
  adminLogin,
  adminLogout,
  fetchAdminBootstrap,
  getStoredAdminToken,
  runAdminAction,
  setStoredAdminToken,
} from './adminApi';
import { ADMIN_FEATURES, ADMIN_TABS, type AdminTabId } from './featureCatalog';
import { AuditToolsSection } from './sections/AuditToolsSection';
import { BattleArenaSection } from './sections/BattleArenaSection';
import { DatabaseSection } from './sections/DatabaseSection';
import { EconomySection } from './sections/EconomySection';
import { LiveOpsMailSection } from './sections/LiveOpsMailSection';
import { OverviewSection } from './sections/OverviewSection';
import { PlayersSection } from './sections/PlayersSection';
import { QuestsPromoSection } from './sections/QuestsPromoSection';
import { ReferralsSection } from './sections/ReferralsSection';
import { SecuritySection } from './sections/SecuritySection';
import { SlimesSection } from './sections/SlimesSection';

const TAB_ICON: Record<AdminTabId, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  players: Users,
  referrals: Gift,
  slimes: Sparkles,
  economy: Coins,
  battle: Swords,
  quests: Gift,
  liveops: Mail,
  security: Lock,
  database: Database,
  audit: Wrench,
};

export const AdminPanel: React.FC<{
  walletToken?: string | null;
  onExitAdmin: () => void;
}> = ({ walletToken, onExitAdmin }) => {
  const [token, setToken] = useState<string | null>(() => getStoredAdminToken());
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [data, setData] = useState<AdminBootstrapPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const [compact, setCompact] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [toast, setToast] = useState<{ msg: string; tone: 'ok' | 'err' } | null>(null);

  const notify = useCallback((msg: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ msg, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Ctrl+K Command Palette (#100)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const refresh = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const boot = await fetchAdminBootstrap(token);
      setData(boot);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Session expired';
      setStoredAdminToken(null);
      setToken(null);
      setAuthError(message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) void refresh();
  }, [token, refresh]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoggingIn(true);
    try {
      const res = await adminLogin({ password });
      setToken(res.token);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleWalletAdminLogin = async () => {
    setAuthError(null);
    setLoggingIn(true);
    try {
      let activeWalletToken = walletToken;
      if (!activeWalletToken) {
        const wallets = await discoverInjectedWallets(120);
        if (wallets.length === 0) {
          throw new Error('No Web3 wallet detected (MetaMask / Rabby / OKX).');
        }
        const auth = await signInWithInjectedWallet(wallets[0]);
        activeWalletToken = auth.token;
      }
      const res = await adminLogin({ walletToken: activeWalletToken });
      setToken(res.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Wallet is not authorized as admin.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleAction = useCallback(
    async (
      action: string,
      payload: Record<string, unknown> = {},
      featureId?: number,
      successMsg?: string,
    ) => {
      if (!token) return null;
      setBusy(true);
      try {
        const result = await runAdminAction(token, action, payload, featureId);
        await refresh();
        if (successMsg) notify(successMsg, 'ok');
        return result;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Action failed', 'err');
        return null;
      } finally {
        setBusy(false);
      }
    },
    [token, refresh, notify],
  );

  const cmdMatches = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    return ADMIN_FEATURES.filter(
      (f) =>
        !q ||
        f.title.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        String(f.id).includes(q),
    ).slice(0, 15);
  }, [cmdQuery]);

  if (!token) {
    return (
      <div className="min-h-screen bg-[#070b1d] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-indigo-500/35 p-6 shadow-2xl space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-400/50 flex items-center justify-center">
                <Shield className="w-5 h-5 text-indigo-300" />
              </div>
              <div>
                <h1 className="font-display text-lg font-bold">Slime Defense Admin</h1>
                <p className="text-[11px] text-slate-400">Authorized Access Only</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onExitAdmin}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Game</span>
            </button>
          </div>

          {authError && (
            <div className="rounded-xl bg-rose-950/80 border border-rose-500/50 px-3 py-2 text-xs text-rose-200 font-bold">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3">
            <label className="block space-y-1">
              <span className="text-xs font-bold text-slate-300">Admin Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                autoComplete="current-password"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-400"
                autoFocus
              />
            </label>
            <button
              type="submit"
              disabled={loggingIn || !password}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-black text-white cursor-pointer disabled:opacity-50"
            >
              {loggingIn ? 'Signing in...' : 'Unlock Admin Panel'}
            </button>
          </form>

          <button
            type="button"
            disabled={loggingIn}
            onClick={() => void handleWalletAdminLogin()}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-sky-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Wallet className="w-4 h-4 shrink-0" />
            <span>Sign In with Admin Wallet</span>
          </button>
        </div>
      </div>
    );
  }

  const sectionProps = data
    ? {
        data,
        busy,
        onAction: handleAction,
        onRefresh: refresh,
        onNotify: notify,
        onJumpTab: (tab: string) => setActiveTab(tab as AdminTabId),
        token,
        compact,
      }
    : null;

  return (
    <div className={`min-h-screen bg-[#060a17] text-slate-100 font-sans flex flex-col lg:flex-row ${compact ? 'text-xs' : ''}`}>
      {/* Clean Sidebar */}
      <aside className="lg:w-64 bg-slate-950/95 border-b lg:border-b-0 lg:border-r border-slate-800/80 p-3.5 sm:p-4 flex flex-col gap-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/25 border border-indigo-400/40 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4 text-indigo-300" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate">Slime Admin</div>
              <div className="text-[11px] text-slate-400 truncate">Operations Console</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onExitAdmin}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer shrink-0"
            >
              ← Game
            </button>
            <button
              type="button"
              onClick={() => {
                void adminLogout(token);
                setToken(null);
                setData(null);
              }}
              aria-label="Logout"
              className="lg:hidden px-2.5 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900/70 border border-rose-500/40 text-xs font-semibold text-rose-200 flex items-center gap-1 cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCmdOpen(true)}
          className="w-full rounded-xl bg-slate-900/90 border border-slate-800 hover:border-indigo-500/60 px-3 py-2 flex items-center justify-between text-xs text-slate-400 cursor-pointer transition"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span>Quick jump...</span>
          </span>
          <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">Ctrl+K</kbd>
        </button>

        <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0 -mx-1 px-1">
          {ADMIN_TABS.map((t) => {
            const active = activeTab === t.id;
            const Icon = TAB_ICON[t.id] ?? Activity;
            const badgeCount =
              t.id === 'players'
                ? data?.players.length ?? 0
                : t.id === 'referrals'
                  ? data?.referralRedemptions?.length ?? 0
                  : t.id === 'economy'
                    ? (data?.withdrawals ?? []).filter((w) => w.status === 'Queued').length
                    : t.id === 'security'
                      ? (data?.securityAlerts ?? []).filter((a) => !a.resolved).length
                      : 0;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center justify-between gap-2 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                  <span className="truncate">{t.label}</span>
                </span>
                {badgeCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-black tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : t.id === 'economy' || t.id === 'security'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto hidden lg:block space-y-2.5 pt-3 border-t border-slate-800/80">
          <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3 text-xs space-y-1">
            <div className="flex items-center gap-2 font-semibold">
              <span
                className={`w-2 h-2 rounded-full ${
                  data?.supabaseStatus.connected ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <span className="text-slate-200">
                {data?.supabaseStatus.connected ? 'Supabase Online' : 'Local Fallback'}
              </span>
            </div>
            {data?.supabaseStatus.urlMasked && (
              <div className="text-[11px] text-slate-400 truncate font-mono">
                {data.supabaseStatus.urlMasked}
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCompact((v) => !v)}
              className="flex-1 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{compact ? 'Normal' : 'Compact'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                void adminLogout(token);
                setToken(null);
                setData(null);
              }}
              className="flex-1 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/40 text-xs font-semibold text-rose-200 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden">
        <div className="max-w-7xl mx-auto p-3 sm:p-5 lg:p-6 space-y-4 sm:space-y-5">
          <header className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 pb-3.5 sm:pb-4 border-b border-slate-800/80">
            <div className="min-w-0">
              <div className="lg:hidden flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 mb-0.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    data?.supabaseStatus.connected ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span>{data?.supabaseStatus.connected ? 'Supabase Online' : 'Local Fallback'}</span>
              </div>
              <h1 className="text-lg sm:text-2xl font-bold text-white tracking-tight truncate">
                {ADMIN_TABS.find((t) => t.id === activeTab)?.label}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Slime Defense LiveOps &amp; Player Management
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold ${
                  data?.supabaseStatus.connected
                    ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                    : 'bg-amber-950/50 border-amber-500/40 text-amber-200'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>{data?.supabaseStatus.connected ? 'Supabase' : 'Local'}</span>
              </span>
              <button
                type="button"
                disabled={loading}
                onClick={() => void refresh()}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  void adminLogout(token);
                  setToken(null);
                  setData(null);
                }}
                className="lg:hidden px-3 py-1.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs font-semibold text-rose-200 flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </header>

          {!sectionProps ? (
            <div className="py-20 text-center text-sm text-slate-400">Loading admin console...</div>
          ) : (
            <>
              {activeTab === 'overview' && <OverviewSection {...sectionProps} />}
              {activeTab === 'players' && <PlayersSection {...sectionProps} />}
              {activeTab === 'referrals' && <ReferralsSection {...sectionProps} />}
              {activeTab === 'slimes' && <SlimesSection {...sectionProps} />}
              {activeTab === 'economy' && <EconomySection {...sectionProps} />}
              {activeTab === 'battle' && <BattleArenaSection {...sectionProps} />}
              {activeTab === 'quests' && <QuestsPromoSection {...sectionProps} />}
              {activeTab === 'liveops' && <LiveOpsMailSection {...sectionProps} />}
              {activeTab === 'security' && <SecuritySection {...sectionProps} />}
              {activeTab === 'database' && <DatabaseSection {...sectionProps} />}
              {activeTab === 'audit' && <AuditToolsSection {...sectionProps} />}
            </>
          )}
        </div>
      </main>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-4 right-4 z-50 rounded-2xl px-4 py-2.5 text-xs font-black shadow-2xl flex items-center gap-2 border ${
            toast.tone === 'err'
              ? 'bg-rose-950 border-rose-500 text-rose-100'
              : 'bg-emerald-950 border-emerald-500 text-emerald-100'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Ctrl+K Command Palette (#100) */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center p-4 pt-20">
          <div className="w-full max-w-xl rounded-2xl bg-slate-900 border border-indigo-500/50 shadow-2xl overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-800">
              <Search className="w-4 h-4 text-indigo-300" />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to any of 100 features (e.g. supabase, withdraw, ban, 082)..."
                className="flex-1 bg-transparent text-sm text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/80">
              {cmdMatches.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(f.tab);
                    setCmdOpen(false);
                  }}
                  className="w-full text-left px-4 py-2.5 hover:bg-slate-800/80 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-black text-white">
                      <span className="text-indigo-300 mr-2">#{String(f.id).padStart(3, '0')}</span>
                      {f.title}
                    </div>
                    <div className="text-[11px] text-slate-400">{f.description}</div>
                  </div>
                  <span className="text-[10px] uppercase font-bold text-slate-500">{f.tab}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
