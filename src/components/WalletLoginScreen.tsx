import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Sparkles,
  Wallet,
} from 'lucide-react';
import lobbyBgUrl from '../assets/images/lobby_background.png';
import { STARTER_SLIME_IDS } from '../game/economy';
import { SLIME_MAP } from '../game/slimeCatalog';
import { soundFx } from '../game/sound';
import type { PlayerProfile, WalletSession } from '../game/types';
import {
  type DetectedWalletOption,
  type WalletSignInStage,
  discoverInjectedWallets,
  signInWithInjectedWallet,
} from '../game/walletClient';
import { SlimeSprite } from './SlimeSprite';

const STAGE_LABEL: Record<WalletSignInStage, string> = {
  connecting: 'Connecting wallet...',
  challenging: 'Requesting security nonce...',
  signing: 'Waiting for signature...',
  verifying: 'Verifying cryptographic proof...',
};

export const WalletLoginScreen: React.FC<{
  onAuthenticated: (result: { token: string; session: WalletSession; profile?: PlayerProfile }) => void;
  onOpenAdmin?: () => void;
}> = ({ onAuthenticated, onOpenAdmin }) => {
  const [detectedWallets, setDetectedWallets] = useState<DetectedWalletOption[]>([]);
  const [discovering, setDiscovering] = useState(true);
  const [busyWalletId, setBusyWalletId] = useState<string | null>(null);
  const [stage, setStage] = useState<WalletSignInStage | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const heroSlime = SLIME_MAP[STARTER_SLIME_IDS[2]] ?? SLIME_MAP.ember_pup;
  const squadSlimes = STARTER_SLIME_IDS.slice(0, 3)
    .map((id) => SLIME_MAP[id])
    .filter(Boolean);

  useEffect(() => {
    let mounted = true;
    discoverInjectedWallets(180).then((wallets) => {
      if (!mounted) return;
      setDetectedWallets(wallets);
      setDiscovering(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleConnectInjected = async (option: DetectedWalletOption) => {
    if (busyWalletId) return;
    soundFx.playClick();
    setErrorMsg(null);
    setBusyWalletId(option.id);
    setStage('connecting');
    try {
      const auth = await signInWithInjectedWallet(option, setStage);
      soundFx.playWin();
      onAuthenticated(auth);
    } catch (err) {
      soundFx.playError();
      const message =
        err instanceof Error ? err.message : 'Failed to connect and verify Web3 wallet.';
      setErrorMsg(message);
    } finally {
      setBusyWalletId(null);
      setStage(null);
    }
  };

  const handleRetryWeb3 = async () => {
    if (busyWalletId) return;
    soundFx.playClick();
    setErrorMsg(null);
    setDiscovering(true);
    const refreshed = await discoverInjectedWallets(220);
    setDetectedWallets(refreshed);
    setDiscovering(false);

    if (refreshed.length > 0) {
      await handleConnectInjected(refreshed[0]);
    } else {
      soundFx.playError();
      setErrorMsg(
        'No browser wallet extension detected (MetaMask / Rabby / OKX). Install a Web3 wallet extension or open in a Web3 wallet browser.',
      );
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full bg-[#090e2b] text-white flex items-center justify-center p-3 sm:p-5 mobile-landscape:p-3 overflow-y-auto overflow-x-hidden">
      {/* Crisp Pixel Fortress Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-80 bg-cover bg-center"
        style={{ backgroundImage: `url('${lobbyBgUrl}')`, imageRendering: 'pixelated' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(9,14,43,0.22)_0%,rgba(6,10,30,0.82)_100%)]"
      />

      <main className="relative z-10 w-full max-w-md space-y-4 mobile-landscape:max-w-4xl mobile-landscape:grid mobile-landscape:grid-cols-[0.95fr_1.05fr] mobile-landscape:items-center mobile-landscape:gap-6 mobile-landscape:space-y-0">
        {/* Left Hero Column: Pixel Logo + Guardian Squad Pedestal */}
        <div className="flex flex-col items-center text-center">
          <img
            src="/assets/logo.png"
            alt="Slime Defense"
            draggable={false}
            className="w-[min(68vw,270px)] mobile-landscape:w-[min(34vw,245px)] h-auto object-contain drop-shadow-[0_12px_20px_rgba(6,10,30,0.92)]"
            style={{ imageRendering: 'pixelated' }}
          />

          {/* Pixel Guardian Squad Showcase */}
          <div className="mt-2.5 flex items-end justify-center gap-2 sm:gap-3 px-4 py-2 pixel-stone-bezel">
            {squadSlimes.map((slime, idx) => (
              <div
                key={slime.id}
                className={`flex flex-col items-center ${idx === 1 ? '-translate-y-1 scale-110' : 'opacity-95'}`}
              >
                <SlimeSprite
                  slime={slime}
                  size={idx === 1 ? 52 : 42}
                  visualTier={idx === 1 ? 5 : 3}
                  glow
                  animate
                />
              </div>
            ))}
          </div>

          <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 pixel-tag bg-[#1b2758] border-2 border-[#f6c443] text-[10px] sm:text-xs font-black uppercase tracking-wider text-[#ffe38f] shadow-[0_3px_0_#070b1a]">
            <Sparkles className="w-3.5 h-3.5 text-[#f6c443] shrink-0" />
            <span>Base Mainnet · Play-to-Earn Bastion</span>
          </div>
        </div>

        {/* Right Column: Chunky Pixel-Art RPG Gate Panel */}
        <section
          aria-label="Web3 Wallet Login"
          className="pixel-panel-gold relative p-4 sm:p-5 space-y-3.5"
        >
          {/* Decorative Pixel Corner Rivets */}
          <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-2 h-2 bg-[#ffe38f] border border-[#3b2307]" />
          <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-2 h-2 bg-[#ffe38f] border border-[#3b2307]" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-2 h-2 bg-[#ffe38f] border border-[#3b2307]" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-2 h-2 bg-[#ffe38f] border border-[#3b2307]" />

          {/* Header */}
          <div className="flex items-center gap-3">
            <div className="pixel-rarity-Legendary w-13 h-13 sm:w-14 sm:h-14 flex items-center justify-center shrink-0">
              <SlimeSprite slime={heroSlime} size={44} visualTier={5} glow animate />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#f6c443]">
                  Bastion Gate
                </span>
                <span className="pixel-tag px-1.5 py-0.5 bg-sky-500/20 border border-sky-400/60 text-[9px] font-black text-sky-200">
                  EVM WEB3
                </span>
              </div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-white leading-tight mt-0.5">
                Connect Wallet
              </h1>
            </div>
          </div>

          <div className="pixel-inset p-2.5 sm:p-3 text-[11px] sm:text-xs text-slate-200 leading-relaxed">
            Sign in with your Web3 wallet to enter the Bastion, spin <strong className="text-amber-300">Slime Gacha</strong>, and earn <strong className="text-emerald-300">ORI → USDC (Base)</strong> rewards.
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="pixel-inset border-rose-500/70 bg-rose-950/85 px-3 py-2 flex items-start gap-2 text-xs font-bold text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {stage && (
            <div
              aria-live="polite"
              className="pixel-inset border-indigo-400/70 bg-indigo-950/85 px-3 py-2 flex items-center gap-2.5 text-xs font-extrabold text-indigo-200"
            >
              <Loader2 className="w-4 h-4 animate-spin text-amber-300 shrink-0" />
              <span>{STAGE_LABEL[stage]}</span>
            </div>
          )}

          {/* Detected Web3 Extension Wallets */}
          <div className="space-y-2.5">
            {discovering ? (
              <div className="pixel-inset w-full min-h-[46px] px-4 py-3 flex items-center justify-center gap-2 text-xs font-bold text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-sky-300" />
                <span>Scanning Web3 wallets...</span>
              </div>
            ) : detectedWallets.length > 0 ? (
              detectedWallets.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  disabled={Boolean(busyWalletId)}
                  onClick={() => handleConnectInjected(w)}
                  className="lobby-infinite-cta w-full min-h-[50px] py-2.5 px-4 flex items-center justify-between gap-3 text-sm font-black text-[#2b1202] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {w.icon ? (
                      <img
                        src={w.icon}
                        alt=""
                        className="w-6 h-6 rounded object-contain shrink-0 drop-shadow"
                      />
                    ) : (
                      <Wallet className="w-5 h-5 shrink-0" />
                    )}
                    <span className="truncate font-display tracking-wide">
                      Sign In with {w.name}
                    </span>
                  </span>
                  <span className="pixel-tag px-2 py-0.5 bg-[#2b1202]/20 border border-[#2b1202]/40 text-[10px] font-black uppercase text-[#2b1202] shrink-0">
                    ENTER
                  </span>
                </button>
              ))
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={Boolean(busyWalletId)}
                  onClick={handleRetryWeb3}
                  className="lobby-infinite-cta w-full min-h-[48px] py-2.5 px-4 flex items-center justify-center gap-2 text-sm font-black text-[#2b1202] cursor-pointer disabled:opacity-60"
                >
                  <Wallet className="w-5 h-5 shrink-0" />
                  <span className="font-display tracking-wide">Scan &amp; Connect Wallet</span>
                </button>
                {typeof window !== 'undefined' && (
                  <div className="grid grid-cols-3 gap-1.5">
                    <a
                      href={`https://metamask.app.link/dapp/${window.location.host}${window.location.pathname}`}
                      className="lobby-icon-tile py-2 px-2 text-[10px] font-black text-amber-200 text-center hover:brightness-115"
                    >
                      MetaMask
                    </a>
                    <a
                      href={`https://link.trustwallet.com/open_url?coin_id=60&url=${encodeURIComponent(window.location.href)}`}
                      className="lobby-icon-tile py-2 px-2 text-[10px] font-black text-sky-200 text-center hover:brightness-115"
                    >
                      Trust
                    </a>
                    <a
                      href={`okx://wallet/dapp/url?dappUrl=${encodeURIComponent(window.location.href)}`}
                      className="lobby-icon-tile py-2 px-2 text-[10px] font-black text-emerald-200 text-center hover:brightness-115"
                    >
                      OKX
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
