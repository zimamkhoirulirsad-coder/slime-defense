import React, { useEffect, useState } from 'react';
import {
  apiActivateReferralCode,
  apiGetReferralStatus,
  type ReferralStatusResponse,
} from '../game/apiClient';
import {
  REFERRAL_REFEREE_GEMS,
  REFERRAL_REFERRER_GEMS,
  normalizeReferralCode,
} from '../game/economy';
import { soundFx } from '../game/sound';
import type { PlayerProfile } from '../game/types';
import { FloatingToast } from './FloatingToast';
import { Check, Copy, Lock, Sparkles, Users } from './PixelIcons';
import { SubScreenHeader } from './ShopExchangeMarket';
import { GemIcon } from './SlimeSprite';

interface ReferralScreenProps {
  profile: PlayerProfile;
  authToken: string | null;
  onUpdateProfile: (next: PlayerProfile) => void;
  onOpenShop: () => void;
  onBack: () => void;
}

export const ReferralScreen: React.FC<ReferralScreenProps> = ({
  profile,
  authToken,
  onUpdateProfile,
  onOpenShop,
  onBack,
}) => {
  const [status, setStatus] = useState<ReferralStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone: 'info' | 'error' } | null>(null);

  useEffect(() => {
    if (!authToken) return;
    let active = true;
    setLoading(true);
    apiGetReferralStatus(authToken)
      .then((res) => {
        if (!active) return;
        setStatus(res);
      })
      .catch((err) => {
        if (!active) return;
        setToast({
          msg: err instanceof Error ? err.message : 'Failed to load referral info.',
          tone: 'error',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authToken, profile.hasEarnerPass]);

  const hasPass = profile.hasEarnerPass;
  const myCode = status?.referralCode || profile.referralCode || '------';
  const referredByCode = status?.referredByCode || profile.referredByCode || null;
  const referredByNickname = status?.referredByNickname || profile.referredByNickname || null;
  const referralCount = status?.referralCount ?? profile.referralCount ?? 0;
  const referralGemsEarned = status?.referralGemsEarned ?? profile.referralGemsEarned ?? 0;
  const referrerReward = status?.referrerRewardGems ?? REFERRAL_REFERRER_GEMS;
  const refereeReward = status?.refereeRewardGems ?? REFERRAL_REFEREE_GEMS;

  const handleCopyCode = async () => {
    if (!hasPass || !myCode || myCode === '------') return;
    soundFx.playClick();
    try {
      await navigator.clipboard.writeText(myCode);
      setCopied(true);
      setToast({ msg: `Referral code ${myCode} copied!`, tone: 'info' });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setToast({ msg: 'Could not copy to clipboard.', tone: 'error' });
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) {
      setToast({ msg: 'Connect your wallet first.', tone: 'error' });
      return;
    }
    if (!hasPass) {
      soundFx.playError();
      setToast({ msg: 'Active SlimePass is required to activate a referral code.', tone: 'error' });
      return;
    }
    const clean = normalizeReferralCode(codeInput);
    if (!clean) {
      soundFx.playError();
      setToast({ msg: 'Please enter a valid referral code.', tone: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiActivateReferralCode(authToken, clean);
      soundFx.playWin();
      onUpdateProfile(res.profile);
      if (res.referralStatus) {
        setStatus(res.referralStatus);
      }
      setCodeInput('');
      setToast({
        msg: `Referral activated! Check your Mail to claim +${refereeReward} Gems.`,
        tone: 'info',
      });
    } catch (err) {
      soundFx.playError();
      setToast({
        msg: err instanceof Error ? err.message : 'Failed to activate referral code.',
        tone: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pixel-screen-shell text-white pb-12">
      <SubScreenHeader title="Referral Program" profile={profile} onBack={onBack} />
      <FloatingToast
        message={toast?.msg ?? null}
        tone={toast?.tone}
        onClose={() => setToast(null)}
      />

      <main className="max-w-3xl mx-auto safe-px pt-4 sm:pt-6 mobile-landscape:pt-3 space-y-4">
        {/* SlimePass Requirement Banner */}
        {!hasPass && (
          <section className="pixel-panel p-4 border-2 border-amber-400/80 bg-gradient-to-r from-[#2c1e0a] to-[#1a132b] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h2 className="font-display text-sm sm:text-base font-bold text-amber-300">
                  SlimePass Required
                </h2>
                <p className="text-xs text-slate-200 mt-0.5">
                  Activate your SlimePass in the Shop to unlock your personal referral code and redeem a friend&apos;s code.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onOpenShop();
              }}
              className="btn-gloss-yellow px-4 py-2 rounded text-xs font-black text-slate-950 shrink-0 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              Get SlimePass
            </button>
          </section>
        )}

        {/* My Referral Code + Stats */}
        <section className="pixel-panel p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-300" />
              <h2 className="font-display text-base sm:text-lg font-bold text-white">
                Your Referral Code
              </h2>
            </div>
            <span
              className={`px-2 py-0.5 rounded border-2 border-[#060916] text-[10px] font-black ${
                hasPass
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {hasPass ? 'ACTIVE' : 'LOCKED · NEED SLIMEPASS'}
            </span>
          </div>

          <div className="pixel-inset p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Share Code With Friends
              </div>
              <div className="mt-1 font-mono text-xl sm:text-2xl font-black tracking-widest text-amber-300 select-all">
                {hasPass ? (loading && !status ? 'LOADING...' : myCode) : 'SLM-******'}
              </div>
            </div>

            <button
              type="button"
              disabled={!hasPass || loading}
              onClick={handleCopyCode}
              className={`px-4 py-2.5 rounded text-xs font-black flex items-center justify-center gap-1.5 border-2 border-[#060916] ${
                hasPass
                  ? 'btn-gloss-emerald text-white cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy Code'}
            </button>
          </div>

          {/* Rewards & Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="pixel-inset p-3">
              <div className="text-[10px] font-bold text-slate-400">FRIENDS INVITED</div>
              <div className="mt-1 text-lg font-black text-white tabular-nums">
                {referralCount}
              </div>
            </div>
            <div className="pixel-inset p-3">
              <div className="text-[10px] font-bold text-slate-400">GEMS EARNED</div>
              <div className="mt-1 text-lg font-black text-fuchsia-300 flex items-center gap-1.5 tabular-nums">
                <GemIcon className="w-4 h-4 shrink-0" />
                {referralGemsEarned.toLocaleString()}
              </div>
            </div>
            <div className="pixel-inset p-3 col-span-2 sm:col-span-1">
              <div className="text-[10px] font-bold text-slate-400">REWARD PER REFERRAL</div>
              <div className="mt-1 text-sm font-black text-amber-300 flex items-center gap-1.5">
                <GemIcon className="w-4 h-4 shrink-0" />
                +{referrerReward} You / +{refereeReward} Friend
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-300 leading-relaxed">
            Both players must have an active <span className="text-amber-300 font-bold">SlimePass</span>. When a friend enters your code, both rewards are sent straight to your <span className="text-cyan-300 font-bold">Mail</span> to claim!
          </p>
        </section>

        {/* Enter Friend's Referral Code */}
        <section className="pixel-panel p-4 sm:p-5 space-y-3">
          <h2 className="font-display text-base sm:text-lg font-bold text-white">
            Activate a Friend&apos;s Code
          </h2>

          {referredByCode ? (
            <div className="pixel-inset p-3.5 flex flex-wrap items-center justify-between gap-2 border border-emerald-400/50">
              <div>
                <div className="text-[10px] font-bold text-emerald-300 uppercase">
                  Referral Activated
                </div>
                <div className="text-sm font-black text-white mt-0.5">
                  Code <span className="text-amber-300 font-mono">{referredByCode}</span>
                  {referredByNickname ? ` · Invited by ${referredByNickname}` : ''}
                </div>
              </div>
              <span className="px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-400/60 text-[10px] font-black text-emerald-200 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                CLAIMED
              </span>
            </div>
          ) : (
            <form onSubmit={handleActivate} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="Enter code (e.g. SLM-AB12CD)"
                maxLength={16}
                disabled={!hasPass || submitting}
                className="pixel-inset flex-1 px-3.5 py-2.5 text-sm font-mono font-bold tracking-wider text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!hasPass || submitting || !codeInput.trim()}
                className={`px-5 py-2.5 rounded text-xs font-black border-2 border-[#060916] shrink-0 ${
                  hasPass && codeInput.trim() && !submitting
                    ? 'btn-gloss-yellow text-slate-950 cursor-pointer'
                    : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                }`}
              >
                {submitting
                  ? 'Activating...'
                  : hasPass
                    ? `Activate (+${refereeReward} Gems)`
                    : 'Need SlimePass'}
              </button>
            </form>
          )}
        </section>

        {/* Recent Referrals List */}
        {status && status.referrals.length > 0 && (
          <section className="pixel-panel p-4 sm:p-5 space-y-3">
            <h2 className="font-display text-sm sm:text-base font-bold text-white">
              Recent Referrals ({status.referrals.length})
            </h2>
            <div className="space-y-2">
              {status.referrals.map((entry) => (
                <div
                  key={entry.id}
                  className="pixel-inset px-3 py-2 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{entry.refereeNickname}</div>
                    <div className="text-[10px] text-slate-400">
                      {entry.createdAt.slice(0, 10)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 font-black text-fuchsia-300 shrink-0">
                    <GemIcon className="w-3.5 h-3.5" />
                    +{entry.rewardGems}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
