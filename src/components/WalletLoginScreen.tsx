import React, { useEffect, useState } from 'react';
import { Loader2, Wallet } from './PixelIcons';
import lobbyBgUrl from '../assets/images/lobby_background.png';
import { STARTER_SLIME_IDS } from '../game/economy';
import { SLIME_MAP } from '../game/slimeCatalog';
import { soundFx } from '../game/sound';
import type { PlayerProfile, WalletSession } from '../game/types';
import {
  type DetectedWalletOption,
  type WalletSignInStage,
  discoverInjectedWallets,
  isWalletConnectConfigured,
  signInWithFarcasterWallet,
  signInWithInjectedWallet,
  signInWithWalletConnect,
} from '../game/walletClient';
import { initFarcasterMiniApp } from '../game/farcaster';
import { FloatingToast } from './FloatingToast';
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
  onNavigatePath?: (path: string) => void;
}> = ({ onAuthenticated, onOpenAdmin, onNavigatePath }) => {
  const [detectedWallets, setDetectedWallets] = useState<DetectedWalletOption[]>([]);
  const [inFarcaster, setInFarcaster] = useState(false);
  const [discovering, setDiscovering] = useState(true);
  const [busyWalletId, setBusyWalletId] = useState<string | null>(null);
  const [stage, setStage] = useState<WalletSignInStage | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLinkNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!onNavigatePath) return;
    e.preventDefault();
    onNavigatePath(path);
  };

  const squadSlimes = STARTER_SLIME_IDS.slice(0, 3)
    .map((id) => SLIME_MAP[id])
    .filter(Boolean);

  useEffect(() => {
    let mounted = true;
    Promise.all([discoverInjectedWallets(180), initFarcasterMiniApp()]).then(
      ([wallets, fc]) => {
        if (!mounted) return;
        setDetectedWallets(wallets);
        setInFarcaster(fc);
        setDiscovering(false);
      },
    );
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
        'No browser wallet extension detected (MetaMask / Rabby / OKX). Install a Web3 wallet extension or use WalletConnect.',
      );
    }
  };

  const handleConnectWalletConnect = async () => {
    soundFx.playClick();
    setErrorMsg(null);
    setBusyWalletId('walletconnect');
    try {
      const res = await signInWithWalletConnect((s) => setStage(s));
      soundFx.playWin();
      onAuthenticated(res);
    } catch (err) {
      soundFx.playError();
      setErrorMsg(err instanceof Error ? err.message : 'WalletConnect sign-in failed.');
    } finally {
      setBusyWalletId(null);
      setStage(null);
    }
  };

  const handleConnectFarcaster = async () => {
    soundFx.playClick();
    setErrorMsg(null);
    setBusyWalletId('farcaster');
    try {
      const res = await signInWithFarcasterWallet((s) => setStage(s));
      soundFx.playWin();
      onAuthenticated(res);
    } catch (err) {
      soundFx.playError();
      setErrorMsg(err instanceof Error ? err.message : 'Farcaster Wallet sign-in failed.');
    } finally {
      setBusyWalletId(null);
      setStage(null);
    }
  };

  return (
    <div className="pixel-login relative min-h-[100dvh] w-full bg-[#090e2b] text-white flex flex-col items-center justify-center p-4 mobile-landscape:p-3 overflow-y-auto overflow-x-hidden">
      {/* Full-bleed Pixel Castle Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url('${lobbyBgUrl}')`, imageRendering: 'pixelated' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060a1e]/30 via-[#060a1e]/20 to-[#060a1e]/75"
      />

      <div className="pixel-login-top" aria-hidden="true"><span className="pixel-brand"><img src="/assets/icons/icon-192.png?v=crest" alt="" width="32" height="32" />SLIME DEFENSE</span><span>THE GUARDIAN CHRONICLES</span></div>
      <main className="pixel-login-layout relative z-10 w-full flex items-center text-center">
        <div className="pixel-login-hero">
        <span className="pixel-eyebrow">A TINY WORLD. A GRAND ADVENTURE.</span>
        {/* Crisp Game Logo */}
        <h1 className="pixel-asset-title"><img src="/assets/logo.png" alt="Slime Defense" draggable={false} /></h1>
        <p className="pixel-login-tagline">Small heroes. Endless possibilities.</p>

        {/* Slimes standing directly in the scene (no box) */}
        <div className="mt-1 mobile-landscape:mt-0.5 flex items-end justify-center gap-3 sm:gap-4">
          {squadSlimes.map((slime, idx) => (
            <div
              key={slime.id}
              className="drop-shadow-[0_4px_0_rgba(6,10,30,0.85)]"
            >
              <SlimeSprite
                slime={slime}
                size={idx === 1 ? 54 : 42}
                visualTier={idx === 1 ? 5 : 3}
                glow={idx === 1}
              />
            </div>
          ))}
        </div>
        </div>

        {/* Clean Title-Screen Actions */}
        <section
          aria-label="Web3 Wallet Login"
          className="pixel-login-card pixel-panel w-full space-y-3"
        >
          <span className="pixel-eyebrow">YOUR ADVENTURE AWAITS</span>
          <h2 className="text-2xl font-bold text-amber-100">Welcome, Guardian!</h2>
          <p className="text-sm text-slate-300 leading-relaxed">Gather your slimes. Defend your kingdom.<br />Connect your wallet to enter the world.</p>
          <div className="pixel-login-divider" aria-hidden="true">◆</div>
          <FloatingToast message={errorMsg} tone="error" onClose={() => setErrorMsg(null)} />

          {stage && (
            <div
              aria-live="polite"
              className="bg-[#121c44] border-2 border-[#60a5fa] px-3 py-2 flex items-center justify-center gap-2 text-xs font-bold text-sky-100 shadow-[0_4px_0_#070b1a]"
            >
              <Loader2 className="w-4 h-4 animate-spin text-[#f6c443] shrink-0" />
              <span>{STAGE_LABEL[stage]}</span>
            </div>
          )}

          {discovering ? (
            <div className="w-full bg-[#121c44]/95 border-2 border-[#4f64a8] px-4 py-3 flex items-center justify-center gap-2 text-xs font-bold text-slate-200 shadow-[0_4px_0_#070b1a]">
              <Loader2 className="w-4 h-4 animate-spin text-[#f6c443]" />
              <span>Checking wallet...</span>
            </div>
          ) : (
            <div className="space-y-2">
              {inFarcaster && (
                <button
                  type="button"
                  disabled={Boolean(busyWalletId)}
                  onClick={handleConnectFarcaster}
                  className="w-full py-2.5 px-4 bg-[#7c3aed] hover:bg-[#8b5cf6] active:translate-y-[3px] border-[3px] border-[#1e103c] shadow-[inset_0_3px_0_#c4b5fd,inset_0_-3px_0_#5b21b6,0_4px_0_#070b1a] flex items-center justify-center gap-2 text-sm font-black text-white cursor-pointer disabled:opacity-60"
                >
                  <Wallet className="w-5 h-5 shrink-0" />
                  <span className="font-display tracking-wide">
                    Connect Farcaster Wallet
                  </span>
                </button>
              )}
              {detectedWallets.length > 0 ? (
                detectedWallets.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    disabled={Boolean(busyWalletId)}
                    onClick={() => handleConnectInjected(w)}
                    className="w-full py-2.5 px-4 bg-[#f5b726] hover:bg-[#ffc83d] active:translate-y-[3px] border-[3px] border-[#1f1204] shadow-[inset_0_3px_0_#ffe89a,inset_0_-3px_0_#c67b08,0_4px_0_#070b1a] active:shadow-[inset_0_3px_0_#ffe89a,0_1px_0_#070b1a] flex items-center justify-center gap-2.5 text-sm font-black text-[#261202] cursor-pointer transition-transform disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {w.icon ? (
                      <img
                        src={w.icon}
                        alt=""
                        className="w-5 h-5 object-contain shrink-0"
                      />
                    ) : (
                      <Wallet className="w-5 h-5 shrink-0" />
                    )}
                    <span className="font-display tracking-wide truncate">
                      Connect {w.name}
                    </span>
                  </button>
                ))
              ) : (
                !isWalletConnectConfigured() && (
                  <button
                    type="button"
                    disabled={Boolean(busyWalletId)}
                    onClick={handleRetryWeb3}
                    className="w-full py-2.5 px-4 bg-[#f5b726] hover:bg-[#ffc83d] active:translate-y-[3px] border-[3px] border-[#1f1204] shadow-[inset_0_3px_0_#ffe89a,inset_0_-3px_0_#c67b08,0_4px_0_#070b1a] active:shadow-[inset_0_3px_0_#ffe89a,0_1px_0_#070b1a] flex items-center justify-center gap-2 text-sm font-black text-[#261202] cursor-pointer disabled:opacity-60"
                  >
                    <Wallet className="w-5 h-5 shrink-0" />
                    <span className="font-display tracking-wide">Connect Wallet</span>
                  </button>
                )
              )}

              {isWalletConnectConfigured() && (
                <button
                  type="button"
                  disabled={Boolean(busyWalletId)}
                  onClick={handleConnectWalletConnect}
                  className={`w-full py-2.5 px-4 border-[3px] flex items-center justify-center gap-2 text-sm font-black cursor-pointer disabled:opacity-60 ${
                    detectedWallets.length === 0
                      ? 'bg-[#f5b726] hover:bg-[#ffc83d] border-[#1f1204] text-[#261202] shadow-[inset_0_3px_0_#ffe89a,inset_0_-3px_0_#c67b08,0_4px_0_#070b1a]'
                      : 'bg-[#1a2b5c] hover:bg-[#243b7a] border-[#5f82d8] text-sky-100 shadow-[inset_0_2px_0_#7aa3ff44,0_4px_0_#070b1a]'
                  }`}
                >
                  <Wallet className="w-5 h-5 shrink-0" />
                  <span className="font-display tracking-wide">
                    WalletConnect (Mobile / QR)
                  </span>
                </button>
              )}

              {detectedWallets.length === 0 && !isWalletConnectConfigured() && typeof window !== 'undefined' && (
                <div className="grid grid-cols-3 gap-1.5">
                  <a
                    href={`https://metamask.app.link/dapp/${window.location.host}${window.location.pathname}`}
                    className="py-1.5 px-2 bg-[#16214d]/95 hover:bg-[#1f2e66] border-2 border-[#4f64a8] shadow-[0_3px_0_#070b1a] text-[10px] font-black text-amber-200 text-center"
                  >
                    MetaMask
                  </a>
                  <a
                    href={`https://link.trustwallet.com/open_url?coin_id=60&url=${encodeURIComponent(window.location.href)}`}
                    className="py-1.5 px-2 bg-[#16214d]/95 hover:bg-[#1f2e66] border-2 border-[#4f64a8] shadow-[0_3px_0_#070b1a] text-[10px] font-black text-sky-200 text-center"
                  >
                    Trust
                  </a>
                  <a
                    href={`okx://wallet/dapp/url?dappUrl=${encodeURIComponent(window.location.href)}`}
                    className="py-1.5 px-2 bg-[#16214d]/95 hover:bg-[#1f2e66] border-2 border-[#4f64a8] shadow-[0_3px_0_#070b1a] text-[10px] font-black text-emerald-200 text-center"
                  >
                    OKX
                  </a>
                </div>
              )}
            </div>
          )}
          <p className="text-[11px] text-slate-300 pt-1 leading-relaxed">
            By connecting your wallet, you agree to our{' '}
            <a
              href="/terms"
              onClick={(e) => handleLinkNav(e, '/terms')}
              className="inline text-amber-300 underline font-bold hover:text-amber-200"
            >
              Terms of Service
            </a>{' '}
            and{' '}
            <a
              href="/privacy"
              onClick={(e) => handleLinkNav(e, '/privacy')}
              className="inline text-sky-300 underline font-bold hover:text-sky-200"
            >
              Privacy Policy
            </a>
            . Need help?{' '}
            <a
              href="/contact"
              onClick={(e) => handleLinkNav(e, '/contact')}
              className="inline text-emerald-300 underline font-bold hover:text-emerald-200"
            >
              Contact
            </a>
          </p>
        </section>
      </main>
      <footer className="pixel-login-footer">
        <span>COLLECT · MERGE · DEFEND</span>
        <span>BASE MAINNET</span>
      </footer>
    </div>
  );
};
