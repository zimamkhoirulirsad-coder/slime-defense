import React, { useState } from 'react';
import {
  ArrowUp,
  Bell,
  Check,
  Copy,
  Crosshair,
  FastForward,
  Flame,
  Gauge,
  Lock,
  LogOut,
  Mail,
  Settings,
  Shield,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import { apiClaimGuildSupply, apiUpgradeSlime } from '../game/apiClient';
import {
  INITIAL_ANNOUNCEMENTS,
  OPERATOR_BUFF_MAX_LEVEL,
  SLIME_UPGRADE_ARENA_BONUS_PCT_PER_LV,
  SLIME_UPGRADE_MAX_LEVEL,
  applyRewardToProfile,
  getDateKey,
  getSlimeUpgradeCost,
  isStarterSlime,
  upgradeSlimeForArena,
} from '../game/economy';
import { ELEMENT_META, RARITY_META, SLIME_CATALOG, SLIME_MAP } from '../game/slimeCatalog';
import { soundFx } from '../game/sound';
import type { PlayerProfile, WalletSession } from '../game/types';
import { getChainLabel, shortenWalletAddress } from '../game/walletClient';
import { SubScreenHeader } from './ShopExchangeMarket';
import { GemIcon, OrichalcumIcon, SlimeSprite, TicketIcon } from './SlimeSprite';

export const QuestsScreen: React.FC<{
  profile: PlayerProfile;
  onClaimQuest: (questId: string) => void;
  onBack: () => void;
}> = ({ profile, onClaimQuest, onBack }) => (
  <div className="pixel-screen-shell text-white pb-12">
    <SubScreenHeader title="Daily Quests" profile={profile} onBack={onBack} />
    <main className="max-w-3xl mx-auto safe-px pt-4 sm:pt-6 mobile-landscape:pt-3 space-y-2.5 sm:space-y-3">
      {profile.quests.map((q) => {
        const ready = !q.claimed && q.progress >= q.target;
        const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
        return (
          <div
            key={q.id}
            className="pixel-panel p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 sm:gap-4"
          >
            <div className="flex-1 min-w-[200px]">
              <h2 className="font-display text-base sm:text-lg font-bold text-white">{q.title}</h2>
              <p className="text-xs text-slate-300 mt-0.5">{q.description}</p>
              <div className="mt-2 flex items-center gap-3">
                <div className="pixel-inset flex-1 h-2.5 overflow-hidden">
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
              className={`px-4 py-2.5 rounded text-xs font-black flex items-center gap-1.5 cursor-pointer border-2 border-[#060916] ${
                q.claimed
                  ? 'bg-slate-800 text-slate-400 cursor-default'
                  : ready
                    ? 'btn-gloss-emerald text-white'
                    : 'bg-slate-900 text-slate-400 cursor-not-allowed'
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

export const GuildScreen: React.FC<{
  profile: PlayerProfile;
  authToken?: string | null;
  onUpdateProfile: (next: PlayerProfile) => void;
  onBack: () => void;
}> = ({ profile, authToken, onUpdateProfile, onBack }) => {
  const [guildNotice, setGuildNotice] = useState<string | null>(null);
  const today = getDateKey(Date.now());
  const dailyClaimed = profile.lastGuildClaimDate === today;

  const GUILD_ORDERS = [
    {
      id: 'ember' as const,
      name: 'Ember Vanguard',
      motto: 'Forged in volcanic fire · Raid Frontline',
      bonus: '+10% Guild Raid Score (Preview)',
      icon: Flame,
      tone: 'from-rose-700 to-amber-700',
    },
    {
      id: 'glacial' as const,
      name: 'Glacial Citadel',
      motto: 'Unbreakable frost bastion · Crowd Control',
      bonus: '+10% Fortress Defense Rating',
      icon: Snowflake,
      tone: 'from-sky-700 to-indigo-800',
    },
    {
      id: 'astral' as const,
      name: 'Astral Covenant',
      motto: 'Arcane starlight scholars · Relic Seekers',
      bonus: '+10% Relic Drop Affinity',
      icon: Sparkles,
      tone: 'from-purple-700 to-indigo-900',
    },
  ];

  const handleJoinGuild = (guildId: 'ember' | 'glacial' | 'astral', name: string) => {
    soundFx.playSelect();
    onUpdateProfile({ ...profile, guildId });
    setGuildNotice(`Joined ${name}! Claim your daily Guild Supply Crate below.`);
  };

  const handleClaimGuildSupply = async () => {
    if (!profile.guildId) {
      soundFx.playError();
      setGuildNotice('Join a Guild Order first to claim daily supplies.');
      return;
    }
    if (dailyClaimed) {
      soundFx.playError();
      setGuildNotice('Daily Guild Supply Crate already claimed today.');
      return;
    }
    if (authToken) {
      try {
        const res = await apiClaimGuildSupply(authToken);
        soundFx.playWin();
        onUpdateProfile(res.profile);
        setGuildNotice('Claimed Guild Supply Crate: +25 Gems & +15 Ready Orichalcum!');
      } catch (err) {
        soundFx.playError();
        setGuildNotice(err instanceof Error ? err.message : 'Unable to claim daily supply.');
      }
      return;
    }
    soundFx.playWin();
    const withGems = applyRewardToProfile(profile, 'gems', 25, Date.now());
    const withOri = applyRewardToProfile(withGems, 'orichalcum', 15, Date.now());
    onUpdateProfile({
      ...withOri,
      lastGuildClaimDate: today,
    });
    setGuildNotice('Claimed Guild Supply Crate: +25 Gems & +15 Ready Orichalcum!');
  };

  return (
    <div className="pixel-screen-shell text-white pb-12">
      <SubScreenHeader title="Guardian Guild Hall" profile={profile} onBack={onBack} />
      <main className="max-w-4xl mx-auto safe-px pt-4 sm:pt-5 space-y-4">
        <section className="pixel-panel-gold p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-amber-300 shrink-0" />
              <h2 className="font-display text-lg sm:text-xl font-bold text-amber-300">
                Guild Orders &amp; Daily Supply Crate
              </h2>
            </div>
            <p className="text-xs text-slate-200 mt-1">
              Pledge allegiance to a Guardian Order and claim +25 Gems &amp; +15 Ready Orichalcum daily while Guild Boss Raids prepare.
            </p>
          </div>
          <button
            type="button"
            disabled={!profile.guildId || dailyClaimed}
            onClick={handleClaimGuildSupply}
            className="lobby-infinite-cta px-4 py-2.5 rounded font-display text-xs sm:text-sm font-black text-[#2f1503] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
          >
            {dailyClaimed ? 'Daily Crate Claimed ✓' : 'Claim Daily Supply (+25G / +15 Ori)'}
          </button>
        </section>

        {guildNotice && (
          <div className="pixel-panel border-emerald-400/70 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-emerald-200">
            {guildNotice}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {GUILD_ORDERS.map((g) => {
            const Icon = g.icon;
            const joined = profile.guildId === g.id;
            return (
              <div
                key={g.id}
                className={`pixel-panel p-4 flex flex-col justify-between gap-3 ${
                  joined ? 'border-amber-300' : ''
                }`}
              >
                <div className="space-y-2">
                  <div className={`w-11 h-11 rounded bg-gradient-to-b ${g.tone} border-2 border-[#060916] flex items-center justify-center`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-display text-base font-bold text-white">{g.name}</h3>
                  <p className="text-xs text-slate-300 leading-snug">{g.motto}</p>
                  <div className="pixel-inset px-2.5 py-1.5 text-[11px] font-bold text-amber-200">
                    {g.bonus}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={joined}
                  onClick={() => handleJoinGuild(g.id, g.name)}
                  className={`lobby-cmd-btn w-full py-2 rounded text-xs font-black cursor-pointer ${
                    joined
                      ? 'bg-emerald-700 text-white cursor-default'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                  }`}
                >
                  {joined ? 'Active Guild ✓' : 'Pledge to Order'}
                </button>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};

export const ProfileScreen: React.FC<{
  profile: PlayerProfile;
  authToken?: string | null;
  walletSession: WalletSession | null;
  onUpdateProfile: (next: PlayerProfile) => void;
  onDisconnectWallet: () => void;
  onBack: () => void;
}> = ({ profile, authToken, walletSession, onUpdateProfile, onDisconnectWallet, onBack }) => {
  const [nameDraft, setNameDraft] = useState(profile.nickname);
  const [savedFlag, setSavedFlag] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [upgradeNotice, setUpgradeNotice] = useState<string | null>(null);

  const handleCopyAddress = async () => {
    const addr = walletSession?.address ?? profile.walletAddress;
    if (!addr) return;
    try {
      await navigator.clipboard.writeText(addr);
      soundFx.playPop();
      setCopiedAddr(true);
      setTimeout(() => setCopiedAddr(false), 1800);
    } catch {
      soundFx.playError();
    }
  };

  const ownedSlimes = SLIME_CATALOG.filter((s) => Boolean(profile.ownedSlimes[s.id]));
  const avatarDef = SLIME_MAP[profile.avatarSlimeId] ?? SLIME_MAP.ember_pup;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameDraft.trim().slice(0, 16);
    if (!trimmed) return;
    soundFx.playPop();
    onUpdateProfile({ ...profile, nickname: trimmed });
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1800);
  };

  const handleUpgradeSlime = async (slimeId: string) => {
    const name = SLIME_MAP[slimeId]?.name ?? 'Slime';
    if (authToken) {
      try {
        const res = await apiUpgradeSlime(authToken, slimeId);
        soundFx.playUpgrade();
        onUpdateProfile(res.profile);
        setUpgradeNotice(
          `Upgraded ${name} to Arena Lv.${res.newLevel}! (+${(res.newLevel - 1) * SLIME_UPGRADE_ARENA_BONUS_PCT_PER_LV}% Arena Squad Power)`,
        );
      } catch (err) {
        soundFx.playError();
        setUpgradeNotice(err instanceof Error ? err.message : 'Unable to upgrade slime');
      }
      return;
    }
    const res = upgradeSlimeForArena(profile, slimeId);
    if (!res.ok) {
      soundFx.playError();
      setUpgradeNotice(res.error ?? 'Unable to upgrade slime');
      return;
    }
    soundFx.playUpgrade();
    onUpdateProfile(res.profile);
    setUpgradeNotice(
      `Upgraded ${name} to Arena Lv.${res.newLevel}! (+${(res.newLevel - 1) * SLIME_UPGRADE_ARENA_BONUS_PCT_PER_LV}% Arena Squad Power)`,
    );
  };

  const handleToggleArenaDeck = (slimeId: string) => {
    soundFx.playSelect();
    const cur = profile.equippedDeckIds ?? [];
    if (cur.includes(slimeId)) {
      if (cur.length <= 1) return;
      onUpdateProfile({
        ...profile,
        equippedDeckIds: cur.filter((id) => id !== slimeId),
      });
      return;
    }
    const next = cur.length < 3 ? [...cur, slimeId] : [...cur.slice(1), slimeId];
    onUpdateProfile({ ...profile, equippedDeckIds: next });
  };

  return (
    <div className="pixel-screen-shell text-white pb-12">
      <SubScreenHeader title="Player Profile & Slime Barracks" profile={profile} onBack={onBack} />

      <main className="max-w-4xl mx-auto safe-px pt-4 sm:pt-6 mobile-landscape:pt-3 space-y-4 sm:space-y-5">
        <section className="pixel-panel p-4 sm:p-5 flex flex-wrap items-center gap-4 sm:gap-5">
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

        {/* Connected P2E Wallet */}
        <section className="rounded-3xl bg-slate-800/85 border border-emerald-400/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black uppercase tracking-wider text-emerald-300">
                  {walletSession?.providerName ?? 'Connected P2E Wallet'}
                </span>
                {walletSession && (
                  <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-[10px] font-black text-sky-300">
                    {getChainLabel(walletSession.chainId)}
                  </span>
                )}
              </div>
              <div className="text-sm font-black text-white font-mono mt-0.5 break-all">
                {walletSession?.address ?? profile.walletAddress ?? 'Not Connected'}
              </div>
              <div className="text-[11px] font-semibold text-slate-400 mt-0.5">
                {walletSession?.address
                  ? `Verified signature (${shortenWalletAddress(walletSession.address)})`
                  : 'Connect a wallet to bind P2E payouts'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(walletSession?.address || profile.walletAddress) && (
              <button
                type="button"
                onClick={handleCopyAddress}
                className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-600 text-xs font-black text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                {copiedAddr ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onDisconnectWallet();
              }}
              className="px-3.5 py-2 rounded-xl bg-rose-600/85 hover:bg-rose-500 border border-rose-300/40 text-xs font-black text-white flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Disconnect</span>
            </button>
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
              Active Operator Buffs &amp; Balance
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-md text-xs font-black ${
                profile.hasEarnerPass
                  ? 'bg-emerald-500/25 border border-emerald-400/60 text-emerald-200'
                  : 'bg-slate-900 border border-slate-700 text-slate-400'
              }`}
            >
              {profile.hasEarnerPass ? 'SlimePass Active' : 'SlimePass Locked'}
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
              <div className="text-xs font-bold text-slate-400">Ready Orichalcum</div>
              <div className="font-display text-xl font-bold text-purple-200 mt-0.5">
                {profile.orichalcumReady.toLocaleString()} Ori
              </div>
              <div className="text-[11px] font-bold text-slate-400 mt-0.5">
                Total WD: ${profile.usdBalance.toFixed(2)} USD
              </div>
            </div>
          </div>
        </section>

        {/* Slime Collection & Arena-Only Upgrades */}
        <section className="pixel-panel p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-amber-300 flex items-center gap-2">
                <Swords className="w-4 h-4 text-rose-400 shrink-0" />
                <span>Slime Barracks &amp; Arena Upgrades ({ownedSlimes.length}/{SLIME_CATALOG.length})</span>
              </h2>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Non-starter slimes can be upgraded with <strong className="text-sky-300">Duplicates + Gems</strong> for{' '}
                <strong className="text-amber-300">+{SLIME_UPGRADE_ARENA_BONUS_PCT_PER_LV}% Arena Power / Lv</strong> (Arena only — does not affect Infinity Mode).
              </p>
            </div>
          </div>

          {upgradeNotice && (
            <div className="pixel-inset border-amber-400/70 px-3 py-2 text-xs font-extrabold text-amber-200">
              {upgradeNotice}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ownedSlimes.map((slime) => {
              const rarity = RARITY_META[slime.rarity];
              const elem = ELEMENT_META[slime.element];
              const isAvatar = profile.avatarSlimeId === slime.id;
              const inDeck = (profile.equippedDeckIds ?? []).includes(slime.id);
              const isStarter = isStarterSlime(slime.id);
              const ownedData = profile.ownedSlimes[slime.id];
              const lv = isStarter ? 1 : Math.max(1, ownedData?.level ?? 1);
              const dups = isStarter ? 0 : Math.max(0, ownedData?.duplicates ?? 0);
              const isMax = lv >= SLIME_UPGRADE_MAX_LEVEL;
              const { duplicatesRequired, gemsCost } = getSlimeUpgradeCost(lv, slime.rarity);
              const canUpgrade = !isStarter && !isMax && dups >= duplicatesRequired && profile.gems >= gemsCost;

              return (
                <div
                  key={slime.id}
                  className={`pixel-panel p-3 flex flex-col justify-between gap-2.5 ${
                    inDeck ? 'border-amber-300/80' : ''
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playSelect();
                        onUpdateProfile({ ...profile, avatarSlimeId: slime.id });
                      }}
                      title="Set as Lobby Avatar"
                      className={`pixel-rarity-${slime.rarity} w-13 h-13 rounded flex items-center justify-center shrink-0 cursor-pointer relative ${
                        isAvatar ? 'ring-2 ring-amber-300' : ''
                      }`}
                    >
                      <SlimeSprite slime={slime} size={42} glow staticMode />
                      {isAvatar && (
                        <span className="absolute -bottom-1 px-1 rounded bg-amber-300 text-slate-950 text-[8px] font-black">
                          AVATAR
                        </span>
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-black text-white truncate">{slime.name}</span>
                        {!isStarter && (
                          <span className="pixel-tag px-1.5 py-0.5 bg-indigo-600 text-[9px] font-black text-white tabular-nums shrink-0">
                            Arena Lv.{lv}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${rarity.badgeBg}`}>
                          {rarity.label}
                        </span>
                        <span className={`text-[10px] font-extrabold ${elem.textClass}`}>
                          {elem.label}
                        </span>
                      </div>
                      <div className="text-[10px] font-bold text-slate-300 mt-1 tabular-nums">
                        {isStarter
                          ? 'Starter Guardian · Base Stats'
                          : `Dups: ${dups} · Arena +${(lv - 1) * SLIME_UPGRADE_ARENA_BONUS_PCT_PER_LV}%`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleArenaDeck(slime.id)}
                      className={`px-2 py-1.5 rounded text-[10px] font-black cursor-pointer border shrink-0 ${
                        inDeck
                          ? 'bg-emerald-700/80 border-emerald-400 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {inDeck ? 'In Arena ✓' : '+ Arena'}
                    </button>

                    {isStarter ? (
                      <div className="flex-1 py-1.5 px-2 rounded bg-slate-950/70 border border-slate-800 text-[10px] font-bold text-slate-400 text-center">
                        Starter (No Upgrade)
                      </div>
                    ) : isMax ? (
                      <div className="flex-1 py-1.5 px-2 rounded bg-amber-500/20 border border-amber-400/50 text-[10px] font-black text-amber-200 text-center">
                        MAX ARENA LV.{SLIME_UPGRADE_MAX_LEVEL}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleUpgradeSlime(slime.id)}
                        disabled={!canUpgrade}
                        className="lobby-cmd-btn flex-1 py-1.5 px-2 rounded bg-amber-500 hover:bg-amber-400 text-[10px] font-black text-slate-950 flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed tabular-nums"
                      >
                        <ArrowUp className="w-3 h-3 stroke-[3] shrink-0" />
                        <span>
                          {dups}/{duplicatesRequired} Dup + {gemsCost}G
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};

/* ========================================================================== */
/* DEDICATED SLIME UPGRADE & DECK SCREEN                                      */
/* ========================================================================== */

export const SlimeUpgradeScreen: React.FC<{
  profile: PlayerProfile;
  authToken?: string | null;
  onUpdateProfile: (next: PlayerProfile) => void;
  onBack: () => void;
  onOpenGacha?: () => void;
}> = ({ profile, authToken, onUpdateProfile, onBack, onOpenGacha }) => {
  const [filter, setFilter] = useState<'all' | 'upgradeable' | 'non_starter'>('all');
  const [upgradeNotice, setUpgradeNotice] = useState<string | null>(null);

  const ownedSlimes = SLIME_CATALOG.filter((s) => Boolean(profile.ownedSlimes[s.id]));

  const handleToggleArenaDeck = (slimeId: string) => {
    const current = [...(profile.equippedDeckIds ?? [])];
    if (current.includes(slimeId)) {
      if (current.length <= 1) return;
      soundFx.playClick();
      onUpdateProfile({ ...profile, equippedDeckIds: current.filter((id) => id !== slimeId) });
      return;
    }
    const next = [...current, slimeId];
    if (next.length > 3) next.shift();
    soundFx.playSelect();
    onUpdateProfile({ ...profile, equippedDeckIds: next });
  };

  const handleUpgradeSlime = async (slimeId: string) => {
    const name = SLIME_MAP[slimeId]?.name ?? slimeId;
    if (authToken) {
      try {
        const res = await apiUpgradeSlime(authToken, slimeId);
        soundFx.playUpgrade();
        onUpdateProfile(res.profile);
        setUpgradeNotice(
          `Upgraded ${name} to Lv.${res.newLevel}! (+${(res.newLevel - 1) * SLIME_UPGRADE_ARENA_BONUS_PCT_PER_LV}% Squad Power)`,
        );
      } catch (err) {
        soundFx.playError();
        setUpgradeNotice(err instanceof Error ? err.message : 'Unable to upgrade slime');
      }
      return;
    }
    const res = upgradeSlimeForArena(profile, slimeId);
    if (!res.ok) {
      soundFx.playError();
      setUpgradeNotice(res.error ?? 'Unable to upgrade slime');
      return;
    }
    soundFx.playUpgrade();
    onUpdateProfile(res.profile);
    setUpgradeNotice(
      `Upgraded ${name} to Lv.${res.newLevel}! (+${(res.newLevel - 1) * SLIME_UPGRADE_ARENA_BONUS_PCT_PER_LV}% Squad Power)`,
    );
  };

  const filteredSlimes = ownedSlimes.filter((slime) => {
    const isStarter = isStarterSlime(slime.id);
    if (filter === 'non_starter') return !isStarter;
    if (filter === 'upgradeable') {
      if (isStarter) return false;
      const ownedData = profile.ownedSlimes[slime.id];
      const lv = Math.max(1, ownedData?.level ?? 1);
      const dups = Math.max(0, ownedData?.duplicates ?? 0);
      const isMax = lv >= SLIME_UPGRADE_MAX_LEVEL;
      const { duplicatesRequired, gemsCost } = getSlimeUpgradeCost(lv, slime.rarity);
      return !isMax && dups >= duplicatesRequired && profile.gems >= gemsCost;
    }
    return true;
  });

  return (
    <div className="pixel-screen-shell text-white pb-12">
      <SubScreenHeader title="Slime Upgrade & Deck" profile={profile} onBack={onBack} />

      <main className="max-w-5xl mx-auto safe-px pt-3.5 sm:pt-5 space-y-4">
        {/* Top Squad & Info Bar */}
        <section className="pixel-panel-gold p-3.5 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h2 className="font-display text-base sm:text-xl font-bold text-amber-300 flex items-center gap-2">
              <ArrowUp className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 shrink-0" />
              <span>Upgrade Guardian Slimes ({ownedSlimes.length}/{SLIME_CATALOG.length})</span>
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-200 leading-relaxed">
              Use <strong className="text-sky-300">Gacha Duplicates + Gems</strong> to upgrade non-starter Guardians up to <strong className="text-amber-300">Lv.{SLIME_UPGRADE_MAX_LEVEL}</strong> (+{SLIME_UPGRADE_ARENA_BONUS_PCT_PER_LV}% Power / Lv).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {(profile.equippedDeckIds ?? []).map((id) => {
              const def = SLIME_MAP[id];
              if (!def) return null;
              return (
                <div
                  key={id}
                  title={`Equipped: ${def.name}`}
                  className={`pixel-rarity-${def.rarity} w-10 h-10 rounded flex items-center justify-center`}
                >
                  <SlimeSprite slime={def} size={30} staticMode />
                </div>
              );
            })}
            {onOpenGacha && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  onOpenGacha();
                }}
                className="btn-gloss-yellow px-3 py-2 rounded-xl text-xs font-black text-slate-950 cursor-pointer"
              >
                Get Duplicates (Gacha)
              </button>
            )}
          </div>
        </section>

        {upgradeNotice && (
          <div className="pixel-inset border-amber-400/70 px-3.5 py-2 text-xs font-extrabold text-amber-200">
            {upgradeNotice}
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All Owned (${ownedSlimes.length})` },
              { id: 'upgradeable', label: 'Ready to Upgrade' },
              { id: 'non_starter', label: 'Gacha Guardians' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-black border cursor-pointer transition ${
                filter === tab.id
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Slime Upgrade Cards */}
        {filteredSlimes.length === 0 ? (
          <div className="pixel-panel p-6 text-center space-y-2">
            <div className="font-display text-base font-bold text-slate-200">
              No Slimes Match This Filter
            </div>
            <p className="text-xs text-slate-400">
              Spin Lucky Slime Gacha to unlock non-starter Guardians and collect duplicate shards!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredSlimes.map((slime) => {
              const rarity = RARITY_META[slime.rarity];
              const elem = ELEMENT_META[slime.element];
              const inDeck = (profile.equippedDeckIds ?? []).includes(slime.id);
              const isStarter = isStarterSlime(slime.id);
              const ownedData = profile.ownedSlimes[slime.id];
              const lv = isStarter ? 1 : Math.max(1, ownedData?.level ?? 1);
              const dups = isStarter ? 0 : Math.max(0, ownedData?.duplicates ?? 0);
              const isMax = lv >= SLIME_UPGRADE_MAX_LEVEL;
              const { duplicatesRequired, gemsCost } = getSlimeUpgradeCost(lv, slime.rarity);
              const canUpgrade =
                !isStarter && !isMax && dups >= duplicatesRequired && profile.gems >= gemsCost;

              return (
                <div
                  key={slime.id}
                  className={`pixel-panel p-3 flex flex-col justify-between gap-2.5 ${
                    inDeck ? 'border-amber-300/80' : ''
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div
                      className={`pixel-rarity-${slime.rarity} w-13 h-13 rounded flex items-center justify-center shrink-0`}
                    >
                      <SlimeSprite slime={slime} size={42} glow staticMode />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-black text-white truncate">{slime.name}</span>
                        {!isStarter && (
                          <span className="pixel-tag px-1.5 py-0.5 bg-indigo-600 text-[9px] font-black text-white tabular-nums shrink-0">
                            Lv.{lv}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${rarity.badgeBg}`}>
                          {rarity.label}
                        </span>
                        <span className={`text-[10px] font-extrabold ${elem.textClass}`}>
                          {elem.label}
                        </span>
                      </div>
                      <div className="text-[10px] font-bold text-slate-300 mt-1 tabular-nums">
                        {isStarter
                          ? 'Starter Guardian · Base Stats'
                          : `Shards: ${dups} · Bonus +${(lv - 1) * SLIME_UPGRADE_ARENA_BONUS_PCT_PER_LV}%`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleArenaDeck(slime.id)}
                      className={`px-2.5 py-1.5 rounded text-[10px] font-black cursor-pointer border shrink-0 ${
                        inDeck
                          ? 'bg-emerald-700/80 border-emerald-400 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {inDeck ? 'Equipped ✓' : '+ Equip'}
                    </button>

                    {isStarter ? (
                      <div className="flex-1 py-1.5 px-2 rounded bg-slate-950/70 border border-slate-800 text-[10px] font-bold text-slate-400 text-center">
                        Starter (No Upgrade)
                      </div>
                    ) : isMax ? (
                      <div className="flex-1 py-1.5 px-2 rounded bg-amber-500/20 border border-amber-400/50 text-[10px] font-black text-amber-200 text-center">
                        MAX LV.{SLIME_UPGRADE_MAX_LEVEL}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleUpgradeSlime(slime.id)}
                        disabled={!canUpgrade}
                        className="lobby-cmd-btn flex-1 py-1.5 px-2 rounded bg-amber-500 hover:bg-amber-400 text-[10px] font-black text-slate-950 flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed tabular-nums"
                      >
                        <ArrowUp className="w-3 h-3 stroke-[3] shrink-0" />
                        <span>
                          {dups}/{duplicatesRequired} Dup + {gemsCost}G
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export const LobbyModalOverlay: React.FC<{
  modal: 'announcements' | 'mail' | 'settings';
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  onClaimMail: (mailId: string) => void;
  onClose: () => void;
}> = ({ modal, profile, onUpdateProfile, onClaimMail, onClose }) => {
  const [settingsTab, setSettingsTab] = useState<'gameplay' | 'audio'>('gameplay');
  const [bpNotice, setBpNotice] = useState<string | null>(null);

  const toggleSetting = (key: 'showDamageNumbers' | 'showRangeRing' | 'lowFxMode') => {
    setBpNotice(null);
    const nextVal = !profile.settings[key];
    soundFx.playToggle(nextVal);
    onUpdateProfile({
      ...profile,
      settings: { ...profile.settings, [key]: nextVal },
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={modal}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          soundFx.playModalClose();
          onClose();
        }
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center safe-px py-3 sm:py-4"
    >
      <div className="lobby-hud-panel w-full max-w-md mobile-landscape:max-w-xl rounded-2xl p-4 sm:p-5 mobile-landscape:p-3.5 max-h-[88dvh] overflow-y-auto text-white">
        <div className="flex items-center justify-between mb-3.5 mobile-landscape:mb-2.5">
          <div className="flex items-center gap-2">
            {modal === 'announcements' && <Bell className="w-5 h-5 text-amber-300" />}
            {modal === 'mail' && <Mail className="w-5 h-5 text-sky-300" />}
            {modal === 'settings' && <Settings className="w-5 h-5 text-purple-300" />}
            <h2 className="font-display text-lg sm:text-xl font-bold text-white capitalize">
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
            className="lobby-icon-tile w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center hover:brightness-115 cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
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
            {profile.mail.length === 0 ? (
              <div className="rounded-2xl bg-slate-800/70 border border-slate-700 p-6 text-center space-y-1.5">
                <Mail className="w-8 h-8 text-slate-500 mx-auto" />
                <div className="font-display text-base font-bold text-slate-200">
                  Mailbox is Empty
                </div>
                <p className="text-xs text-slate-400">
                  Messages and rewards from the Game Master will appear here.
                </p>
              </div>
            ) : (
              profile.mail.map((m) => (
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
              ))
            )}
          </div>
        )}

        {modal === 'settings' && (
          <div className="space-y-3.5">
            {/* Settings Category Tabs */}
            <div
              role="tablist"
              aria-label="Settings Categories"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-950/90 border border-slate-700/80"
            >
              {(
                [
                  { id: 'gameplay', label: 'Gameplay' },
                  { id: 'audio', label: 'Audio & GFX' },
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
                    className={`py-2 px-3 rounded-xl text-xs font-black cursor-pointer ${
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
                {!profile.hasEarnerPass && (
                  <div className="rounded-2xl bg-amber-950/45 border border-amber-400/35 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-amber-200">
                    <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
                    <span className="font-semibold">
                      <strong className="font-black">SlimePass</strong> required to unlock ×2 Battle Speed.
                    </span>
                  </div>
                )}

                {bpNotice && (
                  <div
                    role="alert"
                    className="rounded-xl bg-rose-950/75 border border-rose-400/50 px-3 py-2 text-xs font-bold text-rose-200"
                  >
                    {bpNotice}
                  </div>
                )}

                {/* Default Battle Speed (x2 requires SlimePass) */}
                <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FastForward className="w-5 h-5 text-amber-300 shrink-0" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-extrabold text-white">Default Battle Speed</span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/40 text-[10px] font-black text-amber-200">
                          ×2 SlimePass
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-slate-400">
                        {profile.hasEarnerPass
                          ? 'Starting wave pace on Infinity entry'
                          : '×2 speed requires SlimePass'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-700 shrink-0">
                    {([1, 2] as const).map((spd) => {
                      const locked = spd === 2 && !profile.hasEarnerPass;
                      const active =
                        spd === 1
                          ? !profile.hasEarnerPass || profile.settings.defaultBattleSpeed === 1
                          : profile.hasEarnerPass && profile.settings.defaultBattleSpeed === 2;
                      return (
                        <button
                          key={spd}
                          type="button"
                          aria-label={locked ? 'Battle Speed x2 (Requires SlimePass)' : `Battle Speed x${spd}`}
                          onClick={() => {
                            if (locked) {
                              soundFx.playError();
                              setBpNotice('SlimePass required to activate ×2 Battle Speed. Unlock in Slime Shop.');
                              return;
                            }
                            setBpNotice(null);
                            soundFx.playSpeedToggle(spd);
                            onUpdateProfile({
                              ...profile,
                              settings: { ...profile.settings, defaultBattleSpeed: spd },
                            });
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs font-black flex items-center gap-1 tabular-nums ${
                            locked
                              ? 'text-slate-500 bg-slate-900/80 cursor-not-allowed'
                              : active
                                ? 'bg-amber-400 text-amber-950 cursor-pointer'
                                : 'text-slate-400 hover:text-white cursor-pointer'
                          }`}
                        >
                          {locked && <Lock className="w-3 h-3 shrink-0" />}
                          <span>×{spd}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Range Ring (Free) */}
                <button
                  type="button"
                  onClick={() => toggleSetting('showRangeRing')}
                  className="w-full rounded-2xl bg-slate-800/90 border border-slate-700 p-3.5 flex items-center justify-between gap-3 cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Crosshair className="w-5 h-5 text-emerald-300 shrink-0" />
                    <div className="min-w-0">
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
          </div>
        )}
      </div>
    </div>
  );
};
