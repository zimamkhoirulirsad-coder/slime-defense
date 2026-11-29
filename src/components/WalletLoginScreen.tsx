import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  KeyRound,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import lobbyMobileBgUrl from '../assets/images/lobby_pixel_bg_mobile_1795535416836.jpg';
import { STARTER_SLIME_IDS } from '../game/economy';
import { SLIME_MAP } from '../game/slimeCatalog';
import { soundFx } from '../game/sound';
import type { WalletSession } from '../game/types';
import {
  type DetectedWalletOption,
  type WalletSignInStage,
  discoverInjectedWallets,
  signInWithInAppWallet,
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
  onAuthenticated: (result: { token: string; session: WalletSession }) => void;
}> = ({ onAuthenticated }) => {
  const [detectedWallets, setDetectedWallets] = useState<DetectedWalletOption[]>([]);
  const [discovering, setDiscovering] = useState(true);
  const [busyWalletId, setBusyWalletId] = useState<string | null>(null);
  const [stage, setStage] = useState<WalletSignInStage | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const heroSlime = SLIME_MAP[STARTER_SLIME_IDS[2]] ?? SLIME_MAP.ember_pup;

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
        'No browser wallet extension detected (MetaMask / Rabby / OKX). Open in a Web3 wallet browser or use Quick In-App EVM Wallet below.',
      );
    }
  };

  const handleInAppWalletSignIn = async () => {
    if (busyWalletId) return;
    soundFx.playClick();
    setErrorMsg(null);
    setBusyWalletId('inapp');
    setStage('connecting');
    try {
      const auth = await signInWithInAppWallet(setStage);
      soundFx.playWin();
      onAuthenticated(auth);
    } catch (err) {
      soundFx.playError();
      const message = err instanceof Error ? err.message : 'Unable to sign in with In-App Wallet.';
      setErrorMsg(message);
    } finally {
      setBusyWalletId(null);
      setStage(null);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#090e2b] text-white flex items-center justify-center p-4 overflow-hidden">
      {/* Pixel Fortress Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45 bg-cover bg-center"
        style={{ backgroundImage: `url('${lobbyMobileBgUrl}')` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090e2b]/85 via-[#0b112f]/80 to-[#060a1e]/95"
      />

      <main className="relative z-10 w-full max-w-md space-y-5">
        {/* Game Logo & Animated Guardian */}
        <div className="flex flex-col items-center text-center">
          <img
            src="/assets/logo.png"
            alt="Slime Defense"
            draggable={false}
            className="w-[min(70vw,260px)] h-auto object-contain drop-shadow-[0_10px_18px_rgba(9,12,38,0.85)]"
          />
          <div className="mt-2 flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/40 text-xs font-black text-amber-200">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Play-to-Earn Web3 Bastion</span>
          </div>
        </div>

        {/* Wallet Login Card */}
        <section
          aria-label="Web3 Wallet Login"
          className="rounded-3xl bg-slate-900/92 border-2 border-indigo-400/40 p-5 sm:p-6 shadow-2xl space-y-4 backdrop-blur-md"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-sky-950/90 border-2 border-amber-300/70 flex items-center justify-center shrink-0">
              <SlimeSprite slime={heroSlime} size={46} visualTier={5} glow animate />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-xl font-bold text-white leading-tight">
                Connect Wallet
              </h1>
              <p className="text-xs text-slate-300 mt-0.5 leading-snug">
                Sign a one-time message to verify your EVM address and bind P2E Orichalcum &amp; USD payouts.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-950/80 border border-rose-400/55 px-3.5 py-2.5 flex items-start gap-2 text-xs font-bold text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {stage && (
            <div
              aria-live="polite"
              className="rounded-2xl bg-indigo-950/80 border border-indigo-400/50 px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-extrabold text-indigo-200"
            >
              <Loader2 className="w-4 h-4 animate-spin text-amber-300 shrink-0" />
              <span>{STAGE_LABEL[stage]}</span>
            </div>
          )}

          {/* Detected Web3 Extension Wallets (MetaMask, Rabby, OKX, Trust, etc.) */}
          <div className="space-y-2.5">
            {discovering ? (
              <div className="w-full min-h-[46px] rounded-2xl bg-slate-800/80 border border-slate-700 px-4 py-3 flex items-center justify-center gap-2 text-xs font-bold text-slate-300">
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
                  className="btn-gloss-yellow w-full min-h-[48px] py-3 px-4 rounded-2xl text-sm font-black text-amber-950 flex items-center justify-between gap-3 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {w.icon ? (
                      <img
                        src={w.icon}
                        alt=""
                        className="w-6 h-6 rounded-lg object-contain shrink-0"
                      />
                    ) : (
                      <Wallet className="w-5 h-5 shrink-0" />
                    )}
                    <span className="truncate">Sign In with {w.name}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-amber-950/15 text-[10px] font-black uppercase shrink-0">
                    Web3
                  </span>
                </button>
              ))
            ) : (
              <button
                type="button"
                disabled={Boolean(busyWalletId)}
                onClick={handleRetryWeb3}
                className="btn-gloss-yellow w-full min-h-[48px] py-3 px-4 rounded-2xl text-sm font-black text-amber-950 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Wallet className="w-5 h-5 shrink-0" />
                <span>Connect MetaMask / Web3 Wallet</span>
              </button>
            )}

            <div className="relative flex items-center py-1">
              <div className="flex-1 border-t border-slate-700/80" />
              <span className="px-3 text-[10px] font-black uppercase tracking-wider text-slate-400">
                or preview keypair
              </span>
              <div className="flex-1 border-t border-slate-700/80" />
            </div>

            <button
              type="button"
              disabled={Boolean(busyWalletId)}
              onClick={handleInAppWalletSignIn}
              className="w-full min-h-[46px] py-2.5 px-4 rounded-2xl bg-slate-800/90 hover:bg-slate-700/90 border border-sky-400/45 text-xs sm:text-sm font-black text-sky-100 flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <KeyRound className="w-4 h-4 text-sky-300 shrink-0" />
              <span>Sign In with In-App EVM Wallet</span>
            </button>
          </div>

          <div className="rounded-2xl bg-slate-950/80 border border-slate-800 px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-slate-400 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Zero gas fees. Login uses an off-chain cryptographic signature verified by the server.
            </span>
          </div>
        </section>
      </main>
    </div>
  );
};
