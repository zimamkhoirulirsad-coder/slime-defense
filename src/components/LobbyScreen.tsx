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
} from 'lucide-react';
import lobbyDesktopBgUrl from '../assets/images/lobby_pixel_bg_desktop_1795535416265.jpg';
import lobbyMobileBgUrl from '../assets/images/lobby_pixel_bg_mobile_1795535416836.jpg';
import { getNextTicketCountdownSeconds } from '../game/economy';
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
  nowMs: number;
  onStartBattle: () => void;
  onNavigate: (screen: GameScreen) => void;
  onOpenModal: (modal: 'announcements' | 'mail' | 'settings') => void;
  compactMobileLayout?: boolean;
  promoPressingStart?: boolean;
}

const CornerRivets: React.FC<{ colorClass?: string }> = ({ colorClass = 'bg-[#9aa6c2]' }) => (
  <>
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute top-0.5 left-0.5 w-1 h-1 ${colorClass} border border-[#0b0f1d]`}
    />
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute top-0.5 right-0.5 w-1 h-1 ${colorClass} border border-[#0b0f1d]`}
    />
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute bottom-0.5 left-0.5 w-1 h-1 ${colorClass} border border-[#0b0f1d]`}
    />
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute bottom-0.5 right-0.5 w-1 h-1 ${colorClass} border border-[#0b0f1d]`}
    />
  </>
);

const GoldCornerBrackets: React.FC = () => (
  <>
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-0.5 left-0.5 w-1.5 h-1.5 bg-amber-300"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-amber-300"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0.5 left-0.5 w-1.5 h-1.5 bg-amber-300"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0.5 right-0.5 w-1.5 h-1.5 bg-amber-300"
    />
  </>
);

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

  return (
    <div
      className={`relative w-full overflow-x-hidden flex flex-col items-center bg-[#0c1433] ${
        compactMobileLayout ? 'h-full overflow-hidden' : 'min-h-[100dvh]'
      }`}
    >
      {/* Desktop ambient full-bleed pixel horizon behind centered portrait stage */}
      {!compactMobileLayout && (
        <div
          aria-hidden="true"
          className="hidden sm:block fixed inset-0 pointer-events-none select-none overflow-hidden bg-[#0a112b]"
        >
          <img
            src={lobbyDesktopBgUrl}
            alt=""
            className="w-full h-full object-cover object-center opacity-35 blur-[3px] scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#090f2b]/75 via-[#0d163a]/55 to-[#06181c]/85" />
        </div>
      )}

      {/* Centered Lobby Viewport matching 9:16 pixel-art castle proportions */}
      <div
        className={`relative w-full flex flex-col justify-between overflow-hidden ${
          compactMobileLayout
            ? 'h-full'
            : 'min-h-[100dvh] sm:max-w-[460px] sm:shadow-[0_0_80px_rgba(4,6,20,0.9)]'
        }`}
      >
        {/* Aspect-locked 768x1376 castle backdrop + battlements-perched slimes */}
        <div
          className={`absolute inset-0 flex items-center justify-center overflow-hidden select-none ${
            compactMobileLayout
              ? ''
              : 'sm:[mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]'
          }`}
          style={{ containerType: 'size' }}
        >
          <div
            className="relative shrink-0"
            style={{
              width: 'max(100cqw, calc(100cqh * 768 / 1376))',
              aspectRatio: '768 / 1376',
            }}
          >
            <img
              src={lobbyMobileBgUrl}
              alt="Pixel-art stone defense fortress with royal purple banners and emerald meadow plaza"
              referrerPolicy="no-referrer"
              className="w-full h-full object-fill [image-rendering:pixelated] pointer-events-none"
            />

            {/* Giant Glowing Golden Slime perched behind/on central keep battlements */}
            <div
              className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center"
              style={{ top: '48.2%', width: '27.5%', aspectRatio: '1 / 1' }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(254,240,138,0.82) 0%, rgba(250,204,21,0.38) 46%, transparent 74%)',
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
                <SlimeSprite
                  slime={heroSlime}
                  size="100%"
                  visualTier={5}
                  glow
                  animate
                />
              </button>
            </div>

            {/* Left Blue Slime perched directly on left castle wing parapet */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center"
              style={{ left: '22.8%', top: '57.2%', width: '11.5%', aspectRatio: '1 / 1' }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(125,211,252,0.58) 0%, transparent 70%)',
                }}
              />
              <button
                type="button"
                onClick={() => handleTapShowcaseSlime(iceSlime.id)}
                aria-label={iceSlime.name}
                className={`relative w-full h-full cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-sky-300 ${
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

            {/* Right Red Slime perched directly on right castle wing parapet */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center"
              style={{ left: '77.2%', top: '57.2%', width: '11.5%', aspectRatio: '1 / 1' }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(251,146,60,0.58) 0%, transparent 70%)',
                }}
              />
              <button
                type="button"
                onClick={() => handleTapShowcaseSlime(fireSlime.id)}
                aria-label={fireSlime.name}
                className={`relative w-full h-full cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-rose-300 ${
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

          {/* Subtle top/bottom contrast scrims */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#090e2b]/60 via-[#090e2b]/20 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#07111e]/75 via-[#07111e]/25 to-transparent" />
        </div>

        {/* TOP HEADER HUD */}
        <header
          className={`relative z-20 w-full pt-2.5 flex flex-col gap-1.5 pointer-events-none ${
            compactMobileLayout ? 'px-2.5' : 'px-2.5 sm:px-3'
          }`}
        >
          {/* Row 1: Full-width Stone Profile Card + 3 Uniform Square Stone Icon Buttons */}
          <div className="w-full flex items-center gap-1.5 pointer-events-auto">
            {/* Profile Card with Stone Riveted Frame */}
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onNavigate('profile');
              }}
              aria-label={`Open profile for ${profile.nickname}`}
              className="pixel-stone-bezel relative flex-1 min-w-0 h-[42px] flex items-center gap-2 pl-2 pr-3 py-1 hover:brightness-105 transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <CornerRivets />
              <div className="relative w-7 h-7 rounded-[3px] bg-[#93c5fd] border-2 border-[#f59e0b] shadow-inner flex items-center justify-center overflow-hidden shrink-0">
                <SlimeSprite slime={avatarSlime} size={24} visualTier={1} />
              </div>
              <div className="text-left leading-tight min-w-0 flex-1">
                <div className="text-[12px] font-black text-white drop-shadow-[0_1.5px_0_rgba(11,15,29,0.95)] whitespace-nowrap truncate">
                  {profile.nickname}
                </div>
                <div className="text-[10px] font-extrabold text-amber-300 drop-shadow-[0_1px_0_rgba(11,15,29,0.95)] tabular-nums whitespace-nowrap truncate">
                  {profile.walletAddress
                    ? `${shortenWalletAddress(profile.walletAddress)} · Rd ${profile.bestRound}`
                    : `Best Rd ${profile.bestRound}`}
                </div>
              </div>
            </button>

            {/* Right cluster: 3 Uniform Square Stone Icon Buttons */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundFx.playModalOpen();
                  onOpenModal('announcements');
                }}
                aria-label="Announcements"
                className="pixel-stone-icon-btn w-[42px] h-[42px] flex items-center justify-center hover:brightness-110 transition-transform cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <Bell className="w-4 h-4 text-slate-100 stroke-[2.2] drop-shadow-[0_1px_0_rgba(11,15,29,0.9)]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFx.playModalOpen();
                  onOpenModal('mail');
                }}
                aria-label="Mailbox"
                className="pixel-stone-icon-btn relative w-[42px] h-[42px] flex items-center justify-center hover:brightness-110 transition-transform cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <Mail className="w-4 h-4 text-slate-100 stroke-[2.2] drop-shadow-[0_1px_0_rgba(11,15,29,0.9)]" />
                {unreadMail > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 border border-white text-[10px] font-black text-white flex items-center justify-center">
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
                className="pixel-stone-icon-btn w-[42px] h-[42px] flex items-center justify-center hover:brightness-110 transition-transform cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <Settings className="w-4 h-4 text-slate-100 stroke-[2.2] drop-shadow-[0_1px_0_rgba(11,15,29,0.9)]" />
              </button>
            </div>
          </div>

          {/* Row 2: Symmetric 3-column Resource Bar (Tickets + Orichalcum + Gems) */}
          <div className="w-full grid grid-cols-3 gap-1.5 pointer-events-auto">
            <div
              className="pixel-ticket-bar h-[34px] flex items-center justify-center gap-1 px-1.5 min-w-0"
              title="Infinity Mode Entry Tickets"
            >
              <TicketIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 drop-shadow-[0_1px_0_rgba(69,26,3,0.45)]" />
              <span className="text-[11px] sm:text-xs font-black text-white drop-shadow-[0_1.5px_0_rgba(69,26,3,0.95)] tabular-nums whitespace-nowrap">
                {profile.tickets}/{profile.maxTickets}
              </span>
              <span className="px-1 sm:px-1.5 py-0.5 rounded-[2px] bg-[#592306] border border-[#3b1503] text-[8.5px] sm:text-[9px] font-black text-amber-100 tabular-nums whitespace-nowrap leading-none">
                {countdownLabel}
              </span>
            </div>

            <div
              className="pixel-currency-ori h-[34px] flex items-center justify-center gap-1.5 px-2 min-w-0"
              title="Orichalcum"
            >
              <OrichalcumIcon className="w-4 h-4 shrink-0 drop-shadow-[0_1.5px_0_rgba(11,15,29,0.9)]" />
              <span className="text-[12px] sm:text-[13px] font-black text-white drop-shadow-[0_1.5px_0_rgba(11,15,29,0.95)] tabular-nums whitespace-nowrap truncate">
                {profile.orichalcum.toLocaleString()}
              </span>
            </div>

            <div
              className="pixel-currency-gem h-[34px] flex items-center justify-center gap-1.5 px-2 min-w-0"
              title="Gems"
            >
              <GemIcon className="w-4 h-4 shrink-0 drop-shadow-[0_1.5px_0_rgba(11,15,29,0.9)]" />
              <span className="text-[12px] sm:text-[13px] font-black text-white drop-shadow-[0_1.5px_0_rgba(11,15,29,0.95)] tabular-nums whitespace-nowrap truncate">
                {profile.gems.toLocaleString()}
              </span>
            </div>
          </div>
        </header>

        {/* CENTERPIECE: Logo in Upper Twilight Sky + Open Castle View + Bottom Action Controls */}
        <main className="relative z-20 flex-1 w-full px-4 pt-1 pb-3 flex flex-col items-center justify-between pointer-events-none">
          {/* SLIME DEFENSE Emblem */}
          <div className="flex flex-col items-center mt-0.5 select-none">
            <img
              src="/assets/logo.png"
              alt="Slime Defense"
              draggable={false}
              className="h-auto object-contain drop-shadow-[0_8px_12px_rgba(9,12,38,0.75)] w-[min(76vw,304px)]"
            />
          </div>

          {/* Interactive Action Block over Lower Courtyard (keeps castle + 3 slimes unobstructed) */}
          <div className="w-full max-w-[368px] flex flex-col items-center gap-2.5 pointer-events-auto">
            {/* 2x2 Stone-Riveted Feature Buttons */}
            <div className="w-full grid grid-cols-2 gap-2.5">
              {/* Arena */}
              <div className="pixel-feature-frame relative">
                <CornerRivets colorClass="bg-[#aeb9d4]" />
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    onNavigate('arena');
                  }}
                  className="w-full h-[46px] rounded-[2px] border border-[#4c0519] flex items-center justify-center gap-2 cursor-pointer transition-transform hover:brightness-110 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-amber-300"
                  style={{
                    background: 'linear-gradient(180deg, #b91c3b 0%, #9f1239 55%, #7f1d1d 100%)',
                    boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.22)',
                  }}
                >
                  <Award className="w-5 h-5 text-white shrink-0 drop-shadow-[0_1.5px_0_rgba(15,23,42,0.85)]" />
                  <span className="text-sm font-black text-white drop-shadow-[0_1.5px_0_rgba(15,23,42,0.95)] whitespace-nowrap">
                    Arena
                  </span>
                </button>
              </div>

              {/* Roulette */}
              <div className="pixel-feature-frame relative">
                <CornerRivets colorClass="bg-[#aeb9d4]" />
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    onNavigate('roulette');
                  }}
                  className="w-full h-[46px] rounded-[2px] border border-[#3b0764] flex items-center justify-center gap-2 cursor-pointer transition-transform hover:brightness-110 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-amber-300"
                  style={{
                    background: 'linear-gradient(180deg, #9333ea 0%, #7e22ce 55%, #5b21b6 100%)',
                    boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.22)',
                  }}
                >
                  <Compass className="w-5 h-5 text-white shrink-0 drop-shadow-[0_1.5px_0_rgba(15,23,42,0.85)]" />
                  <span className="text-sm font-black text-white drop-shadow-[0_1.5px_0_rgba(15,23,42,0.95)] whitespace-nowrap">
                    Roulette
                  </span>
                </button>
                {profile.freeRouletteAvailable && (
                  <span className="pointer-events-none absolute -top-2.5 right-0.5 z-20 px-1.5 py-0.5 rounded-[3px] bg-gradient-to-b from-amber-300 to-amber-500 border-2 border-[#451a03] text-[9px] font-black text-[#451a03] leading-none shadow">
                    FREE
                  </span>
                )}
              </div>

              {/* Guild (Coming Soon) */}
              <div className="pixel-feature-frame relative">
                <CornerRivets colorClass="bg-[#aeb9d4]" />
                <div
                  aria-label="Guild Raids — Coming Soon"
                  className="w-full h-[46px] rounded-[2px] border border-[#0f172a] flex items-center justify-center gap-2 select-none"
                  style={{
                    background: 'linear-gradient(180deg, #3c4d6e 0%, #2d3b57 55%, #1e283d 100%)',
                    boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.14)',
                  }}
                >
                  <Lock className="w-4 h-4 text-amber-300 shrink-0 drop-shadow-[0_1px_0_rgba(15,23,42,0.9)]" />
                  <span className="text-sm font-black text-slate-100 drop-shadow-[0_1.5px_0_rgba(15,23,42,0.95)] whitespace-nowrap">
                    Guild
                  </span>
                </div>
              </div>

              {/* Quests */}
              <div className="pixel-feature-frame relative">
                <CornerRivets colorClass="bg-[#aeb9d4]" />
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    onNavigate('quests');
                  }}
                  className="w-full h-[46px] rounded-[2px] border border-[#052e16] flex items-center justify-center gap-2 cursor-pointer transition-transform hover:brightness-110 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-amber-300"
                  style={{
                    background: 'linear-gradient(180deg, #16a34a 0%, #15803d 55%, #166534 100%)',
                    boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.22)',
                  }}
                >
                  <Sparkles className="w-5 h-5 text-white shrink-0 drop-shadow-[0_1.5px_0_rgba(15,23,42,0.85)]" />
                  <span className="text-sm font-black text-white drop-shadow-[0_1.5px_0_rgba(15,23,42,0.95)] whitespace-nowrap">
                    Quests
                  </span>
                </button>
                {claimableQuests > 0 && (
                  <span className="pointer-events-none absolute -top-2 -right-1 z-20 w-5 h-5 rounded-full bg-rose-500 border-2 border-white text-[10px] font-black text-white flex items-center justify-center shadow">
                    {claimableQuests}
                  </span>
                )}
              </div>
            </div>

            {/* Wide Golden INFINITE Primary CTA */}
            <button
              type="button"
              data-start="true"
              onClick={onStartBattle}
              disabled={profile.tickets < 1}
              className={`pixel-infinite-btn w-full h-[54px] px-5 flex items-center justify-center gap-3.5 cursor-pointer transition-transform disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-white ${
                promoPressingStart
                  ? 'scale-95 translate-y-1 brightness-110 ring-4 ring-white/80'
                  : 'hover:brightness-105'
              }`}
            >
              <span className="font-display text-2xl font-bold tracking-wider text-[#2f1503] whitespace-nowrap">
                INFINITE
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] bg-[#4a1e04] border border-[#78350f] text-amber-200 text-xs font-black tabular-nums whitespace-nowrap shadow-inner">
                <TicketIcon className="w-4 h-4" />
                x1
              </span>
            </button>

            {profile.tickets < 1 && (
              <p className="px-3 py-1 rounded bg-slate-950/85 text-xs font-bold text-amber-200 text-center">
                Tickets regenerating ({countdownLabel}) — check Shop or Quests!
              </p>
            )}
          </div>
        </main>

        {/* BOTTOM STONE DOCK: SHOP | EXCHANGE */}
        <nav aria-label="Lobby Primary Navigation" className="relative z-20 w-full">
          <div className="pixel-dock-shell grid grid-cols-2 gap-2 px-2.5 py-2">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onNavigate('shop');
              }}
              className="pixel-dock-tab relative flex flex-col items-center justify-center gap-1 py-2 px-2 min-h-[54px] text-white cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <GoldCornerBrackets />
              <ShoppingBag className="w-5 h-5 text-amber-300 shrink-0" />
              <span className="text-[11px] font-black tracking-wider whitespace-nowrap">
                SHOP
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onNavigate('exchange');
              }}
              className="pixel-dock-tab relative flex flex-col items-center justify-center gap-1 py-2 px-2 min-h-[54px] text-white cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <GoldCornerBrackets />
              <ArrowLeftRight className="w-5 h-5 text-amber-300 shrink-0" />
              <span className="text-[11px] font-black tracking-wider whitespace-nowrap">
                EXCHANGE
              </span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
};
