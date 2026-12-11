import React, { useState } from 'react';
import {
  AdminCard,
  type AdminSectionProps,
  btnDanger,
  btnPrimary,
  btnSecondary,
  btnSuccess,
  inputCls,
} from '../AdminUi';

export const SecuritySection: React.FC<AdminSectionProps> = ({ data, busy, onAction }) => {
  const [blackAddr, setBlackAddr] = useState('');
  const [blackReason, setBlackReason] = useState('Abuse / Exploit');
  const [adminAddr, setAdminAddr] = useState('');
  const [adminLabel, setAdminLabel] = useState('Moderator');
  const [adminRole, setAdminRole] = useState<'superadmin' | 'admin' | 'moderator' | 'analyst'>('admin');
  const [secDraft, setSecDraft] = useState(data.config.security);

  return (
    <div className="space-y-4">
      {/* #071 - #073 Active Sessions */}
      <AdminCard
        featureId={71}
        title={`Active Wallet Sessions (${data.activeSessions.length}) (#071–#073)`}
        right={
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void onAction(
                  'security.rotate_secret',
                  {},
                  78,
                  'Server signing secret rotated — all sessions invalidated (#078)',
                )
              }
              className={btnSecondary}
            >
              Rotate Secret (#078)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void onAction(
                  'security.revoke_all_sessions',
                  {},
                  73,
                  'All active sessions revoked (#073)',
                )
              }
              className={btnDanger}
            >
              Revoke All Sessions (#073)
            </button>
          </div>
        }
      >
        {data.activeSessions.length === 0 ? (
          <p className="text-xs text-slate-400">No active wallet sessions currently in memory.</p>
        ) : (
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {data.activeSessions.map((s) => (
              <div
                key={s.jti}
                className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-mono text-white">{s.address}</span>
                  <span className="text-slate-400 ml-2">
                    ({s.providerName} · Chain #{s.chainId})
                  </span>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void onAction(
                      'security.revoke_session',
                      { jti: s.jti },
                      72,
                      'Session kicked (#072)',
                    )
                  }
                  className={btnDanger}
                >
                  Kick (#072)
                </button>
              </div>
            ))}
          </div>
        )}
      </AdminCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* #074 - #075 Security Alerts */}
        <AdminCard featureId={74} title="Security & Anti-Cheat Alerts (#074–#075)">
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {data.securityAlerts.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No security alerts recorded.</p>
            ) : (
              data.securityAlerts.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl bg-slate-950 border border-slate-800 p-2.5 flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase ${
                          a.resolved
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {a.resolved ? 'Resolved' : a.severity}
                      </span>
                      <span className="font-bold text-white">{a.category}</span>
                    </div>
                    <p className="text-slate-300 mt-1">{a.message}</p>
                    {a.walletAddress && (
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5">{a.walletAddress}</div>
                    )}
                  </div>
                  {!a.resolved && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void onAction(
                          'security.resolve_alert',
                          { id: a.id, note: 'Reviewed and resolved' },
                          75,
                          'Security alert resolved (#075)',
                        )
                      }
                      className={btnSuccess}
                    >
                      Resolve (#075)
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </AdminCard>

        {/* #076 Wallet Blacklist */}
        <AdminCard featureId={76} title="Wallet Blacklist Manager">
          <div className="flex gap-2">
            <input
              value={blackAddr}
              onChange={(e) => setBlackAddr(e.target.value)}
              placeholder="0x wallet address..."
              className={inputCls}
            />
            <input
              value={blackReason}
              onChange={(e) => setBlackReason(e.target.value)}
              placeholder="Reason..."
              className={inputCls}
            />
            <button
              type="button"
              disabled={busy || !blackAddr.trim()}
              onClick={() => {
                void onAction(
                  'security.blacklist_add',
                  { walletAddress: blackAddr, reason: blackReason },
                  76,
                  'Wallet added to blacklist',
                );
                setBlackAddr('');
              }}
              className={btnDanger}
            >
              Block
            </button>
          </div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {data.walletBlacklist.map((b) => (
              <div
                key={b.walletAddress}
                className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-mono text-rose-300">{b.walletAddress}</span>
                  <span className="text-slate-400 ml-2">— {b.reason}</span>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void onAction(
                      'security.blacklist_remove',
                      { walletAddress: b.walletAddress },
                      76,
                      'Removed from blacklist',
                    )
                  }
                  className={btnSecondary}
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        </AdminCard>

        {/* #077 Admin Whitelist */}
        <AdminCard featureId={77} title="Admin Wallet Whitelist & Roles">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              value={adminAddr}
              onChange={(e) => setAdminAddr(e.target.value)}
              placeholder="0x admin wallet"
              className={inputCls}
            />
            <input
              value={adminLabel}
              onChange={(e) => setAdminLabel(e.target.value)}
              placeholder="Label"
              className={inputCls}
            />
            <select
              value={adminRole}
              onChange={(e) => setAdminRole(e.target.value as typeof adminRole)}
              className={inputCls}
            >
              <option value="superadmin">superadmin</option>
              <option value="admin">admin</option>
              <option value="moderator">moderator</option>
              <option value="analyst">analyst</option>
            </select>
          </div>
          <button
            type="button"
            disabled={busy || !adminAddr.trim()}
            onClick={() => {
              void onAction(
                'security.admin_upsert',
                { walletAddress: adminAddr, label: adminLabel, role: adminRole },
                77,
                'Admin wallet added (#077)',
              );
              setAdminAddr('');
            }}
            className={btnPrimary}
          >
            Add / Update Admin Wallet
          </button>
          <div className="space-y-1.5 max-h-32 overflow-y-auto">
            {data.adminUsers.map((u) => (
              <div
                key={u.walletAddress}
                className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-white">{u.label}</span>
                  <span className="text-indigo-300 ml-2 uppercase text-[10px] font-black">{u.role}</span>
                  <div className="text-[10px] font-mono text-slate-400">{u.walletAddress}</div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void onAction('security.admin_remove', { walletAddress: u.walletAddress }, 77, 'Admin removed')
                  }
                  className={btnDanger}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </AdminCard>

        {/* #079 #080 TTL & Auth Diagnostics */}
        <AdminCard featureId={79} title="Auth TTL Config & Signing Diagnostics (#079–#080)">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Nonce TTL (min)</span>
              <input
                type="number"
                value={secDraft.nonceTtlMinutes}
                onChange={(e) => setSecDraft({ ...secDraft, nonceTtlMinutes: Number(e.target.value) })}
                className={inputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Session TTL (hr)</span>
              <input
                type="number"
                value={secDraft.sessionTtlHours}
                onChange={(e) => setSecDraft({ ...secDraft, sessionTtlHours: Number(e.target.value) })}
                className={inputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400">Max Req/Min</span>
              <input
                type="number"
                value={secDraft.maxRequestsPerMinute}
                onChange={(e) =>
                  setSecDraft({ ...secDraft, maxRequestsPerMinute: Number(e.target.value) })
                }
                className={inputCls}
              />
            </label>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void onAction('config.update', { section: 'security', value: secDraft }, 79, 'Auth TTL saved (#079)')
            }
            className={btnPrimary}
          >
            Save Security Limits
          </button>
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs space-y-1">
            <div className="font-bold text-emerald-300">Auth Diagnostics (#080)</div>
            <div className="text-slate-300">
              Signing Key Fingerprint: <span className="font-mono text-amber-300">{data.supabaseStatus.secretFingerprint}</span>
            </div>
            <div className="text-slate-400">
              Wallet Auth Mode: Injected EIP-6963 / EIP-1193 ECDSA Signature
            </div>
          </div>
        </AdminCard>
      </div>
    </div>
  );
};
