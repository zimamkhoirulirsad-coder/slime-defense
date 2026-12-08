import React, { useEffect, useState } from 'react';
import { AlertCircle, Loader2, Wallet } from 'lucide-react';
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
    <div className="relative min-h-[100dvh] w-full bg-[#090e2b] text-white flex flex-col items-center justify-center p-4 mobile-landscape:p-3 overflow-y-auto overflow-x-hidden">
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

      <main className="relative z-10 w-full max-w-md flex flex-col items-center text-center">
        {/* Crisp Game Logo */}
        <img
          src="/assets/logo.png"
          alt="Slime Defense"
          draggable={false}
          className="w-[min(74vw,320px)] mobile-landscape:w-[min(36vw,250px)] h-auto object-contain drop-shadow-[0_6px_0_rgba(6,10,30,0.92)]"
          style={{ imageRendering: 'pixelated' }}
        />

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

        {/* Clean Title-Screen Actions */}
        <section
          aria-label="Web3 Wallet Login"
          className="mt-4 mobile-landscape:mt-3 w-full max-w-[320px] space-y-2.5"
        >
          {errorMsg && (
            <div
              role="alert"
              className="bg-[#2b0c18] border-2 border-[#f43f5e] px-3 py-2 flex items-start gap-2 text-left text-[11px] font-bold text-rose-200 shadow-[0_4px_0_#070b1a]"
            >
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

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
        </section>
      </main>
    </div>
  );
};
