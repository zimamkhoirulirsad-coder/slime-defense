import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpCircle,
  ChevronRight,
  Compass,
  Crown,
  Gift,
  Infinity as InfinityIcon,
  Mail,
  Megaphone,
  Settings,
  Shield,
  ShoppingBag,
  Swords,
} from 'lucide-react';
import lobbyBgUrl from '../assets/images/lobby_background.png';
import { INITIAL_ANNOUNCEMENTS, getNextTicketCountdownSeconds } from '../game/economy';
import { SLIME_MAP } from '../game/slimeCatalog';
import { soundFx } from '../game/sound';
import type { GameScreen, PlayerProfile } from '../game/types';
import { shortenWalletAddress } from '../game/walletClient';
import {
  GemIcon,
  OrichalcumIcon,
  SlimeSprite,
  TicketIcon,
} from './SlimeSprite';

interface LobbyScreenProps {
  profile: PlayerProfile;
  nowMs?: number;
  onStartBattle: () => void;
  onNavigate: (screen: GameScreen) => void;
  onOpenModal: (modal: 'announcements' | 'mail' | 'settings') => void;
  compactMobileLayout?: boolean;
  promoPressingStart?: boolean;
}

const TicketCountdownText: React.FC<{
  profile: PlayerProfile;
  externalNowMs?: number;
  prefix?: string;
  suffix?: string;
}> = ({ profile, externalNowMs, prefix = '', suffix = '' }) => {
  const [tickNow, setTickNow] = useState(() => Date.now());
  const needsTick = externalNowMs === undefined && profile.tickets < profile.maxTickets;

  useEffect(() => {
    if (!needsTick) return;
    const id = window.setInterval(() => setTickNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [needsTick]);

  const countdownSec = getNextTicketCountdownSeconds(profile, externalNowMs ?? tickNow);
  const label =
    countdownSec > 0
      ? `${Math.floor(countdownSec / 60)}:${String(countdownSec % 60).padStart(2, '0')}`
      : 'FULL';

  return <>{prefix}{label}{suffix}</>;
};

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  profile,
  nowMs,
  onStartBattle,
  onNavigate,
  onOpenModal,
  compactMobileLayout = false,
  promoPressingStart = false,
}) => {
  const [bouncedSlime, setBouncedSlime] = useState<string | null>(null);
  const avatarSlime = SLIME_MAP[profile.avatarSlimeId] ?? SLIME_MAP.frost_blossom;

  const claimableQuests = profile.quests.filter((q) => !q.claimed && q.progress >= q.target).length;
  const completedQuests = profile.quests.filter((q) => q.progress >= q.target).length;
  const unreadMail = profile.mail.filter((m) => !m.claimed).length;
  const latestNews = INITIAL_ANNOUNCEMENTS[0];

  // Commander level & XP bar derived from real progression
  const totalXp = profile.totalKills * 10 + profile.totalBattles * 60 + profile.bestRound * 120;
  const commanderLevel = Math.max(1, Math.floor(totalXp / 1000) + 1);
  const currentLevelXp = totalXp % 1000;
  const xpProgressPct = Math.min(100, Math.round((currentLevelXp / 1000) * 100));

  const heroSlime = SLIME_MAP.sunny_hero;
  const iceSlime = SLIME_MAP.frost_blossom;
  const fireSlime = SLIME_MAP.ember_pup;

  const handleTapShowcaseSlime = (id: string) => {
    soundFx.playPop();
    setBouncedSlime(id);
    setTimeout(() => setBouncedSlime((cur) => (cur === id ? null : cur)), 420);
  };

  return (
    <div
      className={`relative w-full overflow-hidden flex flex-col justify-between bg-[#0a1029] text-white select-none ${
        compactMobileLayout ? 'h-full' : 'h-[100dvh]'
      }`}
    >
      {/* FULL-BLEED 1754x897 PIXEL-ART FORTRESS STAGE + PEDESTAL-ANCHORED SLIMES & LOGO */}
      <div
        className="absolute inset-0 flex items-center justify-center overflow-hidden"
        style={{ containerType: 'size' }}
      >
        <div
          className="relative shrink-0"
          style={{
            width: 'max(100cqw, calc(100cqh * 1754 / 897))',
            aspectRatio: '1754 / 897',
          }}
        >
          <img
            src={lobbyBgUrl}
            alt="Moonlit pixel-art stone fortress with lantern, grassy pedestal, and pine mountains"
            draggable={false}
            className="w-full h-full object-fill [image-rendering:pixelated] pointer-events-none"
          />

          {/* SLIME DEFENSE Emblem anchored in starry sky above pedestal */}
          <img
            src="/assets/logo.png"
            alt="Slime Defense"
            draggable={false}
            style={{ left: '28.5%', top: '36.5%', width: '28.5%' }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-10 h-auto object-contain drop-shadow-[0_10px_20px_rgba(5,9,26,0.9)]"
          />

          {/* Warm golden aura on the grassy stone pedestal */}
          <span
            aria-hidden="true"
            style={{
              left: '29.6%',
              bottom: '22.5%',
              width: '24%',
              height: '9%',
              background:
                'radial-gradient(ellipse at center, rgba(254,240,138,0.58) 0%, rgba(250,204,21,0.22) 55%, transparent 80%)',
            }}
            className="pointer-events-none absolute -translate-x-1/2 rounded-full blur-sm z-10"
          />

          {/* Left Blue Ice Slime standing on left grass of stone pedestal */}
          <div
            style={{ left: '20.2%', bottom: '24.6%', width: '6.8%', aspectRatio: '1 / 1' }}
            className="absolute -translate-x-1/2 z-10 flex items-center justify-center"
          >
            <button
              type="button"
              onClick={() => handleTapShowcaseSlime(iceSlime.id)}
              aria-label={iceSlime.name}
              className={`w-full h-full cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-sky-300 ${
                bouncedSlime === iceSlime.id ? '-translate-y-3 scale-110' : 'hover:scale-105'
              }`}
            >
              <SlimeSprite
                slime={iceSlime}
                size="100%"
                visualTier={1}
                glow
                animate
                animationDelay="0.25s"
              />
            </button>
          </div>

          {/* Center Giant Glowing Golden Hero Slime standing center-stage on pedestal */}
          <div
            style={{ left: '29.6%', bottom: '24.0%', width: '10.4%', aspectRatio: '1 / 1' }}
            className="absolute -translate-x-1/2 z-10 flex items-center justify-center"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-3 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(254,240,138,0.75) 0%, rgba(250,204,21,0.32) 48%, transparent 72%)',
              }}
            />
            <button
              type="button"
              onClick={() => handleTapShowcaseSlime(heroSlime.id)}
              aria-label={heroSlime.name}
              className={`relative w-full h-full cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-amber-300 ${
                bouncedSlime === heroSlime.id ? '-translate-y-4 scale-110' : 'hover:scale-105'
              }`}
            >
              <SlimeSprite slime={heroSlime} size="100%" visualTier={5} glow animate />
            </button>
          </div>

          {/* Right Red Fire Slime standing on right grass of stone pedestal */}
          <div
            style={{ left: '38.6%', bottom: '24.6%', width: '6.6%', aspectRatio: '1 / 1' }}
            className="absolute -translate-x-1/2 z-10 flex items-center justify-center"
          >
            <button
              type="button"
              onClick={() => handleTapShowcaseSlime(fireSlime.id)}
              aria-label={fireSlime.name}
              className={`w-full h-full cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-rose-300 ${
                bouncedSlime === fireSlime.id ? '-translate-y-3 scale-110' : 'hover:scale-105'
              }`}
            >
              <SlimeSprite
                slime={fireSlime}
                size="100%"
                visualTier={1}
                glow
                animate
                animationDelay="0.5s"
              />
            </button>
          </div>
        </div>

        {/* Subtle top/bottom/right HUD contrast scrims (keeps left lantern & pedestal vibrant!) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#060a1d]/55 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#050918]/55 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-[#060a1d]/35 to-transparent" />
      </div>

      {/* ================================================================ */}
      {/* TOP BAR HUD: Profile Card (Left) | Resources + Mail/Settings (Right) */}
      {/* ================================================================ */}
      <header className="relative z-20 w-full max-w-[1400px] mx-auto safe-px pt-2 sm:pt-3.5 mobile-landscape:pt-2 flex items-center justify-between gap-3">
        {/* TOP-LEFT: Single Unified Profile Entry */}
        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onNavigate('profile');
          }}
          aria-label={`Open profile for ${profile.nickname}`}
          className="group lobby-hud-panel rounded-xl flex items-center gap-2.5 px-2.5 py-1.5 sm:px-3 sm:py-2 mobile-landscape:py-1.5 min-w-0 w-[210px] sm:w-[270px] md:w-[300px] shrink-0 hover:brightness-110 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          <div className="relative w-9 h-9 sm:w-11 sm:h-11 mobile-landscape:w-9 mobile-landscape:h-9 rounded-lg bg-gradient-to-b from-sky-300 to-sky-400 border-2 border-amber-300/90 shadow-inner flex items-center justify-center overflow-hidden shrink-0">
            <SlimeSprite slime={avatarSlime} size={32} visualTier={1} />
          </div>
          <div className="flex-1 min-w-0 text-left">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs sm:text-sm mobile-landscape:text-xs font-black text-white truncate drop-shadow-[0_1.5px_0_rgba(6,9,22,0.95)]">
                {profile.nickname}
              </span>
              <span className="flex items-center gap-0.5 text-[10px] font-bold text-indigo-200/85 shrink-0">
                {profile.walletAddress && (
                  <span className="hidden md:inline tabular-nums">
                    {shortenWalletAddress(profile.walletAddress)}
                  </span>
                )}
                <ChevronRight className="w-3.5 h-3.5 text-amber-300/80 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-[10px] sm:text-[11px] mobile-landscape:text-[10px] font-black text-amber-300 whitespace-nowrap tabular-nums">
                Lv. {commanderLevel}
              </span>
              <div className="flex-1 h-2 rounded-full bg-[#090e22] border border-indigo-400/30 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all"
                  style={{ width: `${Math.max(10, xpProgressPct)}%` }}
                />
              </div>
              <span className="hidden sm:inline mobile-landscape:hidden text-[9px] font-extrabold text-slate-300 tabular-nums whitespace-nowrap">
                {currentLevelXp}/1000
              </span>
            </div>
          </div>
        </button>

        {/* TOP-RIGHT: Read-Only Currency Pills + Mail & Settings (No duplicate Shop/Profile buttons) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Gems */}
          <div
            className="lobby-resource-pill rounded-xl h-9 sm:h-11 mobile-landscape:h-9 px-2.5 sm:px-3 flex items-center gap-1.5"
            title="Gems Balance"
          >
            <GemIcon className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" />
            <span className="text-xs sm:text-sm mobile-landscape:text-xs font-black text-white tabular-nums whitespace-nowrap">
              {profile.gems.toLocaleString()}
            </span>
          </div>

          {/* Orichalcum */}
          <div
            className="lobby-resource-pill rounded-xl h-9 sm:h-11 mobile-landscape:h-9 px-2.5 sm:px-3 flex items-center gap-1.5"
            title="Orichalcum Balance"
          >
            <OrichalcumIcon className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" />
            <span className="text-xs sm:text-sm mobile-landscape:text-xs font-black text-white tabular-nums whitespace-nowrap">
              {profile.orichalcum.toLocaleString()}
            </span>
          </div>

          {/* Tickets */}
          <div
            className="lobby-resource-pill rounded-xl h-9 sm:h-11 mobile-landscape:h-9 px-2.5 sm:px-3 flex items-center gap-1.5"
            title="Infinity Mode Entry Tickets"
          >
            <TicketIcon className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" />
            <span className="text-xs sm:text-sm mobile-landscape:text-xs font-black text-white tabular-nums whitespace-nowrap">
              {profile.tickets}/{profile.maxTickets}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-cyan-400/15 border border-cyan-300/30 text-[9px] font-black text-cyan-200 tabular-nums leading-none">
              <TicketCountdownText profile={profile} externalNowMs={nowMs} />
            </span>
          </div>

          <div aria-hidden="true" className="w-px h-6 bg-white/15 mx-0.5 hidden sm:block" />

          {/* Mail Modal Button */}
          <button
            type="button"
            onClick={() => {
              soundFx.playModalOpen();
              onOpenModal('mail');
            }}
            aria-label="Mailbox"
            title="Mailbox"
            className="lobby-icon-tile relative rounded-xl w-9 h-9 sm:w-11 sm:h-11 mobile-landscape:w-9 mobile-landscape:h-9 flex items-center justify-center hover:brightness-115 transition cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <Mail className="w-4 h-4 sm:w-5 sm:h-5 mobile-landscape:w-4 mobile-landscape:h-4 text-slate-100 stroke-[2.2]" />
            {unreadMail > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 border-2 border-[#090d1e] text-[10px] font-black text-white flex items-center justify-center shadow">
                {unreadMail}
              </span>
            )}
          </button>

          {/* Settings Modal Button */}
          <button
            type="button"
            onClick={() => {
              soundFx.playModalOpen();
              onOpenModal('settings');
            }}
            aria-label="Settings"
            title="Settings"
            className="lobby-icon-tile rounded-xl w-9 h-9 sm:w-11 sm:h-11 mobile-landscape:w-9 mobile-landscape:h-9 flex items-center justify-center hover:brightness-115 transition cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <Settings className="w-4 h-4 sm:w-5 sm:h-5 mobile-landscape:w-4 mobile-landscape:h-4 text-slate-100 stroke-[2.2]" />
          </button>
        </div>
      </header>

      {/* ================================================================ */}
      {/* CENTER STAGE: Right Action Panel (Left stage open for pedestal!) */}
      {/* ================================================================ */}
      <main className="pointer-events-none relative z-20 flex-1 min-h-0 w-full max-w-[1400px] mx-auto safe-px py-1 sm:py-2 flex items-center justify-end">
        {/* RIGHT STAGE: Clean Single-Purpose Action Deck (Zero Duplication) */}
        <section
          aria-label="Game Modes & Economy"
          className="pointer-events-auto w-[48%] min-w-[270px] max-w-[480px] flex flex-col gap-2.5 sm:gap-3 mobile-landscape:gap-1.5"
        >
          {/* Row 1: Arena (Crimson) | Roulette (Purple) */}
          <div className="grid grid-cols-2 gap-2 sm:gap-2.5 mobile-landscape:gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onNavigate('arena');
              }}
              className="group lobby-cmd-btn rounded-xl h-11 sm:h-14 mobile-landscape:h-10 px-3 sm:px-4 flex items-center justify-between cursor-pointer hover:brightness-110 transition"
              style={{
                background: 'linear-gradient(180deg, #e11d48 0%, #be123c 55%, #881337 100%)',
              }}
            >
              <span className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <Swords className="w-4 h-4 sm:w-5 sm:h-5 text-amber-200 shrink-0 drop-shadow-[0_1.5px_0_rgba(15,23,42,0.85)]" />
                <span className="text-left leading-tight min-w-0">
                  <span className="block text-sm sm:text-base mobile-landscape:text-xs font-black text-white truncate drop-shadow-[0_1.5px_0_rgba(15,23,42,0.9)]">
                    Arena
                  </span>
                  <span className="hidden sm:block mobile-landscape:hidden text-[10px] font-bold text-rose-100/85">
                    Coming Soon
                  </span>
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-rose-100/85 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onNavigate('roulette');
              }}
              className="group lobby-cmd-btn relative rounded-xl h-11 sm:h-14 mobile-landscape:h-10 px-3 sm:px-4 flex items-center justify-between cursor-pointer hover:brightness-110 transition"
              style={{
                background: 'linear-gradient(180deg, #9333ea 0%, #7e22ce 55%, #581c87 100%)',
              }}
            >
              <span className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <Compass className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 shrink-0 drop-shadow-[0_1.5px_0_rgba(15,23,42,0.85)]" />
                <span className="text-left leading-tight min-w-0">
                  <span className="block text-sm sm:text-base mobile-landscape:text-xs font-black text-white truncate drop-shadow-[0_1.5px_0_rgba(15,23,42,0.9)]">
                    Slime Gacha
                  </span>
                  <span className="hidden sm:block mobile-landscape:hidden text-[10px] font-bold text-purple-100/85">
                    {profile.freeRouletteAvailable ? 'Free Spin Ready' : 'Unlock Guardians'}
                  </span>
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-purple-100/85 group-hover:translate-x-0.5 transition-transform shrink-0" />
              {profile.freeRouletteAvailable && (
                <span className="pointer-events-none absolute -top-2 right-2.5 px-1.5 py-0.5 rounded bg-gradient-to-b from-amber-300 to-amber-500 border border-[#451a03] text-[9px] font-black text-[#451a03] leading-none shadow">
                  FREE
                </span>
              )}
            </button>
          </div>

          {/* Row 2: Quests (Emerald) | Guild (Slate - Coming Soon) */}
          <div className="grid grid-cols-2 gap-2 sm:gap-2.5 mobile-landscape:gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onNavigate('quests');
              }}
              className="group lobby-cmd-btn relative rounded-xl h-11 sm:h-14 mobile-landscape:h-10 px-3 sm:px-4 flex items-center justify-between cursor-pointer hover:brightness-110 transition"
              style={{
                background: 'linear-gradient(180deg, #22c55e 0%, #16a34a 55%, #15803d 100%)',
              }}
            >
              <span className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <Gift className="w-4 h-4 sm:w-5 sm:h-5 text-amber-200 shrink-0 drop-shadow-[0_1.5px_0_rgba(15,23,42,0.85)]" />
                <span className="text-left leading-tight min-w-0">
                  <span className="block text-sm sm:text-base mobile-landscape:text-xs font-black text-white truncate drop-shadow-[0_1.5px_0_rgba(15,23,42,0.9)]">
                    Quests
                  </span>
                  <span className="hidden sm:block mobile-landscape:hidden text-[10px] font-bold text-emerald-100/90 tabular-nums">
                    {completedQuests}/{profile.quests.length} Completed
                  </span>
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-emerald-100/85 group-hover:translate-x-0.5 transition-transform shrink-0" />
              {claimableQuests > 0 && (
                <span className="pointer-events-none absolute -top-2 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-rose-500 border-2 border-white text-[10px] font-black text-white flex items-center justify-center shadow">
                  {claimableQuests}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onNavigate('guild');
              }}
              className="group lobby-cmd-btn rounded-xl h-11 sm:h-14 mobile-landscape:h-10 px-3 sm:px-4 flex items-center justify-between cursor-pointer hover:brightness-110 transition"
              style={{
                background: 'linear-gradient(180deg, #3b4f7d 0%, #273659 55%, #1a243d 100%)',
              }}
            >
              <span className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 shrink-0 drop-shadow-[0_1.5px_0_rgba(15,23,42,0.85)]" />
                <span className="text-left leading-tight min-w-0">
                  <span className="block text-sm sm:text-base mobile-landscape:text-xs font-black text-white truncate drop-shadow-[0_1.5px_0_rgba(15,23,42,0.9)]">
                    Guild
                  </span>
                  <span className="hidden sm:block mobile-landscape:hidden text-[10px] font-bold text-sky-100/85">
                    {profile.guildId ? 'Daily Supply Ready' : 'Join Order'}
                  </span>
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-sky-100/85 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </button>
          </div>

          {/* Row 3: Primary Hero CTA — INFINITE DEFENSE */}
          <button
            type="button"
            data-start="true"
            onClick={onStartBattle}
            disabled={profile.tickets < 1}
            className={`lobby-infinite-cta rounded-xl w-full h-13 sm:h-16 mobile-landscape:h-11 px-3.5 sm:px-5 flex items-center justify-between gap-2 cursor-pointer transition-transform disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-white ${
              promoPressingStart
                ? 'scale-95 translate-y-1 brightness-110 ring-4 ring-white/80'
                : 'hover:brightness-105'
            }`}
          >
            <div className="flex items-center gap-2 sm:gap-3">
              <InfinityIcon className="w-6 h-6 sm:w-8 sm:h-8 mobile-landscape:w-5 mobile-landscape:h-5 text-[#3b1704] stroke-[2.75] shrink-0" />
              <span className="text-lg sm:text-2xl mobile-landscape:text-base font-black tracking-wide text-[#2f1503] whitespace-nowrap drop-shadow-[0_1px_0_rgba(255,255,255,0.55)]">
                INFINITE PLAY
              </span>
            </div>

            <div className="flex items-center gap-2 px-2.5 py-1 sm:px-3 sm:py-1.5 mobile-landscape:py-0.5 rounded-lg bg-[#451a03]/90 border border-[#78350f] shadow-inner shrink-0">
              <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" />
              <span className="text-xs sm:text-sm mobile-landscape:text-xs font-black text-amber-100 tabular-nums whitespace-nowrap">
                Rd {profile.bestRound}
              </span>
              <span className="w-px h-3.5 bg-amber-500/35" />
              <span className="inline-flex items-center gap-1 text-xs font-black text-amber-300 tabular-nums whitespace-nowrap">
                <TicketIcon className="w-3.5 h-3.5" />
                x1
              </span>
            </div>
          </button>

          {/* Row 4: Slimes Upgrade | Shop | Exchange */}
          <div className="grid grid-cols-3 gap-2 sm:gap-2.5 mobile-landscape:gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onNavigate('upgrade');
              }}
              className="group lobby-cmd-btn rounded-xl h-10 sm:h-12 mobile-landscape:h-9 px-2.5 sm:px-3.5 flex items-center justify-between cursor-pointer hover:brightness-115 transition"
              style={{
                background: 'linear-gradient(180deg, #3b4b7a 0%, #243154 60%, #172038 100%)',
                borderColor: '#f59e0b',
              }}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <ArrowUpCircle className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="text-xs sm:text-sm mobile-landscape:text-xs font-black text-white truncate">
                  Upgrade
                </span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-amber-300/85 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onNavigate('shop');
              }}
              className="group lobby-cmd-btn rounded-xl h-10 sm:h-12 mobile-landscape:h-9 px-2.5 sm:px-3.5 flex items-center justify-between cursor-pointer hover:brightness-115 transition"
              style={{
                background: 'linear-gradient(180deg, #283354 0%, #1a223d 60%, #12182c 100%)',
                borderColor: '#6b5626',
              }}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <ShoppingBag className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="text-xs sm:text-sm mobile-landscape:text-xs font-black text-white truncate">
                  Shop
                </span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-amber-300/85 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onNavigate('exchange');
              }}
              className="group lobby-cmd-btn rounded-xl h-10 sm:h-12 mobile-landscape:h-9 px-2.5 sm:px-3.5 flex items-center justify-between cursor-pointer hover:brightness-115 transition"
              style={{
                background: 'linear-gradient(180deg, #283354 0%, #1a223d 60%, #12182c 100%)',
                borderColor: '#6b5626',
              }}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <ArrowLeftRight className="w-4 h-4 text-cyan-300 shrink-0" />
                <span className="text-xs sm:text-sm mobile-landscape:text-xs font-black text-white truncate">
                  Exchange
                </span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-amber-300/85 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </button>
          </div>
        </section>
      </main>

      {/* ================================================================ */}
      {/* BOTTOM BAR: Single Clean Announcement Pill (No duplicate bottom-right dock!) */}
      {/* ================================================================ */}
      <footer className="relative z-20 w-full max-w-[1400px] mx-auto safe-px pb-2 sm:pb-3.5 mobile-landscape:pb-1.5 flex items-center justify-between pointer-events-none">
        <button
          type="button"
          onClick={() => {
            soundFx.playModalOpen();
            onOpenModal('announcements');
          }}
          className="group pointer-events-auto lobby-hud-panel rounded-xl px-3 py-1.5 sm:px-3.5 sm:py-2 mobile-landscape:py-1 flex items-center gap-2.5 text-left max-w-[290px] sm:max-w-[380px] hover:brightness-110 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          <Megaphone className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="text-[11px] sm:text-xs font-black text-white truncate">
              {profile.tickets < 1
                ? <TicketCountdownText profile={profile} externalNowMs={nowMs} prefix="Tickets regenerating (" suffix=")" />
                : (latestNews?.title ?? 'Welcome to Slime Defense!')}
            </div>
            <div className="text-[9px] sm:text-[11px] mobile-landscape:hidden font-semibold text-slate-300 truncate">
              {profile.tickets < 1
                ? 'Complete Quests or visit Shop for extra tickets'
                : 'Tap to read patch notes & events'}
            </div>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
        </button>
      </footer>
    </div>
  );
};
