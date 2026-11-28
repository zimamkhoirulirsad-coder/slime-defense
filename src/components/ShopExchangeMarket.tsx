import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Clock,
  DollarSign,
  Lock,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  EARNER_PASS_PRICE_USD,
  MIN_EXCHANGE_ORI,
  MIN_EXCHANGE_USD,
  MIN_WITHDRAW_USD,
  OPERATOR_BUFF_COST_ORI,
  OPERATOR_BUFF_MAX_LEVEL,
  OPERATOR_TICKET_COST_ORI,
  ORI_PER_USD,
  VAULT_VESTING_DAYS,
  WITHDRAW_FEE_RATE,
  buyEarnerPass,
  buyOperatorAtkBuff,
  buyOperatorGoldBuff,
  buyOperatorTicket,
  buySlimeFromShop,
  exchangeOrichalcumToUsd,
  getAccountAgeDays,
  getDailyUnlockCap,
  getDateKey,
  getSlimeGemPrice,
  getTotalVaultOrichalcum,
  requestUsdWithdrawal,
} from '../game/economy';
import {
  ELEMENT_META,
  RARITY_META,
  SLIME_CATALOG,
  SLIME_MAP,
  getEffectiveSlimeEffect,
  getSlimePowerScore,
} from '../game/slimeCatalog';
import { soundFx } from '../game/sound';
import type { ElementType, PlayerProfile, SlimeDefinition } from '../game/types';
import { GemIcon, OrichalcumIcon, SlimeSprite, TicketIcon } from './SlimeSprite';

function formatSlimeEffectLine(slime: SlimeDefinition): {
  title: string;
  scaling: string;
  badgeClass: string;
} {
  const lv1 = getEffectiveSlimeEffect(slime, 1);
  const lv5 = getEffectiveSlimeEffect(slime, 5);
  switch (slime.effectType) {
    case 'chain_lightning':
      return {
        title: 'Chain Lightning',
        scaling: `1★→5★: ${lv1.chancePct}%→${lv5.chancePct}% · ${lv1.durationSec}s→${lv5.durationSec}s (${lv1.targets}→${lv5.targets} foes)`,
        badgeClass: 'bg-amber-400/15 border-amber-300/40 text-amber-200',
      };
    case 'burn':
      return {
        title: 'Fire Burn',
        scaling: `1★→5★: ${lv1.chancePct}%→${lv5.chancePct}% · ${lv1.durationSec}s→${lv5.durationSec}s burn`,
        badgeClass: 'bg-rose-500/15 border-rose-400/40 text-rose-200',
      };
    case 'freeze':
      return {
        title: 'Ice Freeze',
        scaling: `1★→5★: ${lv1.chancePct}%→${lv5.chancePct}% · ${lv1.durationSec}s→${lv5.durationSec}s freeze`,
        badgeClass: 'bg-sky-500/15 border-sky-400/40 text-sky-200',
      };
    case 'poison':
      return {
        title: 'Nature Poison',
        scaling: `1★→5★: ${lv1.chancePct}%→${lv5.chancePct}% · ${lv1.durationSec}s→${lv5.durationSec}s venom`,
        badgeClass: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200',
      };
    case 'none':
    default:
      return {
        title: 'Plain Attacker',
        scaling: 'Reliable raw damage at every star level',
        badgeClass: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200',
      };
  }
}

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
  <header className="sticky top-0 z-30 w-full bg-slate-900/95 border-b-2 border-white/15 px-3 sm:px-6 py-3">
    <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            onBack();
          }}
          aria-label="Back to Lobby"
          className="w-11 h-11 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-600 flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
        <h1 className="font-display text-xl sm:text-2xl font-bold text-amber-300 tracking-wide">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div
          aria-label="Ready Orichalcum Balance"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950 border border-purple-400/40 text-xs sm:text-sm font-black tabular-nums"
        >
          <OrichalcumIcon className="w-4 h-4" />
          <span>{profile.orichalcumReady.toLocaleString()}</span>
        </div>
        <div
          aria-label="Gems Balance"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950 border border-sky-400/40 text-xs sm:text-sm font-black tabular-nums"
        >
          <GemIcon className="w-4 h-4" />
          <span>{profile.gems.toLocaleString()}</span>
        </div>
      </div>
    </div>
  </header>
);

