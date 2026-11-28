import React, { useRef, useState } from 'react';
import {
  Bell,
  Crosshair,
  Download,
  FastForward,
  Gauge,
  Keyboard,
  Mail,
  PauseCircle,
  RotateCcw,
  Settings,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  INITIAL_ANNOUNCEMENTS,
  OPERATOR_BUFF_MAX_LEVEL,
  getTotalVaultOrichalcum,
} from '../game/economy';
import { ELEMENT_META, RARITY_META, SLIME_CATALOG, SLIME_MAP } from '../game/slimeCatalog';
import { soundFx } from '../game/sound';
import { createDefaultSettings, migrateSavedProfile } from '../game/storage';
import type { PlayerProfile } from '../game/types';
import { SubScreenHeader } from './ShopExchangeMarket';
import { GemIcon, OrichalcumIcon, SlimeSprite, TicketIcon } from './SlimeSprite';

export const QuestsScreen: React.FC<{
  profile: PlayerProfile;
  onClaimQuest: (questId: string) => void;
  onBack: () => void;
}> = ({ profile, onClaimQuest, onBack }) => (
  <div className="min-h-screen bg-gradient-to-b from-emerald-950 via-slate-900 to-slate-950 text-white pb-12">
    <SubScreenHeader title="Daily Quests" profile={profile} onBack={onBack} />
    <main className="max-w-3xl mx-auto px-4 pt-6 space-y-3">
      {profile.quests.map((q) => {
        const ready = !q.claimed && q.progress >= q.target;
        const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
        return (
          <div
            key={q.id}
            className="rounded-2xl bg-slate-800/85 border border-slate-700 p-4 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex-1 min-w-[200px]">
              <h2 className="font-display text-lg font-bold text-white">{q.title}</h2>
              <p className="text-xs text-slate-300 mt-0.5">{q.description}</p>
              <div className="mt-2.5 flex items-center gap-3">
                <div className="flex-1 h-2.5 rounded-full bg-slate-950 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-xs font-black text-amber-300 tabular-nums">
                  {q.progress}/{q.target}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={!ready}
              onClick={() => {
                soundFx.playWin();
                onClaimQuest(q.id);
              }}
              className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                q.claimed
                  ? 'bg-slate-700 text-slate-400 cursor-default'
                  : ready
                    ? 'btn-gloss-emerald text-white'
                    : 'bg-slate-900 text-slate-400 border border-slate-700 cursor-not-allowed'
              }`}
            >
              {q.rewardType === 'orichalcum' && <OrichalcumIcon className="w-4 h-4" />}
              {q.rewardType === 'gems' && <GemIcon className="w-4 h-4" />}
              {q.rewardType === 'tickets' && <TicketIcon className="w-4 h-4" />}
              <span>{q.claimed ? 'Claimed' : ready ? `Claim +${q.rewardAmount}` : `+${q.rewardAmount}`}</span>
            </button>
          </div>
        );
      })}
    </main>
  </div>
);

export const ProfileScreen: React.FC<{
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  onBack: () => void;
}> = ({ profile, onUpdateProfile, onBack }) => {
  const [nameDraft, setNameDraft] = useState(profile.nickname);
  const [savedFlag, setSavedFlag] = useState(false);

  const ownedSlimes = SLIME_CATALOG.filter((s) => Boolean(profile.ownedSlimes[s.id]));
  const avatarDef = SLIME_MAP[profile.avatarSlimeId] ?? SLIME_MAP.cinder_pop;
  const vaultTotal = getTotalVaultOrichalcum(profile);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameDraft.trim().slice(0, 16);
    if (!trimmed) return;
    soundFx.playPop();
    onUpdateProfile({ ...profile, nickname: trimmed });
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1800);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950 text-white pb-12">
      <SubScreenHeader title="Player Profile" profile={profile} onBack={onBack} />

      <main className="max-w-3xl mx-auto px-4 pt-6 space-y-6">
        <section className="rounded-3xl bg-slate-800/85 border-2 border-sky-400/35 p-5 flex flex-wrap items-center gap-5">
          <div className="w-24 h-24 rounded-3xl bg-sky-200 border-4 border-amber-300 flex items-center justify-center shrink-0">
            <SlimeSprite slime={avatarDef} size={78} animate />
          </div>
          <div className="flex-1 min-w-[220px]">
            <form onSubmit={handleSaveName} className="flex flex-wrap items-center gap-2">
              <label htmlFor="nickname-input" className="sr-only">
                Player Nickname
              </label>
              <input
                id="nickname-input"
                type="text"
                maxLength={16}
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-600 text-base font-extrabold text-white focus:border-amber-300 focus:outline-none"
              />
              <button
                type="submit"
                className="btn-gloss-yellow px-4 py-2 rounded-xl text-xs font-black text-amber-950 cursor-pointer"
              >
                {savedFlag ? 'Saved!' : 'Save Name'}
              </button>
            </form>
            <p className="text-xs text-slate-300 mt-2">
              Choose any owned Guardian Slime below as your lobby avatar.
            </p>
          </div>
        </section>

        {/* Battle Records */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-slate-800/80 border border-slate-700 p-4 text-center">
            <div className="text-xs font-bold text-slate-400">Best Round</div>
            <div className="font-display text-3xl font-bold text-amber-300 tabular-nums mt-1">
              {profile.bestRound}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-800/80 border border-slate-700 p-4 text-center">
            <div className="text-xs font-bold text-slate-400">Total Kills</div>
            <div className="font-display text-3xl font-bold text-rose-300 tabular-nums mt-1">
              {profile.totalKills.toLocaleString()}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-800/80 border border-slate-700 p-4 text-center">
            <div className="text-xs font-bold text-slate-400">Battles Played</div>
            <div className="font-display text-3xl font-bold text-sky-300 tabular-nums mt-1">
              {profile.totalBattles}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-800/80 border border-slate-700 p-4 text-center">
            <div className="text-xs font-bold text-slate-400">Total Merges</div>
            <div className="font-display text-3xl font-bold text-emerald-300 tabular-nums mt-1">
              {profile.totalMerges}
            </div>
          </div>
        </section>

        {/* Operator Permanent Buffs */}
        <section className="rounded-3xl bg-slate-800/85 border border-purple-400/35 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-lg font-bold text-purple-200">
              Active Operator Buffs &amp; Vault
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-md text-xs font-black ${
                profile.hasEarnerPass
                  ? 'bg-emerald-500/25 border border-emerald-400/60 text-emerald-200'
                  : 'bg-slate-900 border border-slate-700 text-slate-400'
              }`}
            >
              {profile.hasEarnerPass ? 'Earner Pass Active' : 'Earner Pass Locked'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
            <div className="rounded-2xl bg-slate-950/75 border border-rose-400/30 p-3.5">
              <div className="text-xs font-bold text-slate-400">All Slime ATK Buff</div>
              <div className="font-display text-2xl font-bold text-rose-300 mt-0.5">
                +{profile.operatorAtkLevel * 5}%
              </div>
              <div className="text-[11px] font-bold text-slate-400 mt-0.5">
                Rank {profile.operatorAtkLevel}/{OPERATOR_BUFF_MAX_LEVEL} (Shop)
              </div>
            </div>
            <div className="rounded-2xl bg-slate-950/75 border border-amber-400/30 p-3.5">
              <div className="text-xs font-bold text-slate-400">Battle Gold Gain Buff</div>
              <div className="font-display text-2xl font-bold text-amber-300 mt-0.5">
                +{profile.operatorGoldLevel * 5}%
              </div>
              <div className="text-[11px] font-bold text-slate-400 mt-0.5">
                Rank {profile.operatorGoldLevel}/{OPERATOR_BUFF_MAX_LEVEL} (Shop)
              </div>
            </div>
            <div className="rounded-2xl bg-slate-950/75 border border-purple-400/30 p-3.5">
              <div className="text-xs font-bold text-slate-400">Harvest Vault / Ready</div>
              <div className="font-display text-xl font-bold text-purple-200 mt-0.5">
                {vaultTotal.toLocaleString()} / {profile.orichalcumReady.toLocaleString()}
              </div>
              <div className="text-[11px] font-bold text-slate-400 mt-0.5">
                USD Balance: ${profile.usdBalance.toFixed(2)}
              </div>
            </div>
          </div>
        </section>

        {/* Slime Collection */}
        <section className="rounded-3xl bg-slate-800/80 border border-slate-700 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-bold text-white">
              Slime Collection ({ownedSlimes.length}/{SLIME_CATALOG.length})
            </h2>
            <span className="text-xs font-bold text-slate-400">Tap to set Lobby Avatar</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {ownedSlimes.map((slime) => {
              const rarity = RARITY_META[slime.rarity];
              const elem = ELEMENT_META[slime.element];
              const isAvatar = profile.avatarSlimeId === slime.id;
              return (
                <button
                  key={slime.id}
                  type="button"
                  onClick={() => {
                    soundFx.playSelect();
                    onUpdateProfile({ ...profile, avatarSlimeId: slime.id });
                  }}
                  aria-label={`Select ${slime.name} avatar`}
                  className={`rounded-2xl p-3 flex items-center gap-3 text-left border-2 cursor-pointer transition ${
                    isAvatar
                      ? 'bg-amber-400/20 border-amber-300'
                      : 'bg-slate-900 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  <div className="shrink-0">
                    <SlimeSprite slime={slime} size={48} glow />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-black text-white truncate">{slime.name}</div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${rarity.badgeBg}`}>
                        {rarity.label}
                      </span>
                      <span className={`text-[10px] font-extrabold ${elem.textClass}`}>
                        {elem.label}
                      </span>
                    </div>
                    <div className="text-[10px] font-bold text-slate-400 mt-1 tabular-nums">
                      ATK {slime.baseAtk} · SPD {slime.baseSpd} · RNG {slime.rangeTiles.toFixed(1)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};

export const LobbyModalOverlay: React.FC<{
  modal: 'announcements' | 'mail' | 'settings';
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  onClaimMail: (mailId: string) => void;
  onResetSave: () => void;
  onClose: () => void;
}> = ({ modal, profile, onUpdateProfile, onClaimMail, onResetSave, onClose }) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'gameplay' | 'audio' | 'data'>('gameplay');
  const [dataNotice, setDataNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const toggleSetting = (
    key:
      | 'reducedMotion'
      | 'showDamageNumbers'
      | 'showRangeRing'
      | 'autoSelectSummoned'
      | 'autoPauseOnBlur'
      | 'lowFxMode',
  ) => {
    const nextVal = !profile.settings[key];
    soundFx.playToggle(nextVal);
    onUpdateProfile({
      ...profile,
      settings: { ...profile.settings, [key]: nextVal },
    });
  };

  const handleExportSave = () => {
    try {
      const payload = JSON.stringify(profile, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `slime_defense_save_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      soundFx.playWin();
      setDataNotice({ kind: 'ok', text: 'Save backup JSON downloaded.' });
    } catch {
      soundFx.playError();
      setDataNotice({ kind: 'err', text: 'Could not create save backup file.' });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      if (!parsed || typeof parsed !== 'object' || !('ownedSlimes' in parsed)) {
        soundFx.playError();
        setDataNotice({ kind: 'err', text: 'Invalid Slime Defense backup JSON.' });
        return;
      }
      const migrated = migrateSavedProfile(parsed, Date.now()).profile;
      soundFx.enabled = migrated.settings.sfxEnabled;
      soundFx.volume = (migrated.settings.sfxVolume ?? 85) / 100;
      soundFx.playWin();
      onUpdateProfile(migrated);
      setDataNotice({ kind: 'ok', text: `Restored save for ${migrated.nickname} (Best Rd ${migrated.bestRound}).` });
    } catch {
      soundFx.playError();
      setDataNotice({ kind: 'err', text: 'Failed to read JSON backup file.' });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={modal}
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border-2 border-white/25 p-5 shadow-2xl max-h-[85vh] overflow-y-auto text-white">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            {modal === 'announcements' && <Bell className="w-5 h-5 text-amber-300" />}
            {modal === 'mail' && <Mail className="w-5 h-5 text-sky-300" />}
            {modal === 'settings' && <Settings className="w-5 h-5 text-purple-300" />}
            <h2 className="font-display text-xl font-bold text-white capitalize">
              {modal}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFx.playModalClose();
              onClose();
            }}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {modal === 'announcements' && (
          <div className="space-y-3">
            {INITIAL_ANNOUNCEMENTS.map((a) => (
              <div key={a.id} className="rounded-2xl bg-slate-800/85 border border-slate-700 p-3.5">
                <div className="flex items-center justify-between text-xs font-bold text-amber-300 mb-1">
                  <span>{a.tag}</span>
                  <span className="text-slate-400">{a.date}</span>
                </div>
                <h3 className="font-display text-base font-bold text-white">{a.title}</h3>
                <p className="text-xs text-slate-300 mt-1">{a.body}</p>
              </div>
            ))}
          </div>
        )}

        {modal === 'mail' && (
          <div className="space-y-3">
            {profile.mail.map((m) => (
              <div key={m.id} className="rounded-2xl bg-slate-800/85 border border-slate-700 p-3.5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-bold text-sky-300">{m.sender}</span>
                  <span>{m.date}</span>
                </div>
                <h3 className="font-display text-base font-bold text-white mt-0.5">{m.title}</h3>
                <p className="text-xs text-slate-300 mt-1">{m.body}</p>
                {m.rewardType && m.rewardAmount && (
                  <button
                    type="button"
                    disabled={m.claimed}
                    onClick={() => {
                      soundFx.playWin();
                      onClaimMail(m.id);
                    }}
                    className={`mt-3 w-full py-2 rounded-xl text-xs font-black cursor-pointer ${
                      m.claimed
                        ? 'bg-slate-700 text-slate-400 cursor-default'
                        : 'btn-gloss-yellow text-amber-950'
                    }`}
                  >
                    {m.claimed
                      ? 'Reward Claimed'
                      : `Claim +${m.rewardAmount} ${m.rewardType.toUpperCase()}`}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {modal === 'settings' && (
          <div className="space-y-3.5">
            {/* Settings Category Tabs */}
            <div
              role="tablist"
              aria-label="Settings Categories"
              className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-950/90 border border-slate-700/80"
            >
              {(
                [
                  { id: 'gameplay', label: 'Gameplay' },
                  { id: 'audio', label: 'Audio & GFX' },
                  { id: 'data', label: 'Save Data' },
                ] as const
              ).map((tab) => {
                const active = settingsTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      soundFx.playTab();
                      setSettingsTab(tab.id);
                    }}
                    className={`py-2 px-2 rounded-xl text-xs font-black cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white shadow'
                        : 'bg-transparent text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {settingsTab === 'gameplay' && (
              <div className="space-y-2.5">
                {/* Default Battle Speed */}
                <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FastForward className="w-5 h-5 text-amber-300 shrink-0" />
                    <div>
                      <div className="text-sm font-extrabold text-white">Default Battle Speed</div>
                      <div className="text-[11px] font-semibold text-slate-400">
                        Starting wave pace on Infinity entry
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-700 shrink-0">
                    {([1, 2] as const).map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => {
                          soundFx.playSpeedToggle(spd);
                          onUpdateProfile({
                            ...profile,
                            settings: { ...profile.settings, defaultBattleSpeed: spd },
                          });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-black cursor-pointer tabular-nums ${
                          profile.settings.defaultBattleSpeed === spd
                            ? 'bg-amber-400 text-amber-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        ×{spd}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Floating Combat Text */}
                <button
                  type="button"
                  onClick={() => toggleSetting('showDamageNumbers')}
                  className="w-full rounded-2xl bg-slate-800/90 border border-slate-700 p-3.5 flex items-center justify-between gap-3 cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Sparkles className="w-5 h-5 text-sky-300 shrink-0" />
                    <div>
                      <div className="text-sm font-extrabold text-white">Combat Popups &amp; Crits</div>
                      <div className="text-[11px] font-semibold text-slate-400">
                        Show Gold, CRIT &amp; element popups on arena
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-black shrink-0 ${
                      profile.settings.showDamageNumbers ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    {profile.settings.showDamageNumbers ? 'ON' : 'OFF'}
                  </span>
                </button>

                {/* Range Ring */}
                <button
                  type="button"
                  onClick={() => toggleSetting('showRangeRing')}
                  className="w-full rounded-2xl bg-slate-800/90 border border-slate-700 p-3.5 flex items-center justify-between gap-3 cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Crosshair className="w-5 h-5 text-emerald-300 shrink-0" />
                    <div>
                      <div className="text-sm font-extrabold text-white">Slime Range Ring</div>
                      <div className="text-[11px] font-semibold text-slate-400">
                        Outline shooting radius when tapping a Guardian
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-black shrink-0 ${
                      profile.settings.showRangeRing ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    {profile.settings.showRangeRing ? 'ON' : 'OFF'}
                  </span>
                </button>

                {/* Auto-Select Summoned */}
                <button
                  type="button"
                  onClick={() => toggleSetting('autoSelectSummoned')}
                  className="w-full rounded-2xl bg-slate-800/90 border border-slate-700 p-3.5 flex items-center justify-between gap-3 cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Zap className="w-5 h-5 text-purple-300 shrink-0" />
                    <div>
                      <div className="text-sm font-extrabold text-white">Auto-Inspect Summoned</div>
                      <div className="text-[11px] font-semibold text-slate-400">
                        Highlight newly summoned slimes automatically
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-black shrink-0 ${
                      profile.settings.autoSelectSummoned ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    {profile.settings.autoSelectSummoned ? 'ON' : 'OFF'}
                  </span>
                </button>

                {/* Auto-Pause on Tab Switch */}
                <button
                  type="button"
                  onClick={() => toggleSetting('autoPauseOnBlur')}
                  className="w-full rounded-2xl bg-slate-800/90 border border-slate-700 p-3.5 flex items-center justify-between gap-3 cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PauseCircle className="w-5 h-5 text-rose-300 shrink-0" />
                    <div>
                      <div className="text-sm font-extrabold text-white">Auto-Pause Tab Switch</div>
                      <div className="text-[11px] font-semibold text-slate-400">
                        Pause active Infinity run when switching tabs
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-black shrink-0 ${
                      profile.settings.autoPauseOnBlur ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    {profile.settings.autoPauseOnBlur ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>
            )}

            {settingsTab === 'audio' && (
              <div className="space-y-2.5">
                {/* Master SFX Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    const nextSfx = !profile.settings.sfxEnabled;
                    soundFx.enabled = nextSfx;
                    if (nextSfx) soundFx.playToggle(true);
                    onUpdateProfile({
                      ...profile,
                      settings: { ...profile.settings, sfxEnabled: nextSfx },
                    });
                  }}
                  className="w-full rounded-2xl bg-slate-800/90 border border-slate-700 p-3.5 flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    {profile.settings.sfxEnabled ? (
                      <Volume2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <VolumeX className="w-5 h-5 text-slate-400" />
                    )}
                    <span className="text-sm font-extrabold">Sound Effects</span>
                  </div>
                  <span
                    className={`text-xs font-black ${
                      profile.settings.sfxEnabled ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    {profile.settings.sfxEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>

                {/* SFX Volume Slider + Test */}
                <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-white">SFX Volume</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-amber-300 tabular-nums">
                        {profile.settings.sfxVolume}%
                      </span>
                      <button
                        type="button"
                        disabled={!profile.settings.sfxEnabled || profile.settings.sfxVolume === 0}
                        onClick={() => soundFx.playMerge()}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-[11px] font-black text-white cursor-pointer"
                      >
                        Test
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    aria-label="SFX Volume"
                    value={profile.settings.sfxVolume}
                    disabled={!profile.settings.sfxEnabled}
                    onChange={(e) => {
                      const nextVol = Number(e.target.value);
                      soundFx.volume = nextVol / 100;
                      onUpdateProfile({
                        ...profile,
                        settings: { ...profile.settings, sfxVolume: nextVol },
                      });
                    }}
                    className="w-full accent-amber-400 cursor-pointer disabled:opacity-40"
                  />
                </div>

                {/* Reduced Lobby Bounce */}
                <button
                  type="button"
                  onClick={() => toggleSetting('reducedMotion')}
                  className="w-full rounded-2xl bg-slate-800/90 border border-slate-700 p-3.5 flex items-center justify-between gap-3 cursor-pointer text-left"
                >
                  <div>
                    <div className="text-sm font-extrabold text-white">Reduced Lobby Bounce</div>
                    <div className="text-[11px] font-semibold text-slate-400">
                      Keep lobby guardian slimes stationary
                    </div>
                  </div>
                  <span
                    className={`text-xs font-black shrink-0 ${
                      profile.settings.reducedMotion ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    {profile.settings.reducedMotion ? 'ON' : 'OFF'}
                  </span>
                </button>

                {/* Battery Saver / Low VFX */}
                <button
                  type="button"
                  onClick={() => toggleSetting('lowFxMode')}
                  className="w-full rounded-2xl bg-slate-800/90 border border-slate-700 p-3.5 flex items-center justify-between gap-3 cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Gauge className="w-5 h-5 text-amber-300 shrink-0" />
                    <div>
                      <div className="text-sm font-extrabold text-white">Low VFX Battery Saver</div>
                      <div className="text-[11px] font-semibold text-slate-400">
                        Disable heavy canvas glow blurs during large waves
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-black shrink-0 ${
                      profile.settings.lowFxMode ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    {profile.settings.lowFxMode ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>
            )}

            {settingsTab === 'data' && (
              <div className="space-y-2.5">
                {/* Save Summary */}
                <div className="rounded-2xl bg-slate-950/80 border border-slate-700 p-3 grid grid-cols-3 gap-2 text-center tabular-nums">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400">Best Round</div>
                    <div className="text-sm font-black text-amber-300">{profile.bestRound}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-slate-400">Slimes</div>
                    <div className="text-sm font-black text-sky-300">
                      {Object.keys(profile.ownedSlimes).length}/{SLIME_CATALOG.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-slate-400">USD Bal</div>
                    <div className="text-sm font-black text-emerald-300">
                      ${profile.usdBalance.toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* Export & Import Local Save JSON */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleExportSave}
                    className="py-2.5 px-3 rounded-xl bg-sky-700/80 hover:bg-sky-600/85 border border-sky-400/50 text-xs font-black text-white flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export Backup</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="py-2.5 px-3 rounded-xl bg-indigo-700/80 hover:bg-indigo-600/85 border border-indigo-400/50 text-xs font-black text-white flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Import Backup</span>
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                </div>

                {dataNotice && (
                  <div
                    className={`rounded-xl px-3 py-2 text-xs font-bold border ${
                      dataNotice.kind === 'ok'
                        ? 'bg-emerald-950/75 border-emerald-400/50 text-emerald-200'
                        : 'bg-rose-950/75 border-rose-400/50 text-rose-200'
                    }`}
                  >
                    {dataNotice.text}
                  </div>
                )}

                {/* Keyboard & Gesture Shortcuts */}
                <div className="rounded-2xl bg-slate-800/85 border border-slate-700 p-3 space-y-1.5 text-[11px]">
                  <div className="flex items-center gap-1.5 font-black text-slate-200">
                    <Keyboard className="w-4 h-4 text-sky-300" />
                    <span>Controls &amp; Shortcuts</span>
                  </div>
                  <div className="text-slate-300">
                    • <strong className="text-white">Enter / Space</strong> (Lobby): Start Infinite Battle
                  </div>
                  <div className="text-slate-300">
                    • <strong className="text-white">P / Esc</strong> (Battle): Pause or Resume
                  </div>
                  <div className="text-slate-300">
                    • <strong className="text-white">Drag Slime</strong>: Move, 3× Merge, Mine, or Sell
                  </div>
                </div>

                {/* Reset Settings Defaults (keeps save progress) */}
                <button
                  type="button"
                  onClick={() => {
                    const defaults = createDefaultSettings();
                    soundFx.enabled = defaults.sfxEnabled;
                    soundFx.volume = defaults.sfxVolume / 100;
                    soundFx.playToggle(true);
                    onUpdateProfile({ ...profile, settings: defaults });
                    setDataNotice({ kind: 'ok', text: 'Preferences restored to defaults.' });
                  }}
                  className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-black text-slate-200 cursor-pointer"
                >
                  Restore Default Preferences
                </button>

                {/* Full Local Save Reset */}
                <div className="pt-1 border-t border-slate-800">
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playClick();
                        setConfirmReset(true);
                      }}
                      className="w-full py-2.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-xs font-black text-rose-200 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Reset Local Save Data</span>
                    </button>
                  ) : (
                    <div className="rounded-xl bg-rose-950/80 border border-rose-400/60 p-3 text-center space-y-2">
                      <p className="text-xs font-bold text-rose-100">
                        Reset all currencies, slimes, and records?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playHurt();
                            onResetSave();
                            setConfirmReset(false);
                            onClose();
                          }}
                          className="flex-1 py-2 rounded-lg bg-rose-600 text-xs font-black text-white cursor-pointer"
                        >
                          Confirm Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playClick();
                            setConfirmReset(false);
                          }}
                          className="flex-1 py-2 rounded-lg bg-slate-700 text-xs font-black text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
