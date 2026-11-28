import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Bell,
  Compass,
  Lock,
  Mail,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
} from 'lucide-react';
import { SLIME_MAP } from '../game/slimeCatalog';
import { getNextTicketCountdownSeconds } from '../game/economy';
import { soundFx } from '../game/sound';
import type { GameScreen, PlayerProfile } from '../game/types';
import {
  GemIcon,
  OrichalcumIcon,
  SlimeSprite,
  TicketIcon,
} from './SlimeSprite';

interface LobbyScreenProps {
  profile: PlayerProfile;
  nowMs: number;
  onStartBattle: () => void;
  onNavigate: (screen: GameScreen) => void;
  onOpenModal: (modal: 'announcements' | 'mail' | 'settings') => void;
  compactMobileLayout?: boolean;
  promoPressingStart?: boolean;
}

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
  const avatarSlime = SLIME_MAP[profile.avatarSlimeId] ?? SLIME_MAP.sunny_hero;
  const countdownSec = getNextTicketCountdownSeconds(profile, nowMs);
  const countdownLabel =
    countdownSec > 0
      ? `${Math.floor(countdownSec / 60)}:${String(countdownSec % 60).padStart(2, '0')}`
      : 'FULL';

  const claimableQuests = profile.quests.filter((q) => !q.claimed && q.progress >= q.target).length;
  const unreadMail = profile.mail.filter((m) => !m.claimed).length;

  const heroSlime = SLIME_MAP.sunny_hero;
  const iceSlime = SLIME_MAP.frost_blossom;
  const fireSlime = SLIME_MAP.ember_pup;

  const handleTapShowcaseSlime = (id: string) => {
    soundFx.playPop();
    setBouncedSlime(id);
    setTimeout(() => setBouncedSlime((cur) => (cur === id ? null : cur)), 420);
  };

  const arenaButton = (className: string) => (
    <button
      type="button"
      onClick={() => {
        soundFx.playClick();
        onNavigate('arena');
      }}
      className={`btn-gloss-rose rounded-2xl border-2 border-rose-950/40 flex items-center justify-center gap-1.5 cursor-pointer transition-transform hover:scale-105 ${className}`}
    >
      <Award className="w-5 h-5 text-white drop-shadow shrink-0" />
      <span className="text-xs sm:text-sm font-black text-white text-stroke-dark whitespace-nowrap">
        Arena
      </span>
    </button>
  );

  const rouletteButton = (className: string) => (
    <button
      type="button"
      onClick={() => {
        soundFx.playClick();
        onNavigate('roulette');
      }}
      className={`btn-gloss-purple relative rounded-2xl border-2 border-purple-950/40 flex items-center justify-center gap-1.5 cursor-pointer transition-transform hover:scale-105 ${className}`}
    >
      <Compass className="w-5 h-5 text-white drop-shadow shrink-0" />
      <span className="text-xs sm:text-sm font-black text-white text-stroke-dark whitespace-nowrap">
        Roulette
      </span>
      {profile.freeRouletteAvailable && (
        <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-amber-400 border border-amber-900 text-[10px] font-black text-amber-950">
          FREE
        </span>
      )}
    </button>
  );

  const questsButton = (className: string) => (
    <button
      type="button"
      onClick={() => {
        soundFx.playClick();
        onNavigate('quests');
      }}
      className={`btn-gloss-emerald relative rounded-2xl border-2 border-emerald-950/40 flex items-center justify-center gap-1.5 cursor-pointer transition-transform hover:scale-105 ${className}`}
    >
      <Sparkles className="w-5 h-5 text-white drop-shadow shrink-0" />
      <span className="text-xs sm:text-sm font-black text-white text-stroke-dark whitespace-nowrap">
        Quests
      </span>
      {claimableQuests > 0 && (
        <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 border-2 border-white text-[11px] font-black text-white flex items-center justify-center">
          {claimableQuests}
        </span>
      )}
    </button>
  );

  const lockedSlotButton = (className: string) => (
    <div
      aria-label="Guild Raids — Coming Soon"
      className={`rounded-2xl border-2 border-[#5b6bc0]/65 bg-[#12163b]/88 shadow-inner flex items-center justify-center gap-1.5 text-slate-300/90 select-none ${className}`}
    >
      <Lock className="w-4 h-4 text-amber-300/85 shrink-0" />
      <span className="text-xs sm:text-sm font-extrabold tracking-wide whitespace-nowrap">
        Guild
      </span>
    </div>
  );

  return (
    <div
      className={`relative w-full overflow-x-hidden flex flex-col justify-between bg-[#141748] ${
        compactMobileLayout ? 'h-full overflow-hidden' : 'min-h-[100dvh]'
      }`}
    >
      {/* Responsive 16-bit pixel-art fortress & meadow backdrop (9:16 mobile / 16:9 desktop) */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden bg-gradient-to-b from-[#172159] via-[#1c4b8e] to-[#0f3b32]">
        <picture className="block w-full h-full">
          {!compactMobileLayout && (
            <source
              media="(min-width: 640px)"
              srcSet="/src/assets/images/lobby_pixel_bg_desktop_1795535416265.jpg"
            />
          )}
          <img
            src="/src/assets/images/lobby_pixel_bg_mobile_1795535416836.jpg"
            alt="Pixel-art stone defense fortress with royal purple banners and emerald meadow plaza"
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover object-center [image-rendering:pixelated] ${
              compactMobileLayout
                ? 'scale-[1.1] origin-[50%_94%]'
                : 'scale-[1.1] origin-[50%_94%] sm:scale-100 sm:origin-center'
            }`}
          />
        </picture>
        {/* Subtle twilight & ground contrast scrims for crisp HUD, logo, and bottom dock legibility */}
        <div
          className={`absolute inset-x-0 top-0 bg-gradient-to-b from-[#0b0e2e]/65 via-[#0b0e2e]/20 to-transparent ${
            compactMobileLayout ? 'h-32' : 'h-32 sm:h-36'
          }`}
        />
        <div
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#081524]/80 via-[#081524]/30 to-transparent ${
            compactMobileLayout ? 'h-36' : 'h-36 sm:h-40'
          }`}
        />
      </div>

      {/* TOP BAR (2 unified chunky glossy rows) */}
      <header className="relative z-20 w-full max-w-2xl mx-auto px-3 sm:px-4 pt-3 flex flex-col gap-2.5">
        {/* Row 1: Profile pill on left + 3 chunky squircle icon buttons on right */}
        <div className="w-full flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onNavigate('profile');
            }}
            aria-label={`Open profile for ${profile.nickname}`}
            className="hud-gloss-profile flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 min-h-[46px] rounded-2xl border-2 border-[#0f172a] hover:brightness-105 transition-transform cursor-pointer shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-sky-200 border-2 border-amber-300 shadow-inner flex items-center justify-center overflow-hidden shrink-0">
              <SlimeSprite slime={avatarSlime} size={32} />
            </div>
            <div className="text-left leading-tight">
              <div className="font-display text-sm sm:text-base font-bold text-white text-stroke-dark whitespace-nowrap max-w-[130px] truncate">
                {profile.nickname}
              </div>
              <div className="text-[11px] font-black text-amber-300 tabular-nums whitespace-nowrap">
                Best Rd {profile.bestRound}
              </div>
            </div>
          </button>

          {/* Top-right chunky glossy squircle icon buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundFx.playModalOpen();
                onOpenModal('announcements');
              }}
              aria-label="Announcements"
              className="btn-gloss-blue w-11 h-11 rounded-2xl border-2 border-[#0f172a] flex items-center justify-center hover:brightness-105 transition-transform cursor-pointer"
            >
              <Bell className="w-5 h-5 text-amber-200 stroke-[2.5] drop-shadow-[0_1.5px_0_rgba(15,23,42,0.85)]" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playModalOpen();
                onOpenModal('mail');
              }}
              aria-label="Mailbox"
              className="btn-gloss-emerald relative w-11 h-11 rounded-2xl border-2 border-[#0f172a] flex items-center justify-center hover:brightness-105 transition-transform cursor-pointer"
            >
              <Mail className="w-5 h-5 text-white stroke-[2.5] drop-shadow-[0_1.5px_0_rgba(15,23,42,0.85)]" />
              {unreadMail > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 border-2 border-white shadow text-[11px] font-black text-white flex items-center justify-center">
                  {unreadMail}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playModalOpen();
                onOpenModal('settings');
              }}
              aria-label="Settings"
              className="btn-gloss-slate w-11 h-11 rounded-2xl border-2 border-[#0f172a] flex items-center justify-center hover:brightness-105 transition-transform cursor-pointer"
            >
              <Settings className="w-5 h-5 text-sky-200 stroke-[2.5] drop-shadow-[0_1.5px_0_rgba(15,23,42,0.85)]" />
            </button>
          </div>
        </div>

        {/* Row 2: Ticket, Orichalcum, and Gems pills spread evenly across full width */}
        <div className="w-full grid grid-cols-3 gap-2 sm:gap-3">
          {/* Tickets */}
          <div
            className="hud-gloss-ticket flex items-center justify-center gap-1.5 px-2.5 py-1.5 min-h-[42px] rounded-2xl border-2 border-[#451a03]"
            title="Infinity Mode Entry Tickets"
          >
            <TicketIcon className="w-5 h-5 shrink-0 drop-shadow-[0_1px_0_rgba(69,26,3,0.45)]" />
            <span className="font-display text-sm sm:text-base font-bold text-amber-950 tabular-nums whitespace-nowrap">
              {profile.tickets}/{profile.maxTickets}
            </span>
            <span className="px-1.5 py-0.5 rounded-lg bg-amber-950/85 text-[10px] sm:text-[11px] font-black text-amber-200 tabular-nums whitespace-nowrap">
              {countdownLabel}
            </span>
          </div>

          {/* Orichalcum */}
          <div
            className="btn-gloss-purple flex items-center justify-center gap-1.5 px-2.5 py-1.5 min-h-[42px] rounded-2xl border-2 border-[#2e1065]"
            title="Orichalcum"
          >
            <OrichalcumIcon className="w-5 h-5 shrink-0 drop-shadow-[0_1.5px_0_rgba(15,23,42,0.75)]" />
            <span className="font-display text-sm sm:text-base font-bold text-white text-stroke-dark tabular-nums whitespace-nowrap">
              {profile.orichalcum.toLocaleString()}
            </span>
          </div>

          {/* Gems */}
          <div
            className="btn-gloss-cyan flex items-center justify-center gap-1.5 px-2.5 py-1.5 min-h-[42px] rounded-2xl border-2 border-[#082f49]"
            title="Gems"
          >
            <GemIcon className="w-5 h-5 shrink-0 drop-shadow-[0_1.5px_0_rgba(15,23,42,0.75)]" />
            <span className="font-display text-sm sm:text-base font-bold text-white text-stroke-dark tabular-nums whitespace-nowrap">
              {profile.gems.toLocaleString()}
            </span>
          </div>
        </div>
      </header>

      {/* CENTERPIECE STACK: Playful Mascot Logo + Hero Slime Trio + Balanced Feature Controls + INFINITE CTA */}
      <main
        className={`relative z-10 flex-1 w-full mx-auto flex flex-col items-center ${
          compactMobileLayout
            ? 'max-w-full px-3 pt-1 pb-2 justify-end gap-2'
            : 'max-w-5xl px-3 sm:px-6 pt-1 pb-2 sm:py-2 justify-end sm:justify-center gap-2.5 sm:gap-4'
        }`}
      >
        {/* Game Logo */}
        <div
          className={`flex flex-col items-center -mt-1 select-none pointer-events-none ${
            compactMobileLayout ? 'mb-auto' : 'mb-auto sm:my-0 sm:-mt-3 sm:-mb-2'
          }`}
        >
          <img
            src="/assets/logo.png"
            alt="Slime Defense"
            draggable={false}
            className={`h-auto object-contain drop-shadow-[0_10px_14px_rgba(11,14,46,0.65)] ${
              compactMobileLayout ? 'w-[280px]' : 'w-[min(78vw,296px)] sm:w-[min(43vw,430px)]'
            }`}
          />
        </div>

        {/* HERO STAGE: Balanced Side Columns (Desktop) + Enlarged Hero Slime Trio */}
        <div
          className={`w-full flex items-center justify-center gap-2 ${
            compactMobileLayout ? '' : 'sm:justify-between sm:gap-4'
          }`}
        >
          {/* Desktop Left Column (Aligned Row-for-Row with Right Column) */}
          {!compactMobileLayout && (
            <div className="hidden sm:flex flex-col gap-3 shrink-0 z-20">
              {arenaButton('w-[116px] h-[64px] flex-col gap-0.5 py-2 px-3')}
              {lockedSlotButton('w-[116px] h-[64px] flex-col gap-0.5 py-2 px-3')}
            </div>
          )}

          {/* Giant Center Slime Trio with Ground Shadows & Idle Bounce */}
          <div
            className={`relative flex items-end justify-center pt-1 ${
              compactMobileLayout ? 'pb-2' : 'pb-3 sm:pb-4'
            }`}
          >
            {/* Unified Meadow Ground Shadow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 w-[92%] h-7 rounded-full bg-emerald-950/35 blur-md"
            />

            {/* Left Flanking: Blue Ice Slime */}
            <div
              className={`relative z-10 flex flex-col items-center ${
                compactMobileLayout
                  ? '-mr-6 -translate-y-2'
                  : '-mr-6 sm:-mr-8 -translate-y-2 sm:-translate-y-3'
              }`}
            >
              <button
                type="button"
                onClick={() => handleTapShowcaseSlime(iceSlime.id)}
                aria-label={iceSlime.name}
                className={`cursor-pointer transition-transform ${
                  compactMobileLayout
                    ? 'w-[108px] h-[108px]'
                    : 'w-[112px] h-[112px] sm:w-[152px] sm:h-[152px]'
                } ${
                  bouncedSlime === iceSlime.id ? '-translate-y-7 scale-110' : 'hover:scale-105'
                }`}
              >
                <SlimeSprite
                  slime={iceSlime}
                  size="100%"
                  visualTier={2}
                  glow
                  animate={!profile.settings.reducedMotion}
                  animationDelay="0.25s"
                />
              </button>
              <span
                aria-hidden="true"
                className="w-[74%] h-3.5 -mt-2 rounded-full bg-emerald-950/40 blur-[3px]"
              />
            </div>

            {/* Center Hero (30%+ larger, slightly in front & lower): Crowned Yellow Slime */}
            <div
              className={`relative z-20 flex flex-col items-center ${
                compactMobileLayout ? 'translate-y-2' : 'translate-y-2 sm:translate-y-3'
              }`}
            >
              <button
                type="button"
                onClick={() => handleTapShowcaseSlime(heroSlime.id)}
                aria-label={heroSlime.name}
                className={`cursor-pointer transition-transform ${
                  compactMobileLayout
                    ? 'w-[144px] h-[144px]'
                    : 'w-[152px] h-[152px] sm:w-[206px] sm:h-[206px]'
                } ${
                  bouncedSlime === heroSlime.id ? '-translate-y-8 scale-110' : 'hover:scale-105'
                }`}
              >
                <SlimeSprite
                  slime={heroSlime}
                  size="100%"
                  visualTier={3}
                  glow
                  animate={!profile.settings.reducedMotion}
                />
              </button>
              <span
                aria-hidden="true"
                className="w-[78%] h-4 -mt-2.5 rounded-full bg-emerald-950/45 blur-[4px]"
              />
            </div>

            {/* Right Flanking: Pink Fire Slime */}
            <div
              className={`relative z-10 flex flex-col items-center ${
                compactMobileLayout
                  ? '-ml-6 -translate-y-2'
                  : '-ml-6 sm:-ml-8 -translate-y-2 sm:-translate-y-3'
              }`}
            >
              <button
                type="button"
                onClick={() => handleTapShowcaseSlime(fireSlime.id)}
                aria-label={fireSlime.name}
                className={`cursor-pointer transition-transform ${
                  compactMobileLayout
                    ? 'w-[108px] h-[108px]'
                    : 'w-[112px] h-[112px] sm:w-[152px] sm:h-[152px]'
                } ${
                  bouncedSlime === fireSlime.id ? '-translate-y-7 scale-110' : 'hover:scale-105'
                }`}
              >
                <SlimeSprite
                  slime={fireSlime}
                  size="100%"
                  visualTier={2}
                  glow
                  animate={!profile.settings.reducedMotion}
                  animationDelay="0.5s"
                />
              </button>
              <span
                aria-hidden="true"
                className="w-[74%] h-3.5 -mt-2 rounded-full bg-emerald-950/40 blur-[3px]"
              />
            </div>
          </div>

          {/* Desktop Right Column (Aligned Row-for-Row with Left Column) */}
          {!compactMobileLayout && (
            <div className="hidden sm:flex flex-col gap-3 shrink-0 z-20">
              {rouletteButton('w-[116px] h-[64px] flex-col gap-0.5 py-2 px-3')}
              {questsButton('w-[116px] h-[64px] flex-col gap-0.5 py-2 px-3')}
            </div>
          )}
        </div>

        {/* Mobile Balanced 2x2 Action Grid (< sm): Equal Sizes, Aligned Rows, Equal Spacing */}
        <div
          className={`grid grid-cols-2 gap-2.5 w-full max-w-[300px] z-20 mt-1 ${
            compactMobileLayout ? '' : 'sm:hidden'
          }`}
        >
          {arenaButton('h-[48px] px-3')}
          {rouletteButton('h-[48px] px-3')}
          {lockedSlotButton('h-[48px] px-3')}
          {questsButton('h-[48px] px-3')}
        </div>

        {/* Primary CTA: Huge Yellow INFINITE button with x1 Ticket cost */}
        <div className="w-full flex flex-col items-center gap-1.5 mt-1">
          <button
            type="button"
            data-start="true"
            onClick={onStartBattle}
            disabled={profile.tickets < 1}
            className={`btn-gloss-yellow relative rounded-3xl border-4 border-amber-900/70 flex items-center justify-center gap-4 cursor-pointer transition-transform disabled:opacity-60 disabled:cursor-not-allowed ${
              compactMobileLayout ? 'px-10 py-3' : 'px-10 sm:px-14 py-3.5 sm:py-4'
            } ${
              promoPressingStart ? 'scale-95 translate-y-1 brightness-110 ring-4 ring-white/80' : 'hover:scale-[1.03]'
            }`}
          >
            <span
              className={`font-display font-bold tracking-wide text-amber-950 whitespace-nowrap ${
                compactMobileLayout ? 'text-2xl' : 'text-2xl sm:text-3xl'
              }`}
            >
              INFINITE
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-950/90 text-amber-300 text-sm font-black tabular-nums whitespace-nowrap">
              <TicketIcon className="w-4 h-4" />
              x1
            </span>
          </button>
          {profile.tickets < 1 && (
            <p className="px-3 py-1 rounded-full bg-slate-950/80 text-xs font-bold text-amber-200">
              Tickets regenerating ({countdownLabel}) — check Shop or Quests!
            </p>
          )}
        </div>
      </main>

      {/* BOTTOM BAR: SHOP | EXCHANGE | MARKET */}
      <nav
        aria-label="Lobby Primary Navigation"
        className="relative z-20 w-full max-w-2xl mx-auto px-3 pb-3"
      >
        <div className="grid grid-cols-3 gap-2 p-2 rounded-3xl bg-[#0f1338]/92 border-2 border-[#6474c4]/60 shadow-2xl">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onNavigate('shop');
            }}
            className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2.5 py-2.5 px-3 min-h-[50px] rounded-2xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-300/30 text-white font-extrabold transition cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5 text-sky-300 shrink-0" />
            <span className="text-xs sm:text-sm tracking-wide whitespace-nowrap">SHOP</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onNavigate('exchange');
            }}
            className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2.5 py-2.5 px-3 min-h-[50px] rounded-2xl bg-purple-500/20 hover:bg-purple-500/35 border border-purple-300/30 text-white font-extrabold transition cursor-pointer"
          >
            <ArrowLeftRight className="w-5 h-5 text-purple-300 shrink-0" />
            <span className="text-xs sm:text-sm tracking-wide whitespace-nowrap">EXCHANGE</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onNavigate('market');
            }}
            className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2.5 py-2.5 px-3 min-h-[50px] rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-300/30 text-white font-extrabold transition cursor-pointer"
          >
            <Store className="w-5 h-5 text-emerald-300 shrink-0" />
            <span className="text-xs sm:text-sm tracking-wide whitespace-nowrap">MARKET</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
