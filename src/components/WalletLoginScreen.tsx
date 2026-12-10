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
  signInWithInjectedWallet,
} from '../game/walletClient';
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
}> = ({ onAuthenticated, onOpenAdmin }) => {
  const [detectedWallets, setDetectedWallets] = useState<DetectedWalletOption[]>([]);
  const [discovering, setDiscovering] = useState(true);
  const [busyWalletId, setBusyWalletId] = useState<string | null>(null);
  const [stage, setStage] = useState<WalletSignInStage | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [legalTab, setLegalTab] = useState<'terms' | 'privacy' | 'contact' | null>(null);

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

      <div className="pixel-login-top" aria-hidden="true"><span>SLIME DEFENSE</span><span>THE GUARDIAN CHRONICLES</span></div>
      <main className="pixel-login-layout relative z-10 w-full flex items-center text-center">
        <div className="pixel-login-hero">
        <span className="pixel-eyebrow">A TINY WORLD. A GRAND ADVENTURE.</span>
        {/* Crisp Game Logo */}
        <h1 className="pixel-wordmark"><span>SLIME</span><span>DEFENSE</span></h1>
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
          ) : detectedWallets.length > 0 ? (
            detectedWallets.map((w) => (
              <button
                key={w.id}
                type="button"
                disabled={Boolean(busyWalletId)}
                onClick={() => handleConnectInjected(w)}
                className="w-full py-3 px-4 bg-[#f5b726] hover:bg-[#ffc83d] active:translate-y-[3px] border-[3px] border-[#1f1204] shadow-[inset_0_3px_0_#ffe89a,inset_0_-3px_0_#c67b08,0_4px_0_#070b1a] active:shadow-[inset_0_3px_0_#ffe89a,0_1px_0_#070b1a] flex items-center justify-center gap-2.5 text-sm font-black text-[#261202] cursor-pointer transition-transform disabled:opacity-60 disabled:cursor-not-allowed"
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
            <div className="space-y-2">
              <button
                type="button"
                disabled={Boolean(busyWalletId)}
                onClick={handleRetryWeb3}
                className="w-full py-3 px-4 bg-[#f5b726] hover:bg-[#ffc83d] active:translate-y-[3px] border-[3px] border-[#1f1204] shadow-[inset_0_3px_0_#ffe89a,inset_0_-3px_0_#c67b08,0_4px_0_#070b1a] active:shadow-[inset_0_3px_0_#ffe89a,0_1px_0_#070b1a] flex items-center justify-center gap-2 text-sm font-black text-[#261202] cursor-pointer disabled:opacity-60"
              >
                <Wallet className="w-5 h-5 shrink-0" />
                <span className="font-display tracking-wide">Connect Wallet</span>
              </button>
              {typeof window !== 'undefined' && (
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
          <p className="text-xs text-slate-400 pt-2">
            Your wallet is your adventurer ID on <strong className="text-sky-300">Base</strong>.
          </p>
        </section>
      </main>
      <footer className="pixel-login-footer flex-wrap gap-2">
        <span>COLLECT · MERGE · DEFEND</span>
        <span className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setLegalTab('terms')}
            className="underline hover:text-amber-300 cursor-pointer"
          >
            Terms
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={() => setLegalTab('privacy')}
            className="underline hover:text-amber-300 cursor-pointer"
          >
            Privacy
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={() => setLegalTab('contact')}
            className="underline hover:text-amber-300 cursor-pointer"
          >
            Contact
          </button>
        </span>
      </footer>

      {legalTab && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLegalTab(null);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="pixel-panel w-full max-w-md p-5 space-y-3 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-amber-300">
                {legalTab === 'terms'
                  ? 'Terms of Service'
                  : legalTab === 'privacy'
                    ? 'Privacy Policy'
                    : 'Contact & Support'}
              </h2>
              <button
                type="button"
                onClick={() => setLegalTab(null)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-600 text-xs font-black text-slate-200 hover:brightness-115 cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="text-xs text-slate-300 leading-relaxed space-y-2">
              {legalTab === 'terms' && (
                <p>
                  Slime Defense is a skill-based tower defense game on Base Mainnet. Automated bots, client tampering, or multi-account abuse are strictly prohibited and may result in reward clawback or account suspension.
                </p>
              )}
              {legalTab === 'privacy' && (
                <p>
                  We store only your public EVM wallet address, chosen username, and gameplay progression. We never request your private keys or seed phrases, and we never sell player data.
                </p>
              )}
              {legalTab === 'contact' && (
                <p>
                  For payment verification, USDC (Base) withdrawal support, or bug reports, contact us at{' '}
                  <a
                    href="mailto:support@slimedefense.xyz"
                    className="text-amber-300 underline font-bold"
                  >
                    support@slimedefense.xyz
                  </a>
                  .
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
