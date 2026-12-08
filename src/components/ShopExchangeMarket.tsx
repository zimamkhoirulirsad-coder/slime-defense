import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Clock,
  Dices,
  DollarSign,
  Lock,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { apiShopAction, apiSubmitPayment, apiWithdrawOri } from '../game/apiClient';
import {
  EARNER_PASS_PRICE_ETH,
  EARNER_PASS_PRICE_USD,
  GEM_TOPUP_PACKAGES,
  MIN_EXCHANGE_ORI,
  MIN_EXCHANGE_USD,
  MIN_WITHDRAW_USD,
  OPERATOR_BUFF_COST_ORI,
  OPERATOR_BUFF_MAX_LEVEL,
  OPERATOR_TICKET_COST_ORI,
  ORI_PER_USD,
  TREASURY_WALLET_ADDRESS,
  WITHDRAW_FEE_RATE,
  buyEarnerPass,
  buyOperatorAtkBuff,
  buyOperatorGoldBuff,
  buyOperatorTicket,
  withdrawOrichalcumAsUsd,
  type GemTopupPackage,
} from '../game/economy';
import { soundFx } from '../game/sound';
import type { PlayerProfile } from '../game/types';
import { sendTreasuryPayment, shortenWalletAddress } from '../game/walletClient';
import { GemIcon, OrichalcumIcon, TicketIcon } from './SlimeSprite';

interface SubScreenHeaderProps {
  title: string;
  profile: PlayerProfile;
  onBack: () => void;
}

export const SubScreenHeader: React.FC<SubScreenHeaderProps> = ({
  title,
  profile,
  onBack,
}) => (
  <header className="sticky top-0 z-30 w-full bg-[#0c132d]/95 backdrop-blur-md border-b-2 border-[#070b1a] shadow-lg safe-px py-2 sm:py-2.5 mobile-landscape:py-1.5">
    <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onBack();
          }}
          aria-label="Back to Lobby"
          className="lobby-icon-tile w-9 h-9 sm:w-10 sm:h-10 mobile-landscape:w-8 mobile-landscape:h-8 shrink-0 rounded-xl flex items-center justify-center hover:brightness-115 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
        </button>
        <h1 className="font-display text-base sm:text-2xl mobile-landscape:text-base font-bold text-amber-300 tracking-wide truncate">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div
          aria-label="Gems Balance"
          className="lobby-resource-pill flex items-center gap-1.5 px-2.5 sm:px-3 h-8 sm:h-9 rounded-xl text-xs sm:text-sm font-black tabular-nums whitespace-nowrap"
        >
          <GemIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>{profile.gems.toLocaleString()}</span>
        </div>
        <div
          aria-label="Ready Orichalcum Balance"
          className="lobby-resource-pill flex items-center gap-1.5 px-2.5 sm:px-3 h-8 sm:h-9 rounded-xl text-xs sm:text-sm font-black tabular-nums whitespace-nowrap"
        >
          <OrichalcumIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>{profile.orichalcumReady.toLocaleString()}</span>
        </div>
        <div
          aria-label="Entry Tickets"
          className="lobby-resource-pill hidden sm:flex items-center gap-1.5 px-2.5 sm:px-3 h-8 sm:h-9 rounded-xl text-xs sm:text-sm font-black tabular-nums whitespace-nowrap"
        >
          <TicketIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>{profile.tickets}/{profile.maxTickets}</span>
        </div>
      </div>
    </div>
  </header>
);

