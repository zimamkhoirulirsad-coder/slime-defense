import React from 'react';
import { ArrowLeft, Mail, ShieldCheck } from './PixelIcons';

export type LegalRoute = '/terms' | '/privacy' | '/contact';

const EFFECTIVE_DATE = 'December 10, 2026';
const VERSION = '1.0';

export const LegalPage: React.FC<{
  route: LegalRoute;
  onNavigate: (path: string) => void;
}> = ({ route, onNavigate }) => {
  const go = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="pixel-screen-shell min-h-[100dvh] text-white pb-14">
      <header className="sticky top-0 z-30 bg-[#070b1a]/95 backdrop-blur-md border-b-2 border-[#2a3b7a]">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="lobby-icon-tile px-3 py-1.5 rounded-lg text-xs font-black text-amber-200 flex items-center gap-1.5 hover:brightness-115 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Game</span>
          </button>

          <nav aria-label="Legal Navigation" className="flex items-center gap-2 text-xs font-bold">
            <a
              href="/terms"
              onClick={(e) => go(e, '/terms')}
              className={`px-2.5 py-1 rounded-lg border ${
                route === '/terms'
                  ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                  : 'border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              Terms
            </a>
            <a
              href="/privacy"
              onClick={(e) => go(e, '/privacy')}
              className={`px-2.5 py-1 rounded-lg border ${
                route === '/privacy'
                  ? 'bg-sky-400/20 border-sky-300 text-sky-200'
                  : 'border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              Privacy
            </a>
            <a
              href="/contact"
              onClick={(e) => go(e, '/contact')}
              className={`px-2.5 py-1 rounded-lg border ${
                route === '/contact'
                  ? 'bg-emerald-400/20 border-emerald-300 text-emerald-200'
                  : 'border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              Contact
            </a>
          </nav>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-6 space-y-5">
        {route === '/terms' && (
          <article className="pixel-panel p-5 sm:p-7 space-y-4 text-xs sm:text-sm text-slate-200 leading-relaxed">
            <div className="border-b border-slate-700/80 pb-4">
              <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                Effective date: {EFFECTIVE_DATE} · Version: {VERSION}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                Slime Defense — Terms of Service
              </h1>
              <p className="text-slate-300 mt-2">
                Slime Defense (&quot;the Game&quot;, &quot;we&quot;, &quot;us&quot;) is a skill-based tower defense game playable at{' '}
                <strong className="text-white">slimedefense.com</strong> on the{' '}
                <strong className="text-sky-300">Base</strong> network. By connecting your wallet, creating an account, or playing the Game, you agree to these Terms. If you do not agree, do not play.
              </p>
            </div>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-amber-300">1. Eligibility</h2>
              <p>
                You must be at least 18 years old (or the age of majority where you live, whichever is higher) to play, purchase, or earn in the Game. You may not play if you are located in, or a resident of, a jurisdiction where participation in play-to-earn games or crypto-asset services is prohibited.
              </p>
              <p>
                One account per person. Creating or using multiple accounts to gain an advantage or to farm rewards is prohibited (see Section 8).
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-amber-300">2. Accounts and Wallets</h2>
              <p>
                Your account is identified by your public EVM wallet address. Login is by wallet signature; we never ask for, and you must never share, your private key or seed phrase. Anyone asking for them is not us.
              </p>
              <p>
                You are solely responsible for the security of your wallet. If you lose access to your wallet, we cannot recover your account, items, or balances. You are responsible for all activity that occurs through your wallet.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-amber-300">3. Virtual Items and Currencies</h2>
              <p>
                The Game uses virtual items and currencies, including Battle Gold (valid only within a single run), Crystal, Gems, and Tickets. Virtual items and currencies are licensed to you for use in the Game; they are not your property, have no cash value outside the exchange described in Section 6, and cannot be transferred, sold, or traded outside the Game unless we explicitly enable it.
              </p>
              <p>
                We may adjust prices, drop rates, rewards, and item statistics to keep the Game balanced and sustainable. Material changes to earning or exchange terms will be announced in advance (see Section 11). Crystal is an in-game reward unit, not a cryptocurrency, security, or investment. Earning is never guaranteed and past rewards do not promise future rewards.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-amber-300">4. Purchases</h2>
              <p>
                Optional purchases (such as the SlimePass at $0.50, or $0.30 via Farcaster Mini App, and Gem packs from $1 to $25) are priced and paid in ETH on the Base network. Prices are shown in-game before you confirm.
              </p>
              <p>
                Blockchain transactions are final once confirmed. Because payments settle on-chain, purchases are generally non-refundable. If a payment succeeds on-chain but the purchased item is not delivered, or you are charged twice for the same purchase, contact support with your wallet address and transaction hash; we will deliver the item or refund the duplicate or undelivered payment. You are responsible for network (gas) fees and for any taxes that apply to you.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-amber-300">5. SlimePass</h2>
              <p>
                The SlimePass ($0.50 in ETH on Base, or $0.30 via Farcaster Mini App) is a one-time purchase per wallet that unlocks withdrawal of Crystal (Section 6), 2x battle speed, and starter bonus rewards (+100 Crystal and +100 Gems) as described in-game. The SlimePass is tied to the wallet that purchased it and is not transferable.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-amber-300">6. Earning and Withdrawals</h2>
              <p>
                Crystal is earned through gameplay and quests as described in-game. Exchange rate: <strong>5,000 Crystal = 1 USDC</strong>, with a <strong>5% exchange fee</strong> deducted from each withdrawal.
              </p>
              <p>
                Withdrawals require an active SlimePass and a minimum balance of <strong>5,000 Crystal ($1.00)</strong>. Withdrawals are paid in <strong>USDC on the Base network</strong> to the wallet connected to your account — never to a different address. Payouts are queued and processed in order; processing may take longer during reviews or network congestion.
              </p>
              <p>
                We may change the exchange rate, fee, minimum, or schedule with advance notice in-game or on this page. Changes do not apply retroactively to withdrawal requests already submitted. We may delay, review, or refuse a withdrawal where we reasonably suspect cheating, abuse, or a violation of these Terms (Section 8), and we may ask for additional information before paying out.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-amber-300">7. Gacha</h2>
              <p>
                Gacha spins cost 55 Gems. Published odds: Common 55%, Rare 29%, Epic 12%, Legendary 4%. Outcomes are random; no specific item is guaranteed. Duplicate Slimes convert into upgrade duplicates/shards for leveling up as shown in-game.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-amber-300">8. Fair Play</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li>Automated bots, scripts, or macros that play the Game for you are prohibited.</li>
                <li>Tampering with the game client, network traffic, or game data is prohibited.</li>
                <li>Exploiting bugs or unintended mechanics to gain rewards is prohibited — report bugs to support instead.</li>
                <li>Multi-account abuse, account sharing, selling accounts, fraud, or money laundering are prohibited.</li>
              </ul>
              <p>
                Violations may result in reward clawback, balance forfeiture, account suspension, or permanent ban, at our reasonable discretion. If you believe a sanction was applied in error, contact support to appeal.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-amber-300">9. Availability and Changes to the Game</h2>
              <p>
                The Game is provided &quot;as is&quot; and &quot;as available&quot;. We do not guarantee uninterrupted or error-free operation. We may update, rebalance, suspend, or discontinue the Game or any feature. If we permanently discontinue the Game, we will announce a withdrawal window of at least 30 days during which eligible Crystal balances can be withdrawn under Section 6.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-amber-300">10. Liability</h2>
              <p>
                To the maximum extent permitted by law, we are not liable for indirect, incidental, or consequential damages, or for losses arising from wallet compromise, network failures, blockchain congestion, or third-party services. Nothing in these Terms limits liability that cannot be limited by law.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-amber-300">11. Changes to These Terms</h2>
              <p>
                We may update these Terms. The version and effective date at the top of this page show the current version. Continued play after an update takes effect means you accept the updated Terms.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-amber-300">12. Contact</h2>
              <p>
                Questions about these Terms:{' '}
                <a href="mailto:support@slimedefense.com" className="text-amber-300 underline font-bold">
                  support@slimedefense.com
                </a>
                . Never send your seed phrase or private key to anyone, including us.
              </p>
            </section>
          </article>
        )}

        {route === '/privacy' && (
          <article className="pixel-panel p-5 sm:p-7 space-y-4 text-xs sm:text-sm text-slate-200 leading-relaxed">
            <div className="border-b border-slate-700/80 pb-4">
              <div className="text-[11px] font-black uppercase tracking-wider text-sky-300">
                Effective date: {EFFECTIVE_DATE} · Version: {VERSION}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                Slime Defense — Privacy Policy
              </h1>
              <p className="text-slate-300 mt-2">
                This policy explains what data Slime Defense (&quot;we&quot;) collects when you play at{' '}
                <strong className="text-white">slimedefense.com</strong>, and why.
              </p>
            </div>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-sky-300">What We Collect</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  <strong>Wallet data:</strong> Your public EVM wallet address, used as your account ID. We never request or store private keys or seed phrases.
                </li>
                <li>
                  <strong>Game data:</strong> Your chosen username, gameplay progression, inventory, balances, quest, and battle history.
                </li>
                <li>
                  <strong>Transaction data:</strong> Records of purchases and withdrawals. Blockchain transactions are public by nature and visible to anyone on the Base network.
                </li>
                <li>
                  <strong>Technical data:</strong> IP address, browser/device type, and server logs generated by our hosting provider for security and debugging. We do not use advertising cookies or third-party ad trackers.
                </li>
              </ul>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-sky-300">Why We Collect It</h2>
              <p>
                To operate your account and the Game, process purchases and withdrawals, prevent cheating and abuse, secure the service, and answer support requests.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-sky-300">Sharing</h2>
              <p>
                We do not sell your data. We share data only with service providers needed to run the Game (hosting, database, and Base RPC providers), or where required by law. Your wallet address and transactions are public on-chain regardless of us.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-sky-300">Retention and Your Rights</h2>
              <p>
                We keep account and game data while your account exists and for as long as needed for legal, tax, and anti-fraud purposes. You may ask us to access, correct, or delete your off-chain personal data by contacting{' '}
                <a href="mailto:support@slimedefense.com" className="text-sky-300 underline font-bold">
                  support@slimedefense.com
                </a>
                . On-chain records cannot be deleted by anyone.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-sky-300">Children</h2>
              <p>
                The Game is not intended for anyone under 18. We do not knowingly collect data from minors.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-bold text-sky-300">Changes and Contact</h2>
              <p>
                We will post updates on this page with a new effective date and version number. Privacy questions:{' '}
                <a href="mailto:support@slimedefense.com" className="text-sky-300 underline font-bold">
                  support@slimedefense.com
                </a>
                .
              </p>
            </section>
          </article>
        )}

        {route === '/contact' && (
          <article className="pixel-panel p-5 sm:p-7 space-y-4 text-xs sm:text-sm text-slate-200 leading-relaxed">
            <div className="border-b border-slate-700/80 pb-4 flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5 text-emerald-300" />
              </div>
              <div>
                <div className="text-[11px] font-black uppercase tracking-wider text-emerald-300">
                  Support &amp; Community
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
                  Contact Slime Defense
                </h1>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900/90 border border-emerald-400/35 p-4 space-y-2">
              <div className="text-xs font-black uppercase tracking-wider text-emerald-300">
                Official Support Email
              </div>
              <a
                href="mailto:support@slimedefense.com"
                className="inline-block text-base sm:text-lg font-black text-amber-300 underline"
              >
                support@slimedefense.com
              </a>
              <p className="text-xs text-slate-300">
                We aim to respond within <strong>2 business days</strong>.
              </p>
            </div>

            <section className="space-y-2">
              <h2 className="font-display text-base font-bold text-amber-300">
                Include These Details for Faster Help
              </h2>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  Your <strong>public wallet address</strong> (never send your seed phrase or private key).
                </li>
                <li>
                  The <strong>Base transaction hash</strong>, if your issue involves an ETH top-up, SlimePass, or USDC withdrawal.
                </li>
                <li>A short description of the issue and, if possible, a screenshot.</li>
              </ul>
            </section>

            <div className="rounded-2xl bg-slate-900/80 border border-slate-700 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-sky-300 shrink-0" />
                <div>
                  <div className="text-xs font-black text-white">Official Community</div>
                  <div className="text-xs text-slate-400">Follow updates &amp; patch notes on X</div>
                </div>
              </div>
              <a
                href="https://x.com/SlimeDefense"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-sky-500/20 border border-sky-400/50 text-xs font-black text-sky-200 hover:brightness-120 shrink-0"
              >
                @SlimeDefense
              </a>
            </div>
          </article>
        )}
      </main>
    </div>
  );
};
