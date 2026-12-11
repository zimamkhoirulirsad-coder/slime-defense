import React, { useMemo, useState } from 'react';
import {
  AdminCard,
  type AdminSectionProps,
  btnDanger,
  btnPrimary,
  btnSecondary,
  btnSuccess,
  inputCls,
} from '../AdminUi';

export const LiveOpsMailSection: React.FC<AdminSectionProps> = ({ data, busy, onAction }) => {
  const [annTitle, setAnnTitle] = useState('');
  const [annTag, setAnnTag] = useState('Event');
  const [annBody, setAnnBody] = useState('');
  const [annPinned, setAnnPinned] = useState(false);

  const [mailTarget, setMailTarget] = useState('ALL');
  const [mailTitle, setMailTitle] = useState('');
  const [mailSender, setMailSender] = useState('Castle Council');
  const [mailBody, setMailBody] = useState('');
  const [mailRewardType, setMailRewardType] = useState<'none' | 'gems' | 'orichalcum' | 'tickets'>('gems');
  const [mailRewardAmount, setMailRewardAmount] = useState('100');
  const [tplName, setTplName] = useState('');

  const [liveopsDraft, setLiveopsDraft] = useState(data.config.liveops);

  const mailStats = useMemo(() => {
    let total = 0;
    let claimed = 0;
    for (const p of data.players) {
      total += p.profile.mail.length;
      claimed += p.profile.mail.filter((m) => m.claimed).length;
    }
    return { total, claimed, unclaimed: total - claimed };
  }, [data.players]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* #061 #062 Announcements */}
        <AdminCard featureId={61} title="Lobby Announcements (#061–#062)">
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="Announcement title..."
                className={inputCls}
              />
              <input
                value={annTag}
                onChange={(e) => setAnnTag(e.target.value)}
                placeholder="Tag"
                className="w-28 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
              />
            </div>
            <textarea
              rows={2}
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              placeholder="Announcement body..."
              className={inputCls}
            />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={annPinned}
                  onChange={(e) => setAnnPinned(e.target.checked)}
                />
                Pin announcement
              </label>
              <button
                type="button"
                disabled={busy || !annTitle.trim()}
                onClick={() => {
                  void onAction(
                    'announcement.upsert',
                    { title: annTitle, tag: annTag, body: annBody, pinned: annPinned },
                    61,
                    'Announcement published (#061)',
                  );
                  setAnnTitle('');
                  setAnnBody('');
                }}
                className={btnPrimary}
              >
                Publish (#061)
              </button>
            </div>
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto pt-2">
            {data.announcements.map((a) => (
              <div
                key={a.id}
                className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">
                    {a.pinned ? '📌 ' : ''}
                    {a.title}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    [{a.tag}] {a.body}
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onAction(
                        'announcement.upsert',
                        { ...a, pinned: !a.pinned },
                        62,
                        'Pin toggled (#062)',
                      )
                    }
                    className={btnSecondary}
                  >
                    {a.pinned ? 'Unpin' : 'Pin'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onAction('announcement.delete', { id: a.id }, 62, 'Announcement deleted')
                    }
                    className={btnDanger}
                  >
                    Del
                  </button>
                </div>
              </div>
            ))}
          </div>
        </AdminCard>

        {/* #066 - #068 LiveOps Maintenance & Multipliers */}
        <AdminCard
          featureId={66}
          title="LiveOps Maintenance, Banner & Event Multipliers (#066–#068)"
        >
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-slate-950 border border-slate-800 p-3">
              <div>
                <div className="font-black text-white">Maintenance Mode (#066)</div>
                <div className="text-[10px] text-slate-400">
                  Shows maintenance overlay in game client when enabled
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setLiveopsDraft({ ...liveopsDraft, maintenanceMode: !liveopsDraft.maintenanceMode })
                }
                className={liveopsDraft.maintenanceMode ? btnDanger : btnSecondary}
              >
                {liveopsDraft.maintenanceMode ? 'ON (Blocking Players)' : 'OFF (Live)'}
              </button>
            </div>

            <input
              value={liveopsDraft.maintenanceMessage}
              onChange={(e) =>
                setLiveopsDraft({ ...liveopsDraft, maintenanceMessage: e.target.value })
              }
              placeholder="Maintenance message..."
              className={inputCls}
            />

            <input
              value={liveopsDraft.lobbyBanner}
              onChange={(e) => setLiveopsDraft({ ...liveopsDraft, lobbyBanner: e.target.value })}
              placeholder="Global Lobby Banner text (#068) — leave blank to hide"
              className={inputCls}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <label className="space-y-1">
                <span className="text-[10px] text-slate-400">Gold Mult (#067)</span>
                <input
                  type="number"
                  step="0.5"
                  value={liveopsDraft.goldMultiplier}
                  onChange={(e) =>
                    setLiveopsDraft({ ...liveopsDraft, goldMultiplier: Number(e.target.value) })
                  }
                  className={inputCls}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] text-slate-400">Ori Mult (#067)</span>
                <input
                  type="number"
                  step="0.5"
                  value={liveopsDraft.orichalcumMultiplier}
                  onChange={(e) =>
                    setLiveopsDraft({
                      ...liveopsDraft,
                      orichalcumMultiplier: Number(e.target.value),
                    })
                  }
                  className={inputCls}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] text-slate-400">XP Mult (#067)</span>
                <input
                  type="number"
                  step="0.5"
                  value={liveopsDraft.xpMultiplier}
                  onChange={(e) =>
                    setLiveopsDraft({ ...liveopsDraft, xpMultiplier: Number(e.target.value) })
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
                  { section: 'liveops', value: liveopsDraft },
                  66,
                  'LiveOps settings saved (#066–#068)',
                )
              }
              className={btnPrimary}
            >
              Apply LiveOps Config
            </button>
          </div>
        </AdminCard>
      </div>

      {/* #063 - #065 & #069 - #070 In-Game Mail System */}
      <AdminCard
        featureId={63}
        title="Targeted & Broadcast In-Game Mail (#063–#065, #069–#070)"
        subtitle={`Delivery tracker (#065): ${mailStats.total} total mails · ${mailStats.claimed} claimed · ${mailStats.unclaimed} unclaimed`}
        right={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void onAction('mail.purge_claimed', {}, 70, 'Purged claimed mails from all inboxes (#070)')
              }
              className={btnSecondary}
            >
              Purge Claimed (#070)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void onAction('mail.clear_all', {}, 70, 'Cleared all mails from all player inboxes')
              }
              className={btnDanger}
            >
              Clear All Inboxes
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <select
                value={mailTarget}
                onChange={(e) => setMailTarget(e.target.value)}
                className={inputCls}
              >
                <option value="ALL">Broadcast ALL Players (#064)</option>
                {data.players.map((p) => (
                  <option key={p.walletAddress} value={p.walletAddress}>
                    {p.profile.nickname} ({p.walletAddress.slice(0, 8)}...) (#063)
                  </option>
                ))}
              </select>
              <input
                value={mailSender}
                onChange={(e) => setMailSender(e.target.value)}
                placeholder="Sender"
                className={inputCls}
              />
            </div>
            <input
              value={mailTitle}
              onChange={(e) => setMailTitle(e.target.value)}
              placeholder="Mail subject..."
              className={inputCls}
            />
            <textarea
              rows={2}
              value={mailBody}
              onChange={(e) => setMailBody(e.target.value)}
              placeholder="Mail message body..."
              className={inputCls}
            />
            <div className="flex flex-wrap gap-2">
              <select
                value={mailRewardType}
                onChange={(e) => setMailRewardType(e.target.value as typeof mailRewardType)}
                className="w-40 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
              >
                <option value="none">No Reward</option>
                <option value="gems">Reward: Gems</option>
                <option value="orichalcum">Reward: Orichalcum</option>
                <option value="tickets">Reward: Tickets</option>
              </select>
              {mailRewardType !== 'none' && (
                <input
                  type="number"
                  value={mailRewardAmount}
                  onChange={(e) => setMailRewardAmount(e.target.value)}
                  className="w-28 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
                />
              )}
              <button
                type="button"
                disabled={busy || !mailTitle.trim()}
                onClick={() => {
                  void onAction(
                    'mail.send',
                    {
                      targetWallet: mailTarget,
                      title: mailTitle,
                      sender: mailSender,
                      body: mailBody,
                      rewardType: mailRewardType === 'none' ? undefined : mailRewardType,
                      rewardAmount: Number(mailRewardAmount),
                    },
                    mailTarget === 'ALL' ? 64 : 63,
                    mailTarget === 'ALL' ? 'Global mail broadcast sent (#064)' : 'Targeted mail sent (#063)',
                  );
                  setMailTitle('');
                  setMailBody('');
                }}
                className={btnSuccess}
              >
                {mailTarget === 'ALL' ? 'Broadcast Mail (#064)' : 'Send Targeted Mail (#063)'}
              </button>
            </div>
          </div>

          {/* #069 Mail Templates */}
          <div className="space-y-2">
            <div className="text-xs font-black text-slate-300">Mail Templates (#069)</div>
            <div className="flex gap-2">
              <input
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="Template name..."
                className={inputCls}
              />
              <button
                type="button"
                disabled={busy || !mailTitle.trim()}
                onClick={() => {
                  void onAction(
                    'mail.save_template',
                    {
                      name: tplName || mailTitle,
                      title: mailTitle,
                      sender: mailSender,
                      body: mailBody,
                      rewardType: mailRewardType === 'none' ? null : mailRewardType,
                      rewardAmount: Number(mailRewardAmount),
                    },
                    69,
                    'Mail template saved (#069)',
                  );
                  setTplName('');
                }}
                className={btnSecondary}
              >
                Save
              </button>
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {data.mailTemplates.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setMailTitle(t.title);
                    setMailSender(t.sender);
                    setMailBody(t.body);
                    setMailRewardType(t.rewardType ?? 'none');
                    setMailRewardAmount(String(t.rewardAmount || 0));
                  }}
                  className="w-full text-left rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-400/60 px-3 py-2 text-xs cursor-pointer"
                >
                  <div className="font-bold text-white">{t.name}</div>
                  <div className="text-[10px] text-slate-400 truncate">{t.title}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </AdminCard>
    </div>
  );
};