export const ShopScreen: React.FC<{
  profile: PlayerProfile;
  authToken?: string | null;
  onUpdateProfile: (next: PlayerProfile) => void;
  onBack: () => void;
  onOpenGacha?: () => void;
}> = ({ profile, authToken, onUpdateProfile, onBack, onOpenGacha }) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [payingKey, setPayingKey] = useState<string | null>(null);

  const handleWalletTopup = async (pkg: GemTopupPackage) => {
    if (payingKey) return;
    if (!authToken) {
      soundFx.playError();
      setFeedback('Connect your Web3 wallet first to top up Gems.');
      return;
    }
    setPayingKey(pkg.id);
    setFeedback(`Confirm ${pkg.priceEth} ETH (Base) payment in your wallet...`);
    try {
      const { txHash, chainId } = await sendTreasuryPayment({
        toAddress: TREASURY_WALLET_ADDRESS,
        asset: 'ETH_BASE',
        amountEth: pkg.priceEth,
        amountUsd: pkg.priceUsd,
      });
      const res = await apiSubmitPayment(authToken, {
        itemType: 'gems',
        asset: 'ETH_BASE',
        packageId: pkg.id,
        txHash,
        chainId,
      });
      soundFx.playWin();
      onUpdateProfile(res.profile);
      setFeedback(res.message);
    } catch (err) {
      soundFx.playError();
      setFeedback(err instanceof Error ? err.message : 'Gem top-up payment cancelled or failed.');
    } finally {
      setPayingKey(null);
    }
  };

  const buyTicketWithGems = async (gemCost: number, ticketCount: number) => {
    if (authToken) {
      try {
        const res = await apiShopAction(authToken, ticketCount === 3 ? 'gem_ticket_3' : 'gem_ticket_1');
        soundFx.playCoin();
        onUpdateProfile(res.profile);
        setFeedback(res.message);
      } catch (err) {
        soundFx.playError();
        setFeedback(err instanceof Error ? err.message : 'Not enough Gems!');
      }
      return;
    }
    if (profile.gems < gemCost) {
      soundFx.playError();
      setFeedback('Not enough Gems!');
      return;
    }
    soundFx.playCoin();
    setFeedback(`Added +${ticketCount} Infinity Ticket(s)!`);
    onUpdateProfile({
      ...profile,
      gems: profile.gems - gemCost,
      tickets: Math.min(profile.maxTickets + 5, profile.tickets + ticketCount),
    });
  };

  const handleBuyAtkBuff = async () => {
    if (authToken) {
      try {
        const res = await apiShopAction(authToken, 'atk_buff');
        soundFx.playUpgrade();
        onUpdateProfile(res.profile);
        setFeedback(res.message);
      } catch (err) {
        soundFx.playError();
        setFeedback(err instanceof Error ? err.message : 'Unable to purchase ATK buff');
      }
      return;
    }
    const res = buyOperatorAtkBuff(profile);
    if (!res.purchased) {
      soundFx.playError();
      setFeedback(res.error ?? 'Unable to purchase ATK buff');
      return;
    }
    soundFx.playUpgrade();
    onUpdateProfile(res.profile);
    setFeedback(`Permanent +5% All Slime ATK unlocked (${res.profile.operatorAtkLevel}/${OPERATOR_BUFF_MAX_LEVEL})!`);
  };

  const handleBuyGoldBuff = async () => {
    if (authToken) {
      try {
        const res = await apiShopAction(authToken, 'gold_buff');
        soundFx.playUpgrade();
        onUpdateProfile(res.profile);
        setFeedback(res.message);
      } catch (err) {
        soundFx.playError();
        setFeedback(err instanceof Error ? err.message : 'Unable to purchase Gold buff');
      }
      return;
    }
    const res = buyOperatorGoldBuff(profile);
    if (!res.purchased) {
      soundFx.playError();
      setFeedback(res.error ?? 'Unable to purchase Gold buff');
      return;
    }
    soundFx.playUpgrade();
    onUpdateProfile(res.profile);
    setFeedback(`Permanent +5% Battle Gold Gain unlocked (${res.profile.operatorGoldLevel}/${OPERATOR_BUFF_MAX_LEVEL})!`);
  };

  const handleBuyOperatorTicket = async () => {
    if (authToken) {
      try {
        const res = await apiShopAction(authToken, 'ori_ticket');
        soundFx.playCoin();
        onUpdateProfile(res.profile);
        setFeedback(res.message);
      } catch (err) {
        soundFx.playError();
        setFeedback(err instanceof Error ? err.message : 'Not enough Ready Orichalcum');
      }
      return;
    }
    const res = buyOperatorTicket(profile);
    if (!res.purchased) {
      soundFx.playError();
      setFeedback(res.error ?? 'Not enough Ready Orichalcum');
      return;
    }
    soundFx.playCoin();
    onUpdateProfile(res.profile);
    setFeedback('Purchased +1 Infinity Ticket with Ready Orichalcum!');
  };

  return (
    <div className="pixel-screen-shell text-white pb-12">
      <SubScreenHeader title="Citadel Shop" profile={profile} onBack={onBack} />

      <main className="max-w-5xl mx-auto safe-px pt-3.5 sm:pt-5 space-y-4 sm:space-y-5">
        <div className="pixel-panel-gold p-3.5 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-2xl font-bold text-amber-300">
              Operator Buffs &amp; Tickets
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 max-w-2xl mt-0.5 leading-relaxed">
              Invest Ready Orichalcum into permanent buffs, refill Infinity Tickets, or spin the Lucky Slime Wheel to unlock new Guardians.
            </p>
          </div>
          {onOpenGacha && (
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onOpenGacha();
              }}
              className="lobby-infinite-cta px-4 py-2.5 rounded font-display text-sm font-black text-[#2f1503] flex items-center gap-2 cursor-pointer shrink-0"
            >
              <Dices className="w-4 h-4 text-[#3b1704]" />
              <span>Open Slime Gacha</span>
            </button>
          )}
        </div>

        {feedback && (
          <div className="pixel-panel border-amber-300/70 px-4 py-2.5 text-amber-200 text-xs sm:text-sm font-extrabold">
            {feedback}
          </div>
        )}

        {/* Web3 Gem Top-Up Vault (ETH on Base Mainnet) */}
        <section className="pixel-panel p-3.5 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <GemIcon className="w-5 h-5 shrink-0" />
              <div>
                <h3 className="font-display text-base sm:text-lg font-bold text-sky-200 leading-tight">
                  Gems Top-Up Vault (ETH Base)
                </h3>
                <p className="text-[11px] text-slate-300">
                  Pay automatically with <strong className="text-amber-200">ETH on Base Mainnet</strong> for instant Gems &amp; Slime Gacha spins.
                </p>
              </div>
            </div>
            <span className="pixel-inset px-2.5 py-1 text-[11px] font-black text-amber-200 shrink-0">
              Base Mainnet · ETH Only
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {GEM_TOPUP_PACKAGES.map((pkg) => {
              const totalGems = pkg.gems + pkg.bonusGems;
              const isPaying = payingKey === pkg.id;
              return (
                <div
                  key={pkg.id}
                  className="pixel-panel p-3 flex flex-col justify-between gap-2.5 relative"
                >
                  {pkg.badge && (
                    <span className="pixel-tag absolute -top-2 right-2 px-1.5 py-0.5 bg-amber-300 text-slate-950 text-[9px] font-black">
                      {pkg.badge}
                    </span>
                  )}
                  <div>
                    <div className="text-xs font-black text-sky-200">{pkg.name}</div>
                    <div className="mt-1 flex items-center gap-1.5 font-display text-xl font-bold text-white tabular-nums">
                      <GemIcon className="w-5 h-5 shrink-0" />
                      <span>{totalGems.toLocaleString()}</span>
                    </div>
                    <div className="text-[10px] font-bold text-slate-300 mt-0.5 tabular-nums">
                      ${pkg.priceUsd}.00 · {pkg.priceEth} ETH (Base)
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(payingKey)}
                    onClick={() => void handleWalletTopup(pkg)}
                    className="btn-gloss-yellow w-full py-2 px-2.5 rounded text-xs font-black text-slate-950 flex items-center justify-center gap-1 cursor-pointer disabled:opacity-55"
                  >
                    <Wallet className="w-3.5 h-3.5 shrink-0" />
                    <span>{isPaying ? 'Processing...' : `Pay ${pkg.priceEth} ETH`}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Operator Shop (Orichalcum Sink) */}
        <section className="pixel-panel p-3.5 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-5 h-5 text-purple-300 shrink-0" />
              <h3 className="font-display text-base sm:text-lg font-bold text-purple-200">
                Operator Shop
              </h3>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/80 border border-purple-400/35 text-xs font-black text-purple-200 tabular-nums shrink-0">
              <OrichalcumIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Ready: {profile.orichalcumReady.toLocaleString()} Ori</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* +5% ATK Buff */}
            <div className="rounded-2xl bg-slate-900/85 border border-rose-400/35 p-3.5 sm:p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-base font-bold text-rose-300">
                    +5% ATK (All Slimes)
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-rose-500/15 border border-rose-400/35 text-[11px] font-black text-rose-200 tabular-nums shrink-0">
                    {profile.operatorAtkLevel}/{OPERATOR_BUFF_MAX_LEVEL} (+{profile.operatorAtkLevel * 5}%)
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Permanent combat damage boost for all Guardian Slimes.
                </p>
              </div>
              <button
                type="button"
                onClick={handleBuyAtkBuff}
                disabled={
                  profile.operatorAtkLevel >= OPERATOR_BUFF_MAX_LEVEL ||
                  profile.orichalcumReady < OPERATOR_BUFF_COST_ORI
                }
                className="btn-gloss-purple w-full min-h-[42px] py-2.5 px-4 rounded-xl text-xs font-black text-white flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
              >
                <OrichalcumIcon className="w-4 h-4 shrink-0" />
                <span className="tabular-nums">
                  {profile.operatorAtkLevel >= OPERATOR_BUFF_MAX_LEVEL
                    ? 'MAX LEVEL'
                    : `Upgrade · ${OPERATOR_BUFF_COST_ORI.toLocaleString()} Ori`}
                </span>
              </button>
            </div>

            {/* +5% Gold Gain Buff */}
            <div className="rounded-2xl bg-slate-900/85 border border-amber-400/35 p-3.5 sm:p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-base font-bold text-amber-300">
                    +5% Gold Gain
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-[11px] font-black text-amber-200 tabular-nums shrink-0">
                    {profile.operatorGoldLevel}/{OPERATOR_BUFF_MAX_LEVEL} (+{profile.operatorGoldLevel * 5}%)
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Permanent battle gold bonus on every wave clear.
                </p>
              </div>
              <button
                type="button"
                onClick={handleBuyGoldBuff}
                disabled={
                  profile.operatorGoldLevel >= OPERATOR_BUFF_MAX_LEVEL ||
                  profile.orichalcumReady < OPERATOR_BUFF_COST_ORI
                }
                className="btn-gloss-purple w-full min-h-[42px] py-2.5 px-4 rounded-xl text-xs font-black text-white flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
              >
                <OrichalcumIcon className="w-4 h-4 shrink-0" />
                <span className="tabular-nums">
                  {profile.operatorGoldLevel >= OPERATOR_BUFF_MAX_LEVEL
                    ? 'MAX LEVEL'
                    : `Upgrade · ${OPERATOR_BUFF_COST_ORI.toLocaleString()} Ori`}
                </span>
              </button>
            </div>

            {/* 1 Infinity Ticket for 500 Ori */}
            <div className="rounded-2xl bg-slate-900/85 border border-sky-400/35 p-3.5 sm:p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-base font-bold text-sky-300 flex items-center gap-1.5">
                    <TicketIcon className="w-4 h-4 shrink-0" />
                    <span>1 Infinity Ticket</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-sky-500/15 border border-sky-400/35 text-[11px] font-black text-sky-200 tabular-nums shrink-0">
                    {profile.tickets}/{profile.maxTickets}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Exchange Ready Orichalcum for an instant battle entry pass.
                </p>
              </div>
              <button
                type="button"
                onClick={handleBuyOperatorTicket}
                disabled={profile.orichalcumReady < OPERATOR_TICKET_COST_ORI}
                className="btn-gloss-purple w-full min-h-[42px] py-2.5 px-4 rounded-xl text-xs font-black text-white flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
              >
                <OrichalcumIcon className="w-4 h-4 shrink-0" />
                <span className="tabular-nums">Buy Ticket · {OPERATOR_TICKET_COST_ORI} Ori</span>
              </button>
            </div>
          </div>
        </section>

        {/* Infinity Ticket Supplies */}
        <section>
          <h3 className="font-display text-lg font-bold text-white mb-3">Infinity Tickets (Gems)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-slate-800/80 border border-slate-700 p-3.5 sm:p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-display text-base font-bold text-amber-300">
                    <TicketIcon className="w-5 h-5 shrink-0" />
                    <span>1 Infinity Ticket</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-sky-500/15 border border-sky-400/35 text-[11px] font-black text-sky-200 tabular-nums shrink-0">
                    Single
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">Jump straight back into Infinity Defense.</p>
              </div>
              <button
                type="button"
                onClick={() => buyTicketWithGems(40, 1)}
                disabled={profile.gems < 40}
                className="btn-gloss-blue w-full min-h-[42px] py-2.5 px-4 rounded-xl text-xs font-black text-white flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
              >
                <GemIcon className="w-4 h-4 shrink-0" />
                <span>Buy 1 Ticket · 40 Gems</span>
              </button>
            </div>

            <div className="rounded-2xl bg-slate-800/80 border border-slate-700 p-3.5 sm:p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-display text-base font-bold text-amber-300">
                    <TicketIcon className="w-5 h-5 shrink-0" />
                    <span>3 Ticket Bundle</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-black text-emerald-200 tabular-nums shrink-0">
                    Save 20 Gems
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">Best value for long grinding sessions.</p>
              </div>
              <button
                type="button"
                onClick={() => buyTicketWithGems(100, 3)}
                disabled={profile.gems < 100}
                className="btn-gloss-blue w-full min-h-[42px] py-2.5 px-4 rounded-xl text-xs font-black text-white flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
              >
                <GemIcon className="w-4 h-4 shrink-0" />
                <span>Buy 3 Tickets · 100 Gems</span>
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export const ExchangeScreen: React.FC<{
  profile: PlayerProfile;
  authToken?: string | null;
  onUpdateProfile: (next: PlayerProfile) => void;
  onBack: () => void;
  compactMobileLayout?: boolean;
  promoPassPress?: boolean;
  promoExchangePress?: boolean;
  nowMs?: number;
}> = ({
  profile,
  authToken,
  onUpdateProfile,
  onBack,
  compactMobileLayout = false,
  promoPassPress = false,
  promoExchangePress = false,
}) => {
  const [oriInput, setOriInput] = useState(String(MIN_EXCHANGE_ORI));
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [payingPass, setPayingPass] = useState(false);

  const parsedOri = Math.max(0, Math.floor(Number(oriInput) || 0));
  const grossUsdPreview = Number((parsedOri / ORI_PER_USD).toFixed(2));
  const withdrawFeePreview = Number((grossUsdPreview * WITHDRAW_FEE_RATE).toFixed(2));
  const withdrawNetPreview = Number((grossUsdPreview - withdrawFeePreview).toFixed(2));

  const handleActivatePass = async () => {
    if (payingPass) return;
    if (authToken) {
      setPayingPass(true);
      setStatusMsg(`Confirm ${EARNER_PASS_PRICE_ETH} ETH (Base) SlimePass payment in your wallet...`);
      try {
        const { txHash, chainId } = await sendTreasuryPayment({
          toAddress: TREASURY_WALLET_ADDRESS,
          asset: 'ETH_BASE',
          amountEth: EARNER_PASS_PRICE_ETH,
          amountUsd: EARNER_PASS_PRICE_USD,
        });
        const res = await apiSubmitPayment(authToken, {
          itemType: 'slimepass',
          asset: 'ETH_BASE',
          txHash,
          chainId,
        });
        soundFx.playWin();
        onUpdateProfile(res.profile);
        setStatusMsg(res.message);
      } catch (err) {
        soundFx.playError();
        setStatusMsg(err instanceof Error ? err.message : 'SlimePass payment cancelled or failed.');
      } finally {
        setPayingPass(false);
      }
      return;
    }
    const res = buyEarnerPass(profile);
    if (!res.purchased) {
      soundFx.playError();
      setStatusMsg(res.error ?? 'Pass already active');
      return;
    }
    soundFx.playWin();
    onUpdateProfile(res.profile);
    setStatusMsg(`SlimePass activated ($${EARNER_PASS_PRICE_USD.toFixed(2)})! Direct ORI → USDC (Base) withdrawal unlocked.`);
  };

  const handleDirectWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authToken) {
      try {
        const res = await apiWithdrawOri(authToken, parsedOri);
        soundFx.playWin();
        onUpdateProfile(res.profile);
        setStatusMsg(
          `Converted ${parsedOri.toLocaleString()} Ready Ori → $${res.netUsd.toFixed(2)} USDC ($${res.grossUsd.toFixed(2)} Gross − $${res.feeUsd.toFixed(2)} Fee) — Queued — Friday Base USDC batch.`,
        );
      } catch (err) {
        soundFx.playError();
        setStatusMsg(err instanceof Error ? err.message : 'Withdrawal failed');
      }
      return;
    }
    const res = withdrawOrichalcumAsUsd(profile, parsedOri, Date.now());
    if (!res.requested) {
      soundFx.playError();
      setStatusMsg(res.error ?? 'Withdrawal failed');
      return;
    }
    soundFx.playWin();
    onUpdateProfile(res.profile);
    setStatusMsg(
      `Converted ${parsedOri.toLocaleString()} Ready Ori → $${res.netUsd.toFixed(2)} USDC ($${res.grossUsd.toFixed(2)} Gross − $${res.feeUsd.toFixed(2)} Fee) — Queued — Friday Base USDC batch.`,
    );
  };

  return (
    <div
      className={`relative text-white ${
        compactMobileLayout ? 'h-full w-full overflow-y-auto flex flex-col bg-[#0b1026]' : 'pixel-screen-shell pb-12'
      }`}
    >
      <SubScreenHeader title="Operator Exchange" profile={profile} onBack={onBack} />

      {/* Blocking SlimePass Gate Popup when Exchange is locked */}
      {!profile.hasEarnerPass && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="slimepass-gate-title"
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4"
        >
          <div className="pixel-panel-gold w-full max-w-md max-h-[calc(100dvh-1.25rem)] overflow-y-auto p-3.5 sm:p-5 space-y-2.5 sm:space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-300" />
                </div>
                <div className="min-w-0">
                  <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-amber-300">
                    Exchange Access Locked
                  </div>
                  <h2 id="slimepass-gate-title" className="font-display text-base sm:text-xl font-bold text-white leading-tight truncate">
                    Unlock SlimePass (${EARNER_PASS_PRICE_USD.toFixed(2)})
                  </h2>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-rose-500/20 border border-rose-400/50 text-[10px] font-black text-rose-200 shrink-0">
                LOCKED
              </span>
            </div>

            <p className="text-[11px] sm:text-xs text-slate-200 leading-snug sm:leading-relaxed">
              Pay <strong className="text-amber-300">{EARNER_PASS_PRICE_ETH} ETH</strong> (${EARNER_PASS_PRICE_USD.toFixed(2)}) on{' '}
              <strong className="text-sky-300">Base Mainnet</strong> to unlock{' '}
              <strong className="text-white">ORI → USDC (Base)</strong> withdrawals and{' '}
              <strong className="text-amber-300">×2 Battle Speed</strong>.
            </p>

            <div className="pixel-inset px-3 py-2 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
              <span className="font-bold text-slate-300">Base Mainnet (ETH)</span>
              <span className="font-black text-amber-300 tabular-nums">
                {EARNER_PASS_PRICE_ETH} ETH · ${EARNER_PASS_PRICE_USD.toFixed(2)}
              </span>
            </div>

            {statusMsg && (
              <div className="px-3 py-1.5 rounded-xl bg-purple-500/20 border border-purple-300/60 text-purple-100 text-[11px] sm:text-xs font-bold">
                {statusMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 mobile-landscape:grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                data-promo-target="exchange-pass"
                disabled={payingPass}
                onClick={handleActivatePass}
                className={`btn-gloss-emerald w-full py-2 sm:py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black text-white flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55 ${
                  promoPassPress ? 'scale-95 ring-2 ring-white brightness-125' : ''
                }`}
              >
                <Wallet className="w-4 h-4 shrink-0" />
                <span>{payingPass ? 'Verifying...' : `Unlock · ${EARNER_PASS_PRICE_ETH} ETH`}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  onBack();
                }}
                className="w-full py-2 sm:py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-black text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Lobby</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <main
        aria-hidden={!profile.hasEarnerPass}
        className={`mx-auto w-full ${
          !profile.hasEarnerPass ? 'pointer-events-none select-none opacity-35' : ''
        } ${
          compactMobileLayout
            ? 'px-3 pt-2 pb-4 space-y-2.5 flex-1 flex flex-col justify-start'
            : 'max-w-4xl safe-px pt-3.5 sm:pt-6 space-y-3.5 sm:space-y-5'
        }`}
      >
        {statusMsg && (
          <div className="px-4 py-2.5 rounded-2xl bg-purple-500/20 border border-purple-300/60 text-purple-100 text-sm font-extrabold">
            {statusMsg}
          </div>
        )}

        {/* Balances & Account Overview */}
        <section className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <div
            className={`rounded-3xl bg-slate-800/85 border-2 border-purple-400/40 shadow-xl ${
              compactMobileLayout ? 'p-2.5 rounded-2xl' : 'p-4'
            }`}
          >
            <div className={`${compactMobileLayout ? 'text-[10px]' : 'text-xs'} font-bold uppercase tracking-wider text-purple-300`}>
              Ready Orichalcum
            </div>
            <div
              className={`font-black text-white tabular-nums mt-0.5 flex items-center gap-1.5 ${
                compactMobileLayout ? 'font-sans text-lg' : 'font-display text-3xl gap-2'
              }`}
            >
              <OrichalcumIcon className={compactMobileLayout ? 'w-4 h-4 shrink-0' : 'w-6 h-6'} />
              <span>{profile.orichalcumReady.toLocaleString()}</span>
            </div>
            <p className={`${compactMobileLayout ? 'text-[10px] leading-tight' : 'text-[11px]'} text-slate-300 mt-0.5`}>
              Instant · {ORI_PER_USD.toLocaleString()} Ori = $1
            </p>
          </div>

          <div
            className={`rounded-3xl bg-slate-800/85 border-2 border-emerald-400/40 shadow-xl ${
              compactMobileLayout ? 'p-2.5 rounded-2xl' : 'p-4'
            }`}
          >
            <div className={`${compactMobileLayout ? 'text-[10px]' : 'text-xs'} font-bold uppercase tracking-wider text-emerald-300`}>
              Total WD (USDC)
            </div>
            <div
              className={`font-black text-emerald-300 tabular-nums mt-0.5 flex items-center gap-0.5 ${
                compactMobileLayout ? 'font-sans text-lg' : 'font-display text-3xl gap-1'
              }`}
            >
              <DollarSign className={compactMobileLayout ? 'w-4 h-4 shrink-0' : 'w-6 h-6'} />
              <span>{profile.usdBalance.toFixed(2)}</span>
            </div>
            <p className={`${compactMobileLayout ? 'text-[10px] leading-tight' : 'text-[11px]'} text-slate-300 mt-0.5`}>
              Min WD ${MIN_WITHDRAW_USD} USDC · Base Mainnet
            </p>
          </div>
        </section>

        {/* Direct Income & Earner Pass Status */}
        <section
          className={`rounded-3xl bg-slate-800/85 border border-slate-700 ${
            compactMobileLayout ? 'p-2.5 rounded-2xl' : 'p-4 sm:p-5'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div className="min-w-0">
              <div className="text-[11px] font-black uppercase tracking-wider text-sky-300">
                Direct Orichalcum Income
              </div>
              <h2 className={`font-display font-bold text-white ${compactMobileLayout ? 'text-sm' : 'text-lg'}`}>
                Instant ORI → USDC (Base) Withdrawal
              </h2>
              <p className={`${compactMobileLayout ? 'text-[10px]' : 'text-xs'} text-slate-300 mt-0.5 leading-relaxed`}>
                All Orichalcum earned from Battles, Arena, Roulette &amp; Quests converts directly to USDC on Base.
              </p>
              {profile.walletAddress && (
                <p className="text-[11px] font-extrabold text-emerald-300 mt-1 font-mono">
                  Payout Wallet (Base USDC): {shortenWalletAddress(profile.walletAddress)}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span
                className={`px-3 py-1.5 rounded-xl text-xs font-black border ${
                  profile.hasEarnerPass
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                    : 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                }`}
              >
                {profile.hasEarnerPass ? 'SlimePass: ACTIVE' : 'SlimePass: LOCKED'}
              </span>
            </div>
          </div>
        </section>

        {/* Unified Direct ORI -> USDC Withdrawal Form */}
        <form
          onSubmit={handleDirectWithdraw}
          className={`rounded-3xl bg-slate-800/85 border border-purple-400/35 ${
            compactMobileLayout ? 'p-3 rounded-2xl space-y-2' : 'p-4 sm:p-5 space-y-3.5'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-purple-300" />
              <h2 className={`font-display font-bold text-white ${compactMobileLayout ? 'text-base' : 'text-lg'}`}>
                Withdraw ORI to USDC (Base)
              </h2>
            </div>
            <span className="text-xs font-bold text-emerald-300 tabular-nums flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{ORI_PER_USD.toLocaleString()} Ori = 1 USDC · 5% Fee · Friday Batch</span>
            </span>
          </div>

          <div>
            <label htmlFor="exchange-ori-input" className="block text-xs font-bold text-slate-300 mb-1">
              Ready Orichalcum Amount (Min {MIN_EXCHANGE_ORI.toLocaleString()} Ori = ${MIN_WITHDRAW_USD})
            </label>
            <input
              id="exchange-ori-input"
              type="number"
              min={MIN_EXCHANGE_ORI}
              step={1000}
              value={oriInput}
              onChange={(e) => setOriInput(e.target.value)}
              className={`w-full px-3.5 rounded-xl bg-slate-950 border border-slate-600 text-sm font-black text-white tabular-nums focus:border-purple-400 focus:outline-none ${
                compactMobileLayout ? 'py-1.5' : 'py-2.5'
              }`}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 mt-2 tabular-nums">
              <span>
                Gross: <strong className="text-white">${grossUsdPreview.toFixed(2)}</strong> · Fee (5%):{' '}
                <strong className="text-rose-300">-${withdrawFeePreview.toFixed(2)}</strong> · Net:{' '}
                <strong className="text-emerald-300">${Math.max(0, withdrawNetPreview).toFixed(2)} USDC</strong>
              </span>
              <button
                type="button"
                onClick={() => setOriInput(String(Math.max(MIN_EXCHANGE_ORI, profile.orichalcumReady)))}
                className="text-purple-300 hover:text-purple-200 font-black cursor-pointer"
              >
                Use Max
              </button>
            </div>
          </div>

          <button
            type="submit"
            data-promo-target="exchange-submit"
            disabled={
              !profile.hasEarnerPass ||
              parsedOri < MIN_EXCHANGE_ORI ||
              profile.orichalcumReady < parsedOri
            }
            className={`btn-gloss-emerald w-full py-2.5 px-4 rounded-2xl font-black text-sm text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-transform ${
              promoExchangePress ? 'scale-95 ring-2 ring-white brightness-125' : ''
            }`}
          >
            {!profile.hasEarnerPass && <Lock className="w-4 h-4" />}
            <span>
              {!profile.hasEarnerPass
                ? `Locked — Buy $${EARNER_PASS_PRICE_USD.toFixed(2)} SlimePass`
                : `Withdraw $${Math.max(0, withdrawNetPreview).toFixed(2)} USDC (Friday Batch)`}
            </span>
          </button>
        </form>

        {/* Withdrawal History */}
        {!compactMobileLayout && (
          <section className="rounded-3xl bg-slate-800/85 border border-slate-700 p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-white">
              Withdrawal History ({profile.withdrawalRequests.length})
            </h2>
            {profile.withdrawalRequests.length === 0 ? (
              <p className="text-xs text-slate-400">
                No withdrawal requests yet. Minimum ${MIN_EXCHANGE_USD} ({MIN_EXCHANGE_ORI.toLocaleString()} Ready Ori) required to exchange and withdraw.
              </p>
            ) : (
              <div className="space-y-2">
                {profile.withdrawalRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-2xl bg-slate-950/75 border border-slate-700 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums"
                  >
                    <div>
                      <div className="font-black text-white">
                        ${req.netUsd.toFixed(2)} Net (${req.grossUsd.toFixed(2)} Gross − ${req.feeUsd.toFixed(2)} Fee)
                      </div>
                      <div className="text-slate-400 mt-0.5">Submitted {req.createdAtDate}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-300/40 text-amber-200 font-black">
                      {req.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};
