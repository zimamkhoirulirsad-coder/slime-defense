import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronRight,
  Compass,
  Crown,
  Gift,
  Infinity as InfinityIcon,
  Mail,
  Megaphone,
  Settings,
  ShoppingBag,
  Sparkles,
  Swords,
  Users,
} from './PixelIcons';
import lobbyBgUrl from '../assets/images/lobby_background.png';
import {
  SLIME_UPGRADE_MAX_LEVEL,
  getCommanderLevelInfo,
  getNextTicketCountdownSeconds,
  getSlimeUpgradeCost,
  isStarterSlime,
} from '../game/economy';
import { SLIME_CATALOG, SLIME_MAP } from '../game/slimeCatalog';
import { soundFx } from '../game/sound';
import type { GameScreen, PlayerProfile } from '../game/types';
import {
  CoinIcon,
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
  onOpenModal: (modal: 'announcements' | 'mail' | 'settings' | 'leaderboard') => void;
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
  const [showTicketPopover, setShowTicketPopover] = useState(false);
  const avatarSlime = SLIME_MAP[profile.avatarSlimeId] ?? SLIME_MAP.frost_blossom;

  const claimableQuests = profile.quests.filter((q) => !q.claimed && q.progress >= q.target).length;
  const unreadMail = profile.mail.filter((m) => !m.claimed).length;
  const ownedCount = Object.keys(profile.ownedSlimes).length;

  const readyUpgrades = SLIME_CATALOG.filter((slime) => {
    if (isStarterSlime(slime.id)) return false;
    const ownedData = profile.ownedSlimes[slime.id];
    if (!ownedData) return false;
    const lv = Math.max(1, ownedData.level ?? 1);
    if (lv >= SLIME_UPGRADE_MAX_LEVEL) return false;
    const { duplicatesRequired, gemsCost } = getSlimeUpgradeCost(lv, slime.rarity);
    return (ownedData.duplicates ?? 0) >= duplicatesRequired && profile.gems >= gemsCost;
  }).length;

  // Commander level derived from real progression with scaling XP per level
  const commanderLevel = getCommanderLevelInfo(profile).level;

  const heroSlime = SLIME_MAP.sunny_hero;
  const iceSlime = SLIME_MAP.frost_blossom;
  const fireSlime = SLIME_MAP.ember_pup;

  const handleTapShowcaseSlime = (id: string) => {
    soundFx.playPop();
    setBouncedSlime(id);
    setTimeout(() => setBouncedSlime((cur) => (cur === id ? null : cur)), 1350);
  };

  return (
    <div
      className={`pixel-lobby relative w-full overflow-hidden flex flex-col justify-between bg-[#0a1029] text-white select-none ${
        compactMobileLayout ? 'h-full' : 'h-[100dvh]'
      }`}
    >
      {/* FULL-BLEED 1754x897 PIXEL-ART FORTRESS STAGE + PEDESTAL-ANCHORED SLIMES & LOGO */}
      <div
        className="absolute inset-0 flex items-center justify-start sm:justify-center mobile-landscape:justify-center overflow-hidden"
        style={{ containerType: 'size' }}
      >
        <div
          className="relative shrink-0 -ml-[6%] sm:ml-0 mobile-landscape:ml-0"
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
          <div style={{ left: '29.6%', top: '34%', width: '32%' }} className="pixel-lobby-logo pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-10 text-center">
            <span className="pixel-eyebrow">THE GUARDIAN CHRONICLES</span>
            <h1 className="pixel-asset-title"><img src="/assets/logo.png" alt="Slime Defense" draggable={false} /></h1>
          </div>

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
            {bouncedSlime === iceSlime.id && (
              <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded bg-[#0c1b3a] border-2 border-sky-300 text-[9px] sm:text-[10px] font-black text-sky-200 shadow-[0_2px_0_#050814] animate-float-bubble z-20">
                FREEZE!
              </div>
            )}
            <button
              type="button"
              onClick={() => handleTapShowcaseSlime(iceSlime.id)}
              aria-label={`Tap ${iceSlime.name}`}
              className={`w-full h-full cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-sky-300 ${
                bouncedSlime === iceSlime.id ? '-translate-y-3 scale-115' : 'hover:scale-108 active:scale-95'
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
            {bouncedSlime === heroSlime.id && (
              <>
                <span className="pointer-events-none absolute inset-0 rounded-full border-2 border-amber-300 motion-pulse-ring" />
                <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded bg-[#2e1e04] border-2 border-amber-300 text-[9px] sm:text-[10px] font-black text-amber-200 shadow-[0_2px_0_#050814] animate-float-bubble z-20">
                  CHAIN VOLT! ★5
                </div>
              </>
            )}
            <button
              type="button"
              onClick={() => handleTapShowcaseSlime(heroSlime.id)}
              aria-label={`Tap ${heroSlime.name}`}
              className={`relative w-full h-full cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-amber-300 ${
                bouncedSlime === heroSlime.id ? '-translate-y-4 scale-115' : 'hover:scale-108 active:scale-95'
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
            {bouncedSlime === fireSlime.id && (
              <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded bg-[#2d0a12] border-2 border-rose-300 text-[9px] sm:text-[10px] font-black text-rose-200 shadow-[0_2px_0_#050814] animate-float-bubble z-20">
                BURN!
              </div>
            )}
            <button
              type="button"
              onClick={() => handleTapShowcaseSlime(fireSlime.id)}
              aria-label={`Tap ${fireSlime.name}`}
              className={`w-full h-full cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-rose-300 ${
                bouncedSlime === fireSlime.id ? '-translate-y-3 scale-115' : 'hover:scale-108 active:scale-95'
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
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#050918]/65 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-[#060a1d]/30 to-transparent" />
      </div>

      {/* ================================================================ */}
      {/* TOP BAR HUD: Pixel-Bevel Profile, Interactive Currencies & Tools */}
      {/* ================================================================ */}
      <header className="relative z-20 w-full max-w-[1360px] mx-auto safe-px pt-2 sm:pt-3 mobile-landscape:pt-1.5 flex items-start justify-between gap-2 sm:gap-3">
        {/* TOP-LEFT: Pixel Profile Card + 3 Compact Buff/Pass Tiles */}
        <div className="flex flex-col items-start gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onNavigate('profile');
            }}
            aria-label={`Open profile for ${profile.nickname || 'New Tamer'}`}
            className="group lobby-hud-panel rounded-md flex items-center gap-2 px-2 py-1 sm:px-2.5 sm:py-1.5 mobile-landscape:py-1 min-w-0 max-w-[175px] sm:max-w-[235px] hover:brightness-115 active:translate-y-[2px] transition cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <div className="relative w-7 h-7 sm:w-9 sm:h-9 mobile-landscape:w-7 mobile-landscape:h-7 rounded bg-gradient-to-b from-emerald-500 to-emerald-700 border-2 border-[#060916] shadow-[inset_1px_1px_0_rgba(255,255,255,0.45)] flex items-center justify-center overflow-hidden shrink-0">
              <SlimeSprite slime={avatarSlime} size={24} visualTier={1} staticMode />
            </div>
            <div className="min-w-0 text-left leading-tight">
              <div className="text-[11px] sm:text-xs font-black text-white truncate drop-shadow-[0_1.5px_0_rgba(6,9,22,0.95)]">
                {profile.nickname || 'New Tamer'}
              </div>
              <div className="text-[9px] sm:text-[10px] font-black text-amber-300 tabular-nums">
                Lv.{commanderLevel}
              </div>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-amber-300/80 group-hover:translate-x-0.5 transition-transform shrink-0 hidden sm:block" />
          </button>

          {/* 3 Compact Pixel Status Micro-Pills (ATK Buff / Gold Buff / Slime Pass) */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onNavigate('shop');
              }}
              title={`Operator ATK Lv.${profile.operatorAtkLevel ?? 0}/5 (+${(profile.operatorAtkLevel ?? 0) * 5}% ATK) — Tap to upgrade`}
              className={`h-5 px-1.5 rounded border-2 border-[#060916] shadow-[inset_1px_1px_0_rgba(255,255,255,0.22),0_2px_0_#050814] flex items-center gap-1 cursor-pointer transition hover:brightness-120 active:translate-y-[1px] ${
                (profile.operatorAtkLevel ?? 0) > 0
                  ? 'bg-[#2a193d] text-rose-300'
                  : 'bg-[#111936] text-slate-300'
              }`}
            >
              <Swords className="w-2.5 h-2.5 shrink-0" />
              <span className="text-[8px] font-black leading-none tabular-nums">
                +{(profile.operatorAtkLevel ?? 0) * 5}%
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onNavigate('shop');
              }}
              title={`Operator Gold Lv.${profile.operatorGoldLevel ?? 0}/5 (+${(profile.operatorGoldLevel ?? 0) * 5}% Gold) — Tap to upgrade`}
              className={`h-5 px-1.5 rounded border-2 border-[#060916] shadow-[inset_1px_1px_0_rgba(255,255,255,0.22),0_2px_0_#050814] flex items-center gap-1 cursor-pointer transition hover:brightness-120 active:translate-y-[1px] ${
                (profile.operatorGoldLevel ?? 0) > 0
                  ? 'bg-[#2e2412] text-amber-300'
                  : 'bg-[#111936] text-slate-300'
              }`}
            >
              <CoinIcon className="w-3 h-3 shrink-0" />
              <span className="text-[8px] font-black leading-none tabular-nums">
                +{(profile.operatorGoldLevel ?? 0) * 5}%
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onNavigate('exchange');
              }}
              title={profile.hasEarnerPass ? 'Slime Pass Active (2x Speed & Cashout)' : 'Unlock Slime Pass in Exchange'}
              className={`h-5 px-1.5 rounded border-2 border-[#060916] shadow-[inset_1px_1px_0_rgba(255,255,255,0.28),0_2px_0_#050814] flex items-center gap-1 cursor-pointer transition hover:brightness-120 active:translate-y-[1px] ${
                profile.hasEarnerPass
                  ? 'bg-[#6b460c] text-amber-200'
                  : 'bg-[#111936] text-slate-300'
              }`}
            >
              <Sparkles className="w-2.5 h-2.5 shrink-0" />
              <span className="text-[8px] font-black leading-none">
                {profile.hasEarnerPass ? '2X' : 'PASS'}
              </span>
            </button>
          </div>
        </div>

        {/* TOP-RIGHT: Interactive Currency Counters + Utility Icon Tiles */}
        <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap sm:flex-nowrap mobile-landscape:flex-nowrap justify-end">
          {/* Tickets (tap for regen details) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setShowTicketPopover((prev) => !prev);
              }}
              className="lobby-resource-pill rounded-md h-8 sm:h-10 mobile-landscape:h-8 px-2 sm:px-3 flex items-center gap-1.5 hover:brightness-120 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
              title="Tap for ticket recharge timer"
            >
              <TicketIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="text-[11px] sm:text-sm mobile-landscape:text-xs font-black text-white tabular-nums whitespace-nowrap">
                {profile.tickets}/{profile.maxTickets}
              </span>
              {profile.tickets < profile.maxTickets && (
                <span className="hidden md:inline px-1.5 py-0.5 rounded bg-cyan-400/15 border border-cyan-300/30 text-[9px] font-black text-cyan-200 tabular-nums leading-none">
                  <TicketCountdownText profile={profile} externalNowMs={nowMs} />
                </span>
              )}
            </button>

            {showTicketPopover && (
              <div className="pixel-panel absolute right-0 top-full mt-1.5 w-48 p-2.5 z-40 space-y-2 text-left">
                <div className="flex items-center justify-between text-[10px] font-black text-amber-300">
                  <span>ENTRY TICKETS</span>
                  <span className="tabular-nums">
                    {profile.tickets}/{profile.maxTickets}
                  </span>
                </div>
                <div className="text-[10px] font-bold text-slate-300">
                  {profile.tickets < profile.maxTickets ? (
                    <TicketCountdownText profile={profile} externalNowMs={nowMs} prefix="Next +1 ticket: " />
                  ) : (
                    'Tickets Full · Ready for Infinite!'
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setShowTicketPopover(false);
                    onNavigate('shop');
                  }}
                  className="btn-gloss-yellow w-full py-1 rounded text-[10px] font-black text-slate-950 cursor-pointer"
                >
                  Get Tickets in Shop
                </button>
              </div>
            )}
          </div>

          {/* Orichalcum (tap to open Exchange) */}
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onNavigate('exchange');
            }}
            className="lobby-resource-pill rounded-md h-8 sm:h-10 mobile-landscape:h-8 px-2 sm:px-3 flex items-center gap-1.5 hover:brightness-120 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
            title="Exchange Crystal → USDC"
          >
            <OrichalcumIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="text-[11px] sm:text-sm mobile-landscape:text-xs font-black text-white tabular-nums whitespace-nowrap">
              {profile.orichalcum.toLocaleString()}
            </span>
          </button>

          {/* Gems (tap to open Slime Gacha) */}
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onNavigate('roulette');
            }}
            className="lobby-resource-pill rounded-md h-8 sm:h-10 mobile-landscape:h-8 px-2 sm:px-3 flex items-center gap-1.5 hover:brightness-120 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
            title="Spin Slime Gacha with Gems"
          >
            <GemIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="text-[11px] sm:text-sm mobile-landscape:text-xs font-black text-white tabular-nums whitespace-nowrap">
              {profile.gems.toLocaleString()}
            </span>
          </button>

          <div aria-hidden="true" className="w-px h-5 bg-white/20 mx-0.5 hidden sm:block" />

          {/* Leaderboard Button */}
          <button
            type="button"
            onClick={() => {
              soundFx.playModalOpen();
              onOpenModal('leaderboard');
            }}
            aria-label="Leaderboard"
            title="Global Leaderboard"
            className="lobby-icon-tile rounded-md w-8 h-8 sm:w-10 sm:h-10 mobile-landscape:w-8 mobile-landscape:h-8 flex items-center justify-center hover:brightness-120 transition cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <Crown className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-amber-300 stroke-[2.2]" />
          </button>

          {/* Announcements Button */}
          <button
            type="button"
            onClick={() => {
              soundFx.playModalOpen();
              onOpenModal('announcements');
            }}
            aria-label="Announcements"
            title="Announcements & Events"
            className="lobby-icon-tile rounded-md w-8 h-8 sm:w-10 sm:h-10 mobile-landscape:w-8 mobile-landscape:h-8 flex items-center justify-center hover:brightness-120 transition cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <Megaphone className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-amber-300 stroke-[2.2]" />
          </button>

          {/* Mail Modal Button */}
          <button
            type="button"
            onClick={() => {
              soundFx.playModalOpen();
              onOpenModal('mail');
            }}
            aria-label="Mailbox"
            title="Mailbox"
            className="lobby-icon-tile relative rounded-md w-8 h-8 sm:w-10 sm:h-10 mobile-landscape:w-8 mobile-landscape:h-8 flex items-center justify-center hover:brightness-120 transition cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <Mail className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-slate-100 stroke-[2.2]" />
            {unreadMail > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded bg-rose-500 border-2 border-[#060916] text-[9px] font-black text-white flex items-center justify-center shadow">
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
            className="lobby-icon-tile rounded-md w-8 h-8 sm:w-10 sm:h-10 mobile-landscape:w-8 mobile-landscape:h-8 flex items-center justify-center hover:brightness-120 transition cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <Settings className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-slate-100 stroke-[2.2]" />
          </button>
        </div>
      </header>

      {/* ================================================================ */}
      {/* CENTER STAGE: Compact Pixel Mode Banners (Responsive All Sizes)  */}
      {/* ================================================================ */}
      <main className="pointer-events-none relative z-20 flex-1 min-h-0 w-full max-w-[1360px] mx-auto safe-px py-1.5 sm:py-2 flex items-end justify-center sm:items-center sm:justify-end mobile-landscape:items-center mobile-landscape:justify-end">
        <section
          aria-label="Game Modes"
          className="pointer-events-auto w-full max-w-[310px] sm:w-[295px] md:w-[330px] mobile-landscape:w-[255px] flex flex-col gap-2 sm:gap-2.5 mobile-landscape:gap-2"
        >
          <div className="pixel-mode-heading"><span>CHOOSE YOUR ADVENTURE</span><small>THE KINGDOM NEEDS YOU</small></div>
          {/* Banner 1: INFINITE (Primary Hero Banner) */}
          <button
            type="button"
            data-start="true"
            onClick={onStartBattle}
            disabled={profile.tickets < 1}
            className={`group lobby-infinite-cta rounded-lg h-12 sm:h-14 mobile-landscape:h-11 px-2 sm:px-3 flex items-center justify-between gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-white ${
              promoPressingStart
                ? 'scale-95 translate-y-1 brightness-110 ring-4 ring-white/80'
                : 'hover:brightness-108'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {/* Crisp Pixel Bastion Socket */}
              <span className="w-8 h-8 sm:w-10 sm:h-10 mobile-landscape:w-8 mobile-landscape:h-8 rounded-md bg-gradient-to-b from-[#293c74] to-[#111936] border-2 border-[#451a03] shadow-[inset_1px_1px_0_rgba(255,255,255,0.35),0_2px_0_#451a03] flex items-center justify-center shrink-0">
                <InfinityIcon className="w-4.5 h-4.5 sm:w-5.5 sm:h-5.5 text-amber-300 stroke-[2.75]" />
              </span>

              <span className="text-sm sm:text-lg mobile-landscape:text-sm font-black tracking-wide text-[#2f1503] leading-none drop-shadow-[0_1px_0_rgba(255,255,255,0.65)] truncate">
                INFINITE
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <div className="flex items-center gap-1 px-1.5 py-0.5 sm:px-2 sm:py-1 rounded bg-[#451a03]/92 border border-[#78350f] shadow-[inset_1px_1px_0_rgba(0,0,0,0.45)]">
                <Crown className="w-3 h-3 text-amber-300 shrink-0" />
                <span className="text-[10px] sm:text-[11px] font-black text-amber-100 tabular-nums whitespace-nowrap">
                  Rd {profile.bestRound}
                </span>
                <span className="w-px h-2.5 bg-amber-500/35" />
                <span className="inline-flex items-center gap-0.5 text-[10px] sm:text-[11px] font-black text-amber-300 tabular-nums">
                  <TicketIcon className="w-3 h-3" />
                  1
                </span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-[#451a03] group-hover:translate-x-0.5 transition-transform shrink-0" />
            </div>
          </button>

          {/* Banner 2: SLIME GACHA (Secondary Mode Banner) */}
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onNavigate('roulette');
            }}
            className="group lobby-cmd-btn rounded-lg h-12 sm:h-14 mobile-landscape:h-11 px-2 sm:px-3 flex items-center justify-between gap-2 cursor-pointer hover:brightness-112 focus-visible:outline-2 focus-visible:outline-amber-300"
            style={{
              background: 'linear-gradient(180deg, #9333ea 0%, #7e22ce 55%, #581c87 100%)',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              {/* Crisp Pixel Gacha Socket (matches INFINITE socket geometry) */}
              <span className="w-8 h-8 sm:w-10 sm:h-10 mobile-landscape:w-8 mobile-landscape:h-8 rounded-md bg-gradient-to-b from-[#452080] to-[#1e0c3d] border-2 border-[#2e1065] shadow-[inset_1px_1px_0_rgba(216,180,254,0.45),0_2px_0_#2e1065] flex items-center justify-center shrink-0">
                <Compass className="w-4.5 h-4.5 sm:w-5.5 sm:h-5.5 text-amber-300 stroke-[2.5]" />
              </span>

              <span className="text-sm sm:text-lg mobile-landscape:text-sm font-black tracking-wide text-white leading-none drop-shadow-[0_1.5px_0_rgba(15,23,42,0.9)] truncate">
                SLIME GACHA
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {profile.freeRouletteAvailable ? (
                <span className="px-1.5 py-0.5 rounded bg-gradient-to-b from-amber-300 to-amber-500 border-2 border-[#451a03] text-[9px] sm:text-[10px] font-black text-[#451a03] shadow animate-pulse">
                  FREE
                </span>
              ) : (
                <span className="px-1.5 py-0.5 rounded bg-[#1e0b36]/90 border border-purple-300/35 text-[9px] sm:text-[10px] font-black text-purple-100 tabular-nums">
                  {ownedCount}/{SLIME_CATALOG.length}
                </span>
              )}
              <ChevronRight className="w-3.5 h-3.5 text-purple-100 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </div>
          </button>
        </section>
      </main>

      {/* ================================================================ */}
      {/* BOTTOM DOCK: Upgrade Card (Left) | Pixel Gold Dock (Right)       */}
      {/* ================================================================ */}
      <footer className="relative z-20 w-full max-w-[1360px] mx-auto safe-px pb-2 sm:pb-3 mobile-landscape:pb-1.5 flex flex-col-reverse sm:flex-row mobile-landscape:flex-row items-center sm:items-end justify-between gap-2">
        {/* BOTTOM-LEFT: Slime Upgrade & Deck Card */}
        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onNavigate('upgrade');
          }}
          className="group relative lobby-hud-panel rounded-md w-full max-w-[310px] sm:w-auto px-2 py-1 sm:px-2.5 sm:py-1.5 flex items-center justify-between sm:justify-start gap-2 border-2 border-amber-400/80 hover:brightness-115 active:translate-y-[2px] transition cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 shrink-0"
        >
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 shrink-0">
              {(profile.equippedDeckIds ?? []).slice(0, 3).map((id) => {
                const def = SLIME_MAP[id];
                if (!def) return null;
                return (
                  <div
                    key={id}
                    className={`pixel-rarity-${def.rarity} w-6 h-6 sm:w-7 sm:h-7 rounded flex items-center justify-center`}
                  >
                    <SlimeSprite slime={def} size={18} staticMode />
                  </div>
                );
              })}
            </div>
            <div className="text-left leading-tight flex items-center gap-1.5">
              <span className="text-[11px] sm:text-xs font-black text-amber-300 tracking-wide whitespace-nowrap">
                SLIME UPGRADE
              </span>
              {readyUpgrades > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-500 border border-[#060916] text-[8px] font-black text-slate-950 leading-none">
                  {readyUpgrades} READY
                </span>
              )}
            </div>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-amber-300/85 group-hover:translate-x-0.5 transition-transform shrink-0" />
        </button>

        {/* BOTTOM-RIGHT: Crisp Pixel Gold Dock (Quests | Shop | Exchange | Referral) */}
        <nav
          aria-label="Economy & Progression"
          className="pixel-dock-gold rounded-md w-full max-w-[340px] sm:w-auto flex items-center justify-around sm:justify-center gap-0.5 sm:gap-1 px-1.5 sm:px-3 py-1"
        >
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onNavigate('quests');
            }}
            className="pixel-dock-gold-item relative flex flex-col items-center justify-center min-w-[48px] sm:min-w-[60px] px-1.5 py-0.5 rounded hover:bg-white/25 cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
          >
            <Gift className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-[#451a03]" />
            <span className="text-[9px] sm:text-[10px] font-black text-[#2f1503] tracking-wide leading-tight mt-0.5">
              QUESTS
            </span>
            {claimableQuests > 0 && (
              <span className="absolute -top-1.5 right-0.5 min-w-[15px] h-[15px] px-1 rounded bg-rose-500 border-2 border-[#451a03] text-[8px] font-black text-white flex items-center justify-center shadow">
                {claimableQuests}
              </span>
            )}
          </button>

          <span aria-hidden="true" className="w-[2px] h-6 bg-[#6b3c0d]/45" />

          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onNavigate('shop');
            }}
            className="pixel-dock-gold-item flex flex-col items-center justify-center min-w-[48px] sm:min-w-[60px] px-1.5 py-0.5 rounded hover:bg-white/25 cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
          >
            <ShoppingBag className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-[#451a03]" />
            <span className="text-[9px] sm:text-[10px] font-black text-[#2f1503] tracking-wide leading-tight mt-0.5">
              SHOP
            </span>
          </button>

          <span aria-hidden="true" className="w-[2px] h-6 bg-[#6b3c0d]/45" />

          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onNavigate('exchange');
            }}
            className="pixel-dock-gold-item flex flex-col items-center justify-center min-w-[48px] sm:min-w-[60px] px-1.5 py-0.5 rounded hover:bg-white/25 cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
          >
            <ArrowLeftRight className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-[#451a03]" />
            <span className="text-[9px] sm:text-[10px] font-black text-[#2f1503] tracking-wide leading-tight mt-0.5">
              EXCHANGE
            </span>
          </button>

          <span aria-hidden="true" className="w-[2px] h-6 bg-[#6b3c0d]/45" />

          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onNavigate('referral');
            }}
            className="pixel-dock-gold-item flex flex-col items-center justify-center min-w-[48px] sm:min-w-[60px] px-1.5 py-0.5 rounded hover:bg-white/25 cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
          >
            <Users className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-[#451a03]" />
            <span className="text-[9px] sm:text-[10px] font-black text-[#2f1503] tracking-wide leading-tight mt-0.5">
              REFERRAL
            </span>
          </button>
        </nav>
      </footer>
    </div>
  );
};
