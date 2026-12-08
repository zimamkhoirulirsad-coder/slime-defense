import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  ShieldCheck,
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
  isLocalDevHost,
  signInAsLocalAdmin,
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

  const handleLocalAdminSignIn = async () => {
    if (busyWalletId) return;
    soundFx.playClick();
    setErrorMsg(null);
    setBusyWalletId('local-admin');
    setStage('verifying');
    try {
      const auth = await signInAsLocalAdmin();
      soundFx.playWin();
      onAuthenticated(auth);
    } catch (err) {
      soundFx.playError();
      setErrorMsg(err instanceof Error ? err.message : 'Local admin login failed.');
    } finally {
      setBusyWalletId(null);
      setStage(null);
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full bg-[#090e2b] text-white flex items-center justify-center p-4 mobile-landscape:p-3 overflow-y-auto overflow-x-hidden">
      {/* Pixel Fortress Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45 bg-cover bg-center"
        style={{ backgroundImage: `url('${lobbyBgUrl}')` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090e2b]/85 via-[#0b112f]/80 to-[#060a1e]/95"
      />

      <main className="relative z-10 w-full max-w-md space-y-5 mobile-landscape:max-w-3xl mobile-landscape:grid mobile-landscape:grid-cols-[0.85fr_1.15fr] mobile-landscape:items-center mobile-landscape:gap-5 mobile-landscape:space-y-0">
        {/* Game Logo & Animated Guardian */}
        <div className="flex flex-col items-center text-center">
          <img
            src="/assets/logo.png"
            alt="Slime Defense"
            draggable={false}
            className="w-[min(70vw,260px)] mobile-landscape:w-[min(32vw,220px)] h-auto object-contain drop-shadow-[0_10px_18px_rgba(9,12,38,0.85)]"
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
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={Boolean(busyWalletId)}
                  onClick={handleRetryWeb3}
                  className="btn-gloss-yellow w-full min-h-[46px] py-2.5 px-4 rounded-xl text-sm font-black text-amber-950 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Wallet className="w-5 h-5 shrink-0" />
                  <span>Scan &amp; Connect Web3 Wallet</span>
                </button>
                {typeof window !== 'undefined' && (
                  <div className="grid grid-cols-3 gap-1.5">
                    <a
                      href={`https://metamask.app.link/dapp/${window.location.host}${window.location.pathname}`}
                      className="lobby-icon-tile py-2 px-2 rounded-lg text-[10px] font-black text-amber-200 text-center hover:brightness-115"
                    >
                      MetaMask App
                    </a>
                    <a
                      href={`https://link.trustwallet.com/open_url?coin_id=60&url=${encodeURIComponent(window.location.href)}`}
                      className="lobby-icon-tile py-2 px-2 rounded-lg text-[10px] font-black text-sky-200 text-center hover:brightness-115"
                    >
                      Trust Wallet
                    </a>
                    <a
                      href={`okx://wallet/dapp/url?dappUrl=${encodeURIComponent(window.location.href)}`}
                      className="lobby-icon-tile py-2 px-2 rounded-lg text-[10px] font-black text-emerald-200 text-center hover:brightness-115"
                    >
                      OKX Wallet
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-slate-950/80 border border-slate-800 px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-slate-400 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Zero gas fees. Login uses an off-chain cryptographic signature verified by the server.
            </span>
          </div>

          {isLocalDevHost() && (
            <button
              type="button"
              disabled={Boolean(busyWalletId)}
              onClick={handleLocalAdminSignIn}
              className="w-full py-2.5 px-4 rounded-2xl bg-indigo-600/90 hover:bg-indigo-500 text-xs font-black text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>Enter as Local Admin (No Wallet)</span>
            </button>
          )}

          {onOpenAdmin && (
            <div className="pt-1 flex justify-center">
              <button
                type="button"
                onClick={onOpenAdmin}
                className="text-[11px] font-bold text-slate-400 hover:text-indigo-300 underline underline-offset-4 cursor-pointer"
              >
                Open Admin Panel (/admin)
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