export const ShopScreen: React.FC<{
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  onBack: () => void;
}> = ({ profile, onUpdateProfile, onBack }) => {
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleBuySlime = (slimeId: string) => {
    const res = buySlimeFromShop(profile, slimeId);
    if (!res.purchased) {
      soundFx.playError();
      setFeedback(res.error ?? 'Unable to purchase slime');
      return;
    }
    const slimeName = SLIME_MAP[slimeId]?.name ?? 'Guardian Slime';
    soundFx.playWin();
    onUpdateProfile(res.profile);
    setFeedback(`Purchased ${slimeName} for ${res.price} Gems!`);
  };

  const buyTicketWithGems = (gemCost: number, ticketCount: number) => {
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

  const handleBuyAtkBuff = () => {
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

  const handleBuyGoldBuff = () => {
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

  const handleBuyOperatorTicket = () => {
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

  const handleBuyEarnerPass = () => {
    const res = buyEarnerPass(profile);
    if (!res.purchased) {
      soundFx.playError();
      setFeedback(res.error ?? 'Earner Pass already active');
      return;
    }
    soundFx.playWin();
    onUpdateProfile(res.profile);
    setFeedback('Earner Pass activated (simulated $1 checkout)! Operator Exchange unlocked.');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950 text-white pb-12">
      <SubScreenHeader title="Slime Shop" profile={profile} onBack={onBack} />

      <main className="max-w-5xl mx-auto px-4 pt-5 space-y-6">
        <div className="rounded-3xl bg-gradient-to-r from-sky-950/90 via-indigo-900/80 to-purple-950/90 border-2 border-sky-400/35 p-5 shadow-xl">
          <h2 className="font-display text-2xl font-bold text-amber-300">
            Guardian Slime &amp; Operator Shop
          </h2>
          <p className="text-sm text-slate-200 max-w-2xl mt-1">
            Recruit from {SLIME_CATALOG.length} Guardian Slimes across Fire, Ice, Lightning, and Nature, or invest Ready Orichalcum into permanent Operator Buffs.
          </p>
        </div>

        {feedback && (
          <div className="px-4 py-2.5 rounded-2xl bg-amber-400/20 border border-amber-300/60 text-amber-200 text-sm font-extrabold">
            {feedback}
          </div>
        )}

        {/* Operator Shop (Orichalcum Sink + Earner Pass) */}
        <section className="rounded-3xl bg-purple-950/35 border-2 border-purple-400/40 p-4 sm:p-5 space-y-3 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-300" />
              <h3 className="font-display text-lg font-bold text-purple-200">
                Operator Shop (Ready Orichalcum)
              </h3>
            </div>
            <span className="text-xs font-black text-purple-200 tabular-nums">
              Ready: {profile.orichalcumReady.toLocaleString()} Ori
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* +5% ATK Buff */}
            <div className="rounded-2xl bg-slate-900/85 border border-rose-400/35 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-display text-base font-bold text-rose-300">
                  +5% ATK (All Slimes)
                </div>
                <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
                  Permanent combat buff · {profile.operatorAtkLevel}/{OPERATOR_BUFF_MAX_LEVEL} (+{profile.operatorAtkLevel * 5}%)
                </p>
              </div>
              <button
                type="button"
                onClick={handleBuyAtkBuff}
                disabled={
                  profile.operatorAtkLevel >= OPERATOR_BUFF_MAX_LEVEL ||
                  profile.orichalcumReady < OPERATOR_BUFF_COST_ORI
                }
                className="btn-gloss-purple py-2 px-3.5 rounded-xl text-xs font-black text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
              >
                <OrichalcumIcon className="w-4 h-4" />
                <span className="tabular-nums">
                  {profile.operatorAtkLevel >= OPERATOR_BUFF_MAX_LEVEL
                    ? 'MAX'
                    : `${OPERATOR_BUFF_COST_ORI.toLocaleString()}`}
                </span>
              </button>
            </div>

            {/* +5% Gold Gain Buff */}
            <div className="rounded-2xl bg-slate-900/85 border border-amber-400/35 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-display text-base font-bold text-amber-300">
                  +5% Gold Gain
                </div>
                <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
                  Permanent battle gold buff · {profile.operatorGoldLevel}/{OPERATOR_BUFF_MAX_LEVEL} (+{profile.operatorGoldLevel * 5}%)
                </p>
              </div>
              <button
                type="button"
                onClick={handleBuyGoldBuff}
                disabled={
                  profile.operatorGoldLevel >= OPERATOR_BUFF_MAX_LEVEL ||
                  profile.orichalcumReady < OPERATOR_BUFF_COST_ORI
                }
                className="btn-gloss-purple py-2 px-3.5 rounded-xl text-xs font-black text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
              >
                <OrichalcumIcon className="w-4 h-4" />
                <span className="tabular-nums">
                  {profile.operatorGoldLevel >= OPERATOR_BUFF_MAX_LEVEL
                    ? 'MAX'
                    : `${OPERATOR_BUFF_COST_ORI.toLocaleString()}`}
                </span>
              </button>
            </div>

            {/* 1 Infinity Ticket for 500 Ori */}
            <div className="rounded-2xl bg-slate-900/85 border border-sky-400/35 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-display text-base font-bold text-sky-300 flex items-center gap-1.5">
                  <TicketIcon className="w-4 h-4" />
                  <span>1 Infinity Ticket</span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Exchange Ready Orichalcum for an instant battle pass.
                </p>
              </div>
              <button
                type="button"
                onClick={handleBuyOperatorTicket}
                disabled={profile.orichalcumReady < OPERATOR_TICKET_COST_ORI}
                className="btn-gloss-purple py-2 px-3.5 rounded-xl text-xs font-black text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
              >
                <OrichalcumIcon className="w-4 h-4" />
                <span className="tabular-nums">{OPERATOR_TICKET_COST_ORI}</span>
              </button>
            </div>

            {/* Earner Pass ($1 simulated) */}
            <div className="rounded-2xl bg-slate-900/85 border border-emerald-400/40 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-display text-base font-bold text-emerald-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Earner Pass</span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Unlocks Operator USD Exchange &amp; Friday batch withdrawals (local simulation).
                </p>
              </div>
              {profile.hasEarnerPass ? (
                <span className="px-3 py-2 rounded-xl bg-emerald-900/70 border border-emerald-400/60 text-emerald-200 text-xs font-black shrink-0">
                  ACTIVE
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleBuyEarnerPass}
                  className="btn-gloss-emerald py-2 px-3.5 rounded-xl text-xs font-black text-white flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>Buy ${EARNER_PASS_PRICE_USD}</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Direct Slime Catalog */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="font-display text-lg font-bold text-white">Guardian Slimes</h3>
            <span className="text-xs font-bold text-slate-300 tabular-nums">
              Owned: {Object.keys(profile.ownedSlimes).length}/{SLIME_CATALOG.length}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {SLIME_CATALOG.map((slime) => {
              const owned = Boolean(profile.ownedSlimes[slime.id]);
              const price = getSlimeGemPrice(slime.rarity);
              const canAfford = profile.gems >= price;
              const rarity = RARITY_META[slime.rarity];
              const elem = ELEMENT_META[slime.element];

              return (
                <div
                  key={slime.id}
                  className={`rounded-3xl p-4 border-2 flex flex-col justify-between gap-3.5 shadow-lg ${
                    owned
                      ? 'bg-emerald-950/35 border-emerald-400/45'
                      : 'bg-slate-800/85 border-slate-600/75'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-16 h-16 rounded-2xl bg-slate-950/90 border border-slate-700 flex items-center justify-center shrink-0">
                      <SlimeSprite slime={slime} size={54} glow />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${rarity.badgeBg}`}>
                          {rarity.label}
                        </span>
                        <span className={`text-xs font-extrabold ${elem.textClass}`}>
                          {elem.label}
                        </span>
                      </div>
                      <h4 className="font-display text-lg font-bold text-white truncate mt-0.5">
                        {slime.name}
                      </h4>
                      <p className="text-xs text-slate-300 leading-relaxed">{slime.description}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 text-center bg-slate-950/75 rounded-xl p-2 text-xs">
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold">ATK</div>
                      <div className="font-black text-rose-300 tabular-nums">{slime.baseAtk}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold">SPD</div>
                      <div className="font-black text-teal-300 tabular-nums">{slime.baseSpd}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold">RNG</div>
                      <div className="font-black text-sky-300 tabular-nums">
                        {slime.rangeTiles.toFixed(1)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold">CRIT</div>
                      <div className="font-black text-amber-300 tabular-nums">
                        {slime.critChance}%/{slime.critDamage}%
                      </div>
                    </div>
                  </div>

                  {(() => {
                    const fx = formatSlimeEffectLine(slime);
                    return (
                      <div className={`rounded-xl border px-2.5 py-1.5 text-[11px] ${fx.badgeClass}`}>
                        <div className="font-black">{fx.title}</div>
                        <div className="opacity-90 font-semibold leading-snug">{fx.scaling}</div>
                      </div>
                    );
                  })()}

                  {owned ? (
                    <button
                      type="button"
                      disabled
                      className="w-full py-2.5 px-4 rounded-2xl bg-emerald-900/60 border border-emerald-400/50 text-emerald-200 text-xs font-black flex items-center justify-center gap-1.5 cursor-default"
                    >
                      <Check className="w-4 h-4" />
                      <span>Owned</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleBuySlime(slime.id)}
                      disabled={!canAfford}
                      className="btn-gloss-yellow w-full py-2.5 px-4 rounded-2xl font-black text-amber-950 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <GemIcon className="w-4 h-4" />
                      <span className="tabular-nums">Buy · {price}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Infinity Ticket Supplies */}
        <section>
          <h3 className="font-display text-lg font-bold text-white mb-3">Infinity Tickets (Gems)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-slate-800/75 border border-slate-700 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 font-display text-base font-bold text-amber-300">
                  <TicketIcon className="w-5 h-5" />
                  <span>1 Infinity Ticket</span>
                </div>
                <p className="text-xs text-slate-300 mt-1">Jump straight back into Infinity Defense.</p>
              </div>
              <button
                type="button"
                onClick={() => buyTicketWithGems(40, 1)}
                className="btn-gloss-blue py-2 px-4 rounded-xl text-xs font-black text-white flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <GemIcon className="w-4 h-4" />
                <span>40 Gems</span>
              </button>
            </div>

            <div className="rounded-2xl bg-slate-800/75 border border-slate-700 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 font-display text-base font-bold text-amber-300">
                  <TicketIcon className="w-5 h-5" />
                  <span>3 Ticket Bundle</span>
                </div>
                <p className="text-xs text-slate-300 mt-1">Best value for long grinding sessions.</p>
              </div>
              <button
                type="button"
                onClick={() => buyTicketWithGems(100, 3)}
                className="btn-gloss-blue py-2 px-4 rounded-xl text-xs font-black text-white flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <GemIcon className="w-4 h-4" />
                <span>100 Gems</span>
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
  onUpdateProfile: (next: PlayerProfile) => void;
  onBack: () => void;
  compactMobileLayout?: boolean;
  promoPassPress?: boolean;
  promoExchangePress?: boolean;
  nowMs?: number;
}> = ({
  profile,
  onUpdateProfile,
  onBack,
  compactMobileLayout = false,
  promoPassPress = false,
  promoExchangePress = false,
  nowMs: propNowMs,
}) => {
  const [exchangeInput, setExchangeInput] = useState(String(MIN_EXCHANGE_ORI));
  const [withdrawInput, setWithdrawInput] = useState(String(MIN_WITHDRAW_USD));
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const nowMs = propNowMs ?? Date.now();
  const todayKey = getDateKey(nowMs);
  const accountAgeDays = getAccountAgeDays(profile.accountCreatedAtMs, nowMs);
  const dailyCap = getDailyUnlockCap(accountAgeDays);
  const unlockedToday = profile.dailyUnlockDate === todayKey ? profile.dailyUnlockedToday : 0;
  const unlockPct = Math.min(100, Math.round((unlockedToday / dailyCap) * 100));
  const vaultBalance = getTotalVaultOrichalcum(profile);

  const parsedExchangeOri = Math.max(0, Math.floor(Number(exchangeInput) || 0));
  const parsedWithdrawUsd = Math.max(0, Number(withdrawInput) || 0);
  const withdrawFeePreview = Number((parsedWithdrawUsd * WITHDRAW_FEE_RATE).toFixed(2));
  const withdrawNetPreview = Number((parsedWithdrawUsd - withdrawFeePreview).toFixed(2));

  const handleActivatePass = () => {
    const res = buyEarnerPass(profile);
    if (!res.purchased) {
      soundFx.playError();
      setStatusMsg(res.error ?? 'Pass already active');
      return;
    }
    soundFx.playWin();
    onUpdateProfile(res.profile);
    setStatusMsg('Earner Pass activated (simulated $1 checkout)! You can now exchange Ready Ori.');
  };

  const handleExchange = (e: React.FormEvent) => {
    e.preventDefault();
    const res = exchangeOrichalcumToUsd(profile, parsedExchangeOri);
    if (!res.exchanged) {
      soundFx.playError();
      setStatusMsg(res.error ?? 'Exchange failed');
      return;
    }
    soundFx.playWin();
    onUpdateProfile(res.profile);
    setStatusMsg(`Exchanged ${parsedExchangeOri.toLocaleString()} Ready Ori for $${res.usdGained.toFixed(2)} USD!`);
  };

  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    const res = requestUsdWithdrawal(profile, parsedWithdrawUsd, Date.now());
    if (!res.requested) {
      soundFx.playError();
      setStatusMsg(res.error ?? 'Withdrawal failed');
      return;
    }
    soundFx.playCoin();
    onUpdateProfile(res.profile);
    setStatusMsg(
      `Withdrawal of $${res.request!.grossUsd.toFixed(2)} submitted (Net $${res.request!.netUsd.toFixed(2)} after 5% fee) — Queued — Friday batch.`,
    );
  };

  return (
    <div
      className={`bg-gradient-to-b from-purple-950 via-slate-900 to-slate-950 text-white ${
        compactMobileLayout ? 'h-full w-full overflow-hidden flex flex-col' : 'min-h-screen pb-12'
      }`}
    >
      <SubScreenHeader title="Operator Exchange" profile={profile} onBack={onBack} />

      <main
        className={`mx-auto ${
          compactMobileLayout
            ? 'w-full px-3 pt-2 pb-2.5 space-y-2 flex-1 flex flex-col justify-start'
            : 'max-w-4xl px-4 pt-6 space-y-5'
        }`}
      >
        {statusMsg && (
          <div className="px-4 py-2.5 rounded-2xl bg-purple-500/20 border border-purple-300/60 text-purple-100 text-sm font-extrabold">
            {statusMsg}
          </div>
        )}

        {/* Balances & Account Overview */}
        <section
          className={`grid gap-2.5 ${
            compactMobileLayout ? 'grid-cols-3' : 'grid-cols-1 sm:grid-cols-3 gap-3'
          }`}
        >
          <div
            className={`rounded-3xl bg-slate-800/85 border-2 border-purple-400/40 shadow-xl ${
              compactMobileLayout ? 'p-2.5 rounded-2xl' : 'p-4'
            }`}
          >
            <div className={`${compactMobileLayout ? 'text-[10px]' : 'text-xs'} font-bold uppercase tracking-wider text-purple-300`}>
              Harvest Vault
            </div>
            <div
              className={`font-black text-white tabular-nums mt-0.5 flex items-center gap-1.5 ${
                compactMobileLayout ? 'font-sans text-base' : 'font-display text-3xl gap-2'
              }`}
            >
              <OrichalcumIcon className={compactMobileLayout ? 'w-4 h-4 shrink-0' : 'w-6 h-6'} />
              <span>{vaultBalance.toLocaleString()}</span>
            </div>
            <p className={`${compactMobileLayout ? 'text-[9px] leading-tight' : 'text-[11px]'} text-slate-300 mt-0.5`}>
              Vests 1/{VAULT_VESTING_DAYS} daily.
            </p>
          </div>

          <div
            className={`rounded-3xl bg-slate-800/85 border-2 border-sky-400/40 shadow-xl ${
              compactMobileLayout ? 'p-2 rounded-2xl' : 'p-4'
            }`}
          >
            <div className={`${compactMobileLayout ? 'text-[10px]' : 'text-xs'} font-bold uppercase tracking-wider text-sky-300`}>
              Ready Balance
            </div>
            <div
              className={`font-black text-white tabular-nums mt-0.5 flex items-center gap-1.5 ${
                compactMobileLayout ? 'font-sans text-base' : 'font-display text-3xl gap-2'
              }`}
            >
              <OrichalcumIcon className={compactMobileLayout ? 'w-4 h-4 shrink-0' : 'w-6 h-6'} />
              <span>{profile.orichalcumReady.toLocaleString()}</span>
            </div>
            <p className={`${compactMobileLayout ? 'text-[9px] leading-tight' : 'text-[11px]'} text-slate-300 mt-0.5`}>
              {ORI_PER_USD.toLocaleString()} Ori = $1
            </p>
          </div>

          <div
            className={`rounded-3xl bg-slate-800/85 border-2 border-emerald-400/40 shadow-xl ${
              compactMobileLayout ? 'p-2 rounded-2xl' : 'p-4'
            }`}
          >
            <div className={`${compactMobileLayout ? 'text-[10px]' : 'text-xs'} font-bold uppercase tracking-wider text-emerald-300`}>
              USD Balance
            </div>
            <div
              className={`font-black text-emerald-300 tabular-nums mt-0.5 flex items-center gap-0.5 ${
                compactMobileLayout ? 'font-sans text-base' : 'font-display text-3xl gap-1'
              }`}
            >
              <DollarSign className={compactMobileLayout ? 'w-4 h-4 shrink-0' : 'w-6 h-6'} />
              <span>{profile.usdBalance.toFixed(2)}</span>
            </div>
            <p className={`${compactMobileLayout ? 'text-[9px] leading-tight' : 'text-[11px]'} text-slate-300 mt-0.5`}>
              Min withdraw ${MIN_WITHDRAW_USD}.
            </p>
          </div>
        </section>

        {/* Daily Unlock Cap & Pass Status */}
        <section
          className={`rounded-3xl bg-slate-800/85 border border-slate-700 ${
            compactMobileLayout ? 'p-2.5 rounded-2xl space-y-1.5' : 'p-5 space-y-4'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div>
              <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                Account Age: Day {accountAgeDays}
              </div>
              <h2 className={`font-display font-bold text-white ${compactMobileLayout ? 'text-sm' : 'text-lg'}`}>
                Today&apos;s Vault → Ready Unlock Progress
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded-xl text-xs font-black border ${
                  profile.hasEarnerPass
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                    : 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                }`}
              >
                {profile.hasEarnerPass ? 'Earner Pass: ACTIVE' : 'Earner Pass: LOCKED'}
              </span>
              {!profile.hasEarnerPass && (
                <button
                  type="button"
                  data-promo-target="exchange-pass"
                  onClick={handleActivatePass}
                  className={`btn-gloss-emerald px-3.5 py-1.5 rounded-xl text-xs font-black text-white cursor-pointer transition-transform ${
                    promoPassPress ? 'scale-95 ring-2 ring-white brightness-125' : ''
                  }`}
                >
                  Unlock Pass (${EARNER_PASS_PRICE_USD})
                </button>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-bold mb-1.5 tabular-nums">
              <span className="text-slate-300">
                Unlocked Today: {unlockedToday.toLocaleString()} / {dailyCap.toLocaleString()} Ori
              </span>
              <span className="text-amber-300">{unlockPct}%</span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-950 overflow-hidden border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-purple-500 to-sky-400 transition-all"
                style={{ width: `${unlockPct}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-400 mt-1.5">
              Cap tiers: Days 1–7 (150/day) · Days 8–30 (300/day) · Days 31–60 (500/day) · Day 61+ (800/day).
            </div>
          </div>
        </section>

        {/* Exchange & Withdrawal Forms */}
        <div className={`grid ${compactMobileLayout ? 'grid-cols-1 gap-2' : 'grid-cols-1 md:grid-cols-2 gap-5'}`}>
          {/* Ready Ori -> USD */}
          <form
            onSubmit={handleExchange}
            className={`rounded-3xl bg-slate-800/85 border border-purple-400/35 ${
              compactMobileLayout ? 'p-2.5 rounded-2xl space-y-1.5' : 'p-5 space-y-4'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-purple-300" />
                <h2 className={`font-display font-bold text-white ${compactMobileLayout ? 'text-base' : 'text-lg'}`}>
                  Exchange Ready Ori
                </h2>
              </div>
              <span className="text-xs font-bold text-purple-300 tabular-nums">
                {ORI_PER_USD.toLocaleString()} Ori = $1
              </span>
            </div>

            <div>
              <label htmlFor="exchange-ori-input" className="block text-[11px] font-bold text-slate-300 mb-1">
                Ready Orichalcum Amount (Min {MIN_EXCHANGE_ORI.toLocaleString()})
              </label>
              <input
                id="exchange-ori-input"
                type="number"
                min={MIN_EXCHANGE_ORI}
                step={1000}
                value={exchangeInput}
                onChange={(e) => setExchangeInput(e.target.value)}
                className={`w-full px-3 rounded-xl bg-slate-950 border border-slate-600 text-sm font-black text-white tabular-nums focus:border-purple-400 focus:outline-none ${
                  compactMobileLayout ? 'py-1.5' : 'py-2.5'
                }`}
              />
              <div className="flex items-center justify-between text-xs text-slate-400 mt-1 tabular-nums">
                <span>Converts to: ${(parsedExchangeOri / ORI_PER_USD).toFixed(2)} USD</span>
                <button
                  type="button"
                  onClick={() => setExchangeInput(String(Math.max(MIN_EXCHANGE_ORI, profile.orichalcumReady)))}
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
                parsedExchangeOri < MIN_EXCHANGE_ORI ||
                profile.orichalcumReady < parsedExchangeOri
              }
              className={`btn-gloss-purple w-full py-2 px-4 rounded-2xl font-black text-sm text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-transform ${
                promoExchangePress ? 'scale-95 ring-2 ring-white brightness-125' : ''
              }`}
            >
              {!profile.hasEarnerPass && <Lock className="w-4 h-4" />}
              <span>
                {!profile.hasEarnerPass
                  ? `Locked — Buy $${EARNER_PASS_PRICE_USD} Earner Pass`
                  : `Exchange for $${(parsedExchangeOri / ORI_PER_USD).toFixed(2)}`}
              </span>
            </button>
          </form>

          {/* Withdraw USD (5% fee, Friday batch) */}
          <form
            onSubmit={handleWithdraw}
            className={`rounded-3xl bg-slate-800/85 border border-emerald-400/35 ${
              compactMobileLayout ? 'p-2.5 rounded-2xl space-y-1.5' : 'p-5 space-y-4'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-emerald-300" />
                <h2 className={`font-display font-bold text-white ${compactMobileLayout ? 'text-base' : 'text-lg'}`}>
                  Request Withdrawal
                </h2>
              </div>
              <span className="text-xs font-bold text-emerald-300">
                5% Fee · Friday Batch
              </span>
            </div>

            <div>
              <label htmlFor="withdraw-usd-input" className="block text-xs font-bold text-slate-300 mb-1">
                USD Amount (Min ${MIN_WITHDRAW_USD})
              </label>
              <input
                id="withdraw-usd-input"
                type="number"
                min={MIN_WITHDRAW_USD}
                step={0.5}
                value={withdrawInput}
                onChange={(e) => setWithdrawInput(e.target.value)}
                className={`w-full px-3.5 rounded-xl bg-slate-950 border border-slate-600 text-sm font-black text-white tabular-nums focus:border-emerald-400 focus:outline-none ${
                  compactMobileLayout ? 'py-1.5' : 'py-2.5'
                }`}
              />
              <div className="flex items-center justify-between text-xs text-slate-400 mt-1 tabular-nums">
                <span>
                  Fee (5%): ${withdrawFeePreview.toFixed(2)} · Net: ${Math.max(0, withdrawNetPreview).toFixed(2)}
                </span>
                <button
                  type="button"
                  onClick={() => setWithdrawInput(String(Math.max(MIN_WITHDRAW_USD, profile.usdBalance)))}
                  className="text-emerald-300 hover:text-emerald-200 font-black cursor-pointer"
                >
                  Max
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={
                !profile.hasEarnerPass ||
                parsedWithdrawUsd < MIN_WITHDRAW_USD ||
                profile.usdBalance < parsedWithdrawUsd
              }
              className="btn-gloss-emerald w-full py-2 px-4 rounded-2xl font-black text-sm text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>Queue Friday Withdrawal</span>
            </button>
          </form>
        </div>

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

export const MarketScreen: React.FC<{
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  onBack: () => void;
}> = ({ profile, onUpdateProfile, onBack }) => {
  const [filterElem, setFilterElem] = useState<ElementType | 'All'>('All');
  const [notice, setNotice] = useState<string | null>(null);

  const toggleEquipSlime = (slimeId: string) => {
    if (!profile.ownedSlimes[slimeId]) return;
    const isEquipped = profile.equippedDeckIds.includes(slimeId);
    if (isEquipped) {
      if (profile.equippedDeckIds.length <= 1) {
        soundFx.playError();
        setNotice('Keep at least 1 slime in your Arena squad.');
        return;
      }
      soundFx.playClick();
      onUpdateProfile({
        ...profile,
        equippedDeckIds: profile.equippedDeckIds.filter((id) => id !== slimeId),
      });
      setNotice(null);
      return;
    }
    if (profile.equippedDeckIds.length >= 3) {
      soundFx.playError();
      setNotice('Squad is full (3/3). Unequip a slime first or click Equip Best 3.');
      return;
    }
    soundFx.playPop();
    onUpdateProfile({
      ...profile,
      equippedDeckIds: [...profile.equippedDeckIds, slimeId],
    });
    setNotice(null);
  };

  const equipBestThree = () => {
    const ownedDefs = SLIME_CATALOG.filter((s) => Boolean(profile.ownedSlimes[s.id]));
    const sorted = [...ownedDefs].sort(
      (a, b) =>
        getSlimePowerScore(b, profile.operatorAtkLevel) -
        getSlimePowerScore(a, profile.operatorAtkLevel),
    );
    soundFx.playMerge();
    onUpdateProfile({
      ...profile,
      equippedDeckIds: sorted.slice(0, 3).map((s) => s.id),
    });
    setNotice('Equipped your 3 strongest owned Guardian Slimes!');
  };

  const filtered =
    filterElem === 'All'
      ? SLIME_CATALOG
      : SLIME_CATALOG.filter((s) => s.element === filterElem);

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-950 via-slate-900 to-slate-950 text-white pb-12">
      <SubScreenHeader title="Slime Squad Formation" profile={profile} onBack={onBack} />

      <main className="max-w-5xl mx-auto px-4 pt-5 space-y-5">
        {/* Active 3-Slime Arena Squad */}
        <section className="rounded-3xl bg-slate-800/85 border-2 border-emerald-400/40 p-4 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-display text-lg font-bold text-emerald-300">
                Active Arena Squad ({profile.equippedDeckIds.length}/3)
              </h2>
              <p className="text-xs text-slate-300">
                Arena battles use this 3-slime formation; Infinity Mode summons randomly from all owned slimes by rarity weight.
              </p>
            </div>
            <button
              type="button"
              onClick={equipBestThree}
              className="btn-gloss-yellow px-4 py-2 rounded-xl text-xs font-black text-amber-950 flex items-center gap-1.5 cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>Equip Best 3</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 3 }).map((_, idx) => {
              const id = profile.equippedDeckIds[idx];
              const def = id ? SLIME_MAP[id] : null;
              const owned = id ? profile.ownedSlimes[id] : null;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-slate-950/80 border border-emerald-500/30 p-2 flex flex-col items-center justify-center min-h-[84px]"
                >
                  {def && owned ? (
                    <>
                      <SlimeSprite slime={def} size={46} glow />
                      <div className="text-[11px] font-extrabold text-white truncate max-w-full mt-1">
                        {def.name}
                      </div>
                      <div className="text-[10px] font-bold text-amber-300">
                        {def.rarity}
                      </div>
                    </>
                  ) : (
                    <span className="text-xs font-bold text-slate-500">Empty</span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {notice && (
          <div className="px-4 py-2 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-sm font-bold">
            {notice}
          </div>
        )}

        {/* Element Filter Bar */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {(['All', 'Fire', 'Ice', 'Lightning', 'Nature'] as const).map(
            (el) => (
              <button
                key={el}
                type="button"
                onClick={() => {
                  soundFx.playTab();
                  setFilterElem(el);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                  filterElem === el
                    ? 'bg-amber-400 text-amber-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {el === 'All' ? 'All Slimes' : ELEMENT_META[el].label}
              </button>
            ),
          )}
        </div>

        {/* Slime Catalog Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filtered.map((slime) => {
            const owned = Boolean(profile.ownedSlimes[slime.id]);
            const equipped = profile.equippedDeckIds.includes(slime.id);
            const rarity = RARITY_META[slime.rarity];
            const elem = ELEMENT_META[slime.element];

            return (
              <div
                key={slime.id}
                className={`rounded-3xl p-4 border-2 flex flex-col justify-between gap-3 ${
                  owned
                    ? 'bg-slate-800/85 border-slate-600/80'
                    : 'bg-slate-900/60 border-slate-800 opacity-75'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-slate-950/90 border border-slate-700 flex items-center justify-center shrink-0">
                    <SlimeSprite slime={slime} size={54} glow={owned} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${rarity.badgeBg}`}>
                        {rarity.label}
                      </span>
                      <span className={`text-xs font-extrabold ${elem.textClass}`}>
                        {elem.label}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-white truncate mt-0.5">
                      {slime.name}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{slime.description}</p>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5 text-center bg-slate-950/75 rounded-xl p-2 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400 font-bold">ATK</div>
                    <div className="font-black text-rose-300 tabular-nums">{slime.baseAtk}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 font-bold">SPD</div>
                    <div className="font-black text-teal-300 tabular-nums">{slime.baseSpd}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 font-bold">RNG</div>
                    <div className="font-black text-sky-300 tabular-nums">
                      {slime.rangeTiles.toFixed(1)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 font-bold">CRIT</div>
                    <div className="font-black text-amber-300 tabular-nums">
                      {slime.critChance}%/{slime.critDamage}%
                    </div>
                  </div>
                </div>

                {(() => {
                  const fx = formatSlimeEffectLine(slime);
                  return (
                    <div className={`rounded-xl border px-2.5 py-1.5 text-[11px] ${fx.badgeClass}`}>
                      <div className="font-black">{fx.title}</div>
                      <div className="opacity-90 font-semibold leading-snug">{fx.scaling}</div>
                    </div>
                  );
                })()}

                {owned ? (
                  <button
                    type="button"
                    onClick={() => toggleEquipSlime(slime.id)}
                    className={`w-full py-2 px-3 rounded-xl text-xs font-black cursor-pointer border ${
                      equipped
                        ? 'bg-amber-400 text-amber-950 border-amber-200'
                        : 'bg-slate-700 text-white border-slate-500 hover:bg-slate-600'
                    }`}
                  >
                    {equipped ? 'Equipped in Squad' : 'Equip to Squad'}
                  </button>
                ) : (
                  <div className="py-2 px-3 rounded-xl bg-slate-950 text-center text-xs font-bold text-slate-400">
                    Locked — Buy in Shop to unlock
                  </div>
                )}
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
};
