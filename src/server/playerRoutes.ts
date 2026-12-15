import type { Express, Request, Response } from 'express';
import { JsonRpcProvider, parseEther } from 'ethers';
import {
  BASE_CHAIN_ID,
  EARNER_PASS_PRICE_ETH,
  EARNER_PASS_PRICE_USD,
  GACHA_WHEEL_TIERS,
  GEM_TOPUP_PACKAGES,
  OPERATOR_BUFF_COST_ORI,
  OPERATOR_BUFF_MAX_LEVEL,
  OPERATOR_TICKET_COST_ORI,
  TREASURY_WALLET_ADDRESS,
  applyRewardToProfile,
  applySlimeGachaSpin,
  buyEarnerPass,
  buyOperatorAtkBuff,
  buyOperatorGoldBuff,
  buyOperatorTicket,
  creditOrichalcum,
  getDateKey,
  getSlimePassPricing,
  incrementQuestProgress,
  regenerateTickets,
  resolveArenaMatch,
  rollSlimeGacha,
  upgradeSlimeForArena,
  withdrawOrichalcumAsUsd,
  type GachaWheelTierId,
  type PaymentAsset,
} from '../game/economy.ts';
import { SLIME_MAP } from '../game/slimeCatalog.ts';
import { applyDailyResetIfNeeded } from '../game/storage.ts';
import type { ArenaOpponent } from '../game/types.ts';
import type { DatabaseService } from './database.ts';
import { createRateLimiter, sanitizePlainText } from './security.ts';
import type { createWalletAuthService } from './walletAuth.ts';

type WalletAuthService = ReturnType<typeof createWalletAuthService>;

export function registerPlayerRoutes(
  app: Express,
  db: DatabaseService,
  walletAuth: WalletAuthService,
) {
  const gameplayWriteLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 30,
    name: 'player-write',
  });
  const clientLogLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 20,
    name: 'client-log',
  });

  const requireActivePlayer = async (req: Request, res: Response, forceRefresh = false) => {
    const session = walletAuth.verifyBearerHeader(req.headers.authorization);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated' });
      return null;
    }
    if (db.isWalletBlacklisted(session.address)) {
      res.status(403).json({ error: 'Wallet address is blacklisted.' });
      return null;
    }
    const rec = await db.ensurePlayerLoaded(session.address, forceRefresh);
    if (rec.isBanned) {
      res.status(403).json({ error: rec.banReason || 'Account suspended.' });
      return null;
    }
    return { session, player: rec };
  };

  // Public live config (announcements, maintenance mode, slime catalog overrides, feature flags)
  app.get('/api/config/public', (_req, res) => {
    const st = db.getState();
    res.json({
      treasuryWallet: process.env.TREASURY_WALLET_ADDRESS?.trim() || TREASURY_WALLET_ADDRESS,
      liveops: st.config.liveops,
      featureFlags: st.config.featureFlags,
      economy: st.config.economy,
      battle: st.config.battle,
      announcements: st.announcements.filter((a) => a.isActive),
      slimes: st.slimes.filter((s) => s.isActive),
      rouletteSlices: st.rouletteSlices,
    });
  });

  // Server-authoritative Web3 Payment Verification (Base Mainnet ETH Only)

  app.post('/api/payments/submit', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const st = db.getState();
    const treasuryAddress =
      process.env.TREASURY_WALLET_ADDRESS?.trim() || TREASURY_WALLET_ADDRESS;

    const body = (req.body ?? {}) as Record<string, unknown>;
    const itemType = body.itemType === 'slimepass' ? 'slimepass' : 'gems';
    if (body.asset && body.asset !== 'ETH_BASE') {
      res.status(400).json({ error: 'Top-ups and SlimePass only accept ETH on Base Mainnet.' });
      return;
    }
    const asset: PaymentAsset = 'ETH_BASE';
    const packageId = sanitizePlainText(body.packageId, 24);
    const txHash = typeof body.txHash === 'string' ? body.txHash.trim() : '';

    if (!/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
      res.status(400).json({ error: 'Invalid transaction hash (expected 0x + 64 hex characters).' });
      return;
    }

    const passPricing = getSlimePassPricing(session.mode === 'farcaster');
    let expectedUsd = passPricing.priceUsd;
    let expectedEth = passPricing.priceEth;
    const selectedPkg =
      itemType === 'gems' ? GEM_TOPUP_PACKAGES.find((p) => p.id === packageId) : undefined;
    if (itemType === 'gems') {
      if (!selectedPkg) {
        res.status(400).json({ error: 'Invalid Gem Top-Up package.' });
        return;
      }
      expectedUsd = selectedPkg.priceUsd;
      expectedEth = selectedPkg.priceEth;
    }

    // Anti-replay check: each TX hash can only be claimed once (memory + Supabase)
    const alreadyInMemory = st.economyTransactions.some(
      (tx) => tx.referenceId && tx.referenceId.toLowerCase() === txHash.toLowerCase(),
    );
    const alreadyInSupabase = alreadyInMemory ? true : await db.isTxHashUsedInSupabase(txHash);
    if (alreadyInMemory || alreadyInSupabase) {
      res.status(409).json({ error: 'This transaction hash has already been claimed.' });
      return;
    }

    // Fast Base Mainnet (8453) RPC verification with retry for newly broadcast mempool TXs
    const customRpc = process.env.PAYMENT_RPC_URL?.trim();
    const rpcCandidates = Array.from(
      new Set(
        [
          customRpc,
          'https://base-rpc.publicnode.com',
          'https://mainnet.base.org',
          'https://base.llamarpc.com',
        ].filter((u): u is string => Boolean(u)),
      ),
    );

    const minExpectedEthWei = (parseEther(expectedEth) * 90n) / 100n;

    let verifiedStatus: 'verified' | 'pending_rpc' = 'pending_rpc';
    let rejectionError: string | null = null;
    const retryDelays = [0, 700, 1400];

    outer: for (let attempt = 0; attempt < retryDelays.length; attempt++) {
      if (retryDelays[attempt] > 0) {
        await new Promise((r) => setTimeout(r, retryDelays[attempt]));
      }
      for (const rpcUrl of rpcCandidates) {
        try {
          const provider = new JsonRpcProvider(rpcUrl, BASE_CHAIN_ID, { staticNetwork: true });
          const tx = await Promise.race([
            provider.getTransaction(txHash),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 2800)),
          ]);
          if (!tx) continue;

          if (!tx.to || tx.to.toLowerCase() !== treasuryAddress.toLowerCase()) {
            rejectionError = 'ETH recipient does not match Treasury Wallet.';
            break outer;
          }
          if (tx.value < minExpectedEthWei) {
            rejectionError = `ETH value is below the required ${expectedEth} ETH on Base.`;
            break outer;
          }

          const receipt = await Promise.race([
            provider.getTransactionReceipt(txHash),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 1800)),
          ]);
          if (receipt && receipt.status === 0) {
            rejectionError = 'Transaction failed or reverted on Base.';
            break outer;
          }
          verifiedStatus = 'verified';
          break outer;
        } catch {
          // Try next Base RPC candidate smoothly
        }
      }
    }

    if (rejectionError) {
      res.status(400).json({ error: rejectionError });
      return;
    }

    if (itemType === 'slimepass') {
      if (player.profile.hasEarnerPass) {
        res.status(400).json({ error: 'SlimePass is already active on this account.' });
        return;
      }
      const r = buyEarnerPass(player.profile);
      if (!r.purchased) {
        res.status(400).json({ error: r.error || 'SlimePass activation failed.' });
        return;
      }
      player.profile = r.profile;
      player.updatedAt = new Date().toISOString();
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: 'usd',
        delta: 1,
        balanceAfter: player.profile.usdBalance,
        txType: 'slimepass_purchase',
        referenceId: txHash,
        note: `SlimePass unlocked via ${asset} to ${treasuryAddress} (Base #${BASE_CHAIN_ID}, rpc:${verifiedStatus})`,
        actor: session.address,
      });
      db.saveToDisk();
      await db.syncPlayerToSupabase(player);
      res.json({
        ok: true,
        profile: player.profile,
        message: 'SlimePass unlocked! +100 Crystal, +100 Gems, Crystal → USDC (Base) withdrawals & ×2 Battle Speed are now active.',
      });
      return;
    }

    const pkg = selectedPkg!;
    const totalGems = pkg.gems + pkg.bonusGems;
    player.profile = {
      ...player.profile,
      gems: player.profile.gems + totalGems,
    };
    player.updatedAt = new Date().toISOString();
    db.recordEconomyTx({
      walletAddress: session.address,
      currency: 'gems',
      delta: totalGems,
      balanceAfter: player.profile.gems,
      txType: 'gem_topup',
      referenceId: txHash,
      note: `Top-up ${pkg.name} (+${totalGems} Gems / $${pkg.priceUsd} via ${asset}) to ${treasuryAddress} (Base #${BASE_CHAIN_ID}, rpc:${verifiedStatus})`,
      actor: session.address,
    });
    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({
      ok: true,
      profile: player.profile,
      gemsAdded: totalGems,
      message: `Top-up confirmed on Base! +${totalGems.toLocaleString()} Gems credited to your account.`,
    });
  });

  // Fetch synced player profile (with server-side daily reset & ticket regeneration)
  app.get('/api/profile', async (req, res) => {
    const auth = await requireActivePlayer(req, res, true);
    if (!auth) return;
    const now = Date.now();
    const daily = applyDailyResetIfNeeded(auth.player.profile, now);
    const regened = regenerateTickets(daily, now);
    if (regened !== auth.player.profile) {
      auth.player.profile = regened;
      auth.player.updatedAt = new Date().toISOString();
      db.saveToDisk();
      await db.syncPlayerToSupabase(auth.player);
    }
    res.json({ profile: auth.player.profile });
  });

  // Sync player profile to server / Supabase
  app.put('/api/profile', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const body = (req.body ?? {}) as { profile?: Record<string, unknown> };
    const { record, blockedReason } = db.upsertPlayerProfileFromClient(
      auth.session.address,
      body.profile,
    );
    if (blockedReason) {
      res.status(403).json({ error: blockedReason });
      return;
    }
    await db.syncPlayerToSupabase(record);
    res.json({ profile: record.profile });
  });

  // One-time immutable unique username setup
  app.post('/api/profile/username', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const body = (req.body ?? {}) as { username?: unknown };
    const rawUsername = typeof body.username === 'string' ? body.username : '';
    const result = await db.setPlayerUsernameOnce(auth.session.address, rawUsername);
    if (!result.ok || !result.profile) {
      res.status(result.status ?? 400).json({ error: result.error ?? 'Failed to set username.' });
      return;
    }
    res.json({ ok: true, profile: result.profile });
  });

  // Start Infinity Battle (server-authoritative ticket deduction)
  app.post('/api/battle/start', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const now = Date.now();
    const daily = applyDailyResetIfNeeded(auth.player.profile, now);
    const current = regenerateTickets(daily, now);
    if (current.tickets < 1) {
      res.status(400).json({ error: 'Not enough Infinity Tickets.' });
      return;
    }
    const wasFull = current.tickets >= current.maxTickets;
    auth.player.profile = {
      ...current,
      tickets: current.tickets - 1,
      lastTicketUpdateMs: wasFull ? now : current.lastTicketUpdateMs,
    };
    auth.player.updatedAt = new Date().toISOString();
    db.recordEconomyTx({
      walletAddress: auth.session.address,
      currency: 'tickets',
      delta: -1,
      balanceAfter: auth.player.profile.tickets,
      txType: 'battle_entry',
      note: 'Started Infinity Defense battle',
      actor: auth.session.address,
    });
    db.saveToDisk();
    await db.syncPlayerToSupabase(auth.player);
    res.json({ ok: true, profile: auth.player.profile });
  });

  // Record battle run + anti-cheat validation + authoritative reward credit
  app.post('/api/battle/report', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const roundReached = Math.max(1, Math.min(500, Math.floor(Number(body.roundReached) || 1)));
    const kills = Math.max(0, Math.min(50000, Math.floor(Number(body.kills) || 0)));
    const summonsUsed = Math.max(0, Math.min(5000, Math.floor(Number(body.summonsUsed) || 0)));
    const mergesDone = Math.max(0, Math.min(5000, Math.floor(Number(body.mergesDone) || 0)));
    const bossesDefeated = Math.max(0, Math.min(100, Math.floor(Number(body.bossesDefeated) || 0)));
    const orichalcumEarned = Math.max(0, Math.min(10000, Math.floor(Number(body.orichalcumEarned) || 0)));
    const bonusOrichalcum = Math.max(0, Math.min(5000, Math.floor(Number(body.bonusOrichalcum) || 0)));
    const durationSec = Math.max(1, Math.floor(Number(body.durationSec) || 1));

    const minExpectedSec = Math.max(5, (roundReached - 1) * 4);
    const flagged = roundReached >= 10 && durationSec < minExpectedSec;
    const antiCheatScore = flagged
      ? Math.max(5, Math.round((durationSec / minExpectedSec) * 60))
      : 100;

    const st = db.getState();
    const runId = db.makeId('run');
    const nowIso = new Date().toISOString();

    db.recordBattleRun({
      id: runId,
      walletAddress: session.address,
      nickname: player.profile.nickname,
      roundReached,
      kills,
      bossesDefeated,
      orichalcumEarned,
      bonusOrichalcum,
      durationSec,
      antiCheatScore,
      flagged,
      flagReason: flagged
        ? `Round ${roundReached} completed in ${durationSec}s (<${minExpectedSec}s threshold)`
        : null,
      createdAt: nowIso,
    });

    if (flagged) {
      st.securityAlerts.unshift({
        id: db.makeId('sec'),
        walletAddress: session.address,
        severity: 'high',
        category: 'anti_cheat_speed',
        message: `Suspicious battle run ${runId}: Round ${roundReached} in ${durationSec}s`,
        resolved: false,
        resolutionNote: null,
        resolvedBy: null,
        resolvedAt: null,
        createdAt: nowIso,
      });
    } else {
      let quests = incrementQuestProgress(player.profile.quests, 'kills', kills);
      quests = incrementQuestProgress(quests, 'summons', summonsUsed);
      quests = incrementQuestProgress(quests, 'merges', mergesDone);
      quests = quests.map((q) =>
        q.type === 'rounds'
          ? { ...q, progress: Math.min(q.target, Math.max(q.progress, roundReached)) }
          : q,
      );
      const totalOri = orichalcumEarned + bonusOrichalcum;
      const withOri = creditOrichalcum(player.profile, totalOri);
      player.profile = {
        ...withOri,
        bestRound: Math.max(player.profile.bestRound, roundReached),
        totalKills: player.profile.totalKills + kills,
        totalBattles: player.profile.totalBattles + 1,
        totalMerges: player.profile.totalMerges + mergesDone,
        quests,
      };
      player.updatedAt = nowIso;

      if (totalOri > 0) {
        db.recordEconomyTx({
          walletAddress: session.address,
          currency: 'orichalcum',
          delta: totalOri,
          balanceAfter: player.profile.orichalcumReady,
          txType: 'battle_reward',
          referenceId: runId,
          note: `Round ${roundReached}, ${kills} kills`,
          actor: session.address,
        });
      }
      await db.syncPlayerToSupabase(player);
    }

    db.saveToDisk();
    res.json({ ok: true, runId, flagged, antiCheatScore, profile: player.profile });
  });

  // Server-authoritative Stumble-Guys-style Slime Gacha Spin
  app.post('/api/gacha/spin', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const st = db.getState();
    if (!st.config.featureFlags.rouletteEnabled) {
      res.status(403).json({ error: 'Slime Gacha is temporarily disabled.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const tierId: GachaWheelTierId =
      body.tierId === 'elite' || body.tierId === 'mythic' ? body.tierId : 'standard';
    const useFreeDaily = Boolean(body.useFreeDaily);

    const now = Date.now();
    const daily = applyDailyResetIfNeeded(player.profile, now);
    const wonSlime = rollSlimeGacha(tierId);
    const outcome = applySlimeGachaSpin(daily, tierId, useFreeDaily, wonSlime);
    if (!outcome.ok) {
      res.status(400).json({ error: outcome.error || 'Unable to spin Slime Gacha.' });
      return;
    }

    player.profile = outcome.profile;
    player.updatedAt = new Date().toISOString();

    const tier = GACHA_WHEEL_TIERS[tierId];
    const spentGems = useFreeDaily && tier.allowsFreeDaily ? 0 : tier.gemCost;
    if (spentGems > 0) {
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: 'gems',
        delta: -spentGems,
        balanceAfter: player.profile.gems,
        txType: 'gacha_spin',
        referenceId: wonSlime.id,
        note: `${tier.name} -> ${wonSlime.name}${outcome.isDuplicate ? ' (Duplicate)' : ''}`,
        actor: session.address,
      });
    }

    db.recordRouletteSpin({
      id: db.makeId('spin'),
      walletAddress: session.address,
      sliceId: wonSlime.id,
      label: `${wonSlime.name}${outcome.isDuplicate ? ' (Dup +1)' : ''}`,
      rewardType: 'gems',
      rewardAmount: spentGems,
      wasFree: spentGems === 0,
      createdAt: player.updatedAt,
    });

    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({
      ok: true,
      profile: player.profile,
      wonSlime,
      isDuplicate: outcome.isDuplicate,
      newDuplicateCount: outcome.newDuplicateCount,
    });
  });

  // Server-authoritative Non-Starter Slime Upgrade (Duplicates + Gems, Arena-only)
  app.post('/api/slime/upgrade', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const slimeId = sanitizePlainText((req.body as Record<string, unknown>)?.slimeId, 64);
    const prevGems = player.profile.gems;
    const resUpgrade = upgradeSlimeForArena(player.profile, slimeId);
    if (!resUpgrade.ok) {
      res.status(400).json({ error: resUpgrade.error || 'Unable to upgrade slime.' });
      return;
    }
    player.profile = resUpgrade.profile;
    player.updatedAt = new Date().toISOString();
    const gemsSpent = prevGems - player.profile.gems;
    if (gemsSpent > 0) {
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: 'gems',
        delta: -gemsSpent,
        balanceAfter: player.profile.gems,
        txType: 'slime_upgrade',
        referenceId: slimeId,
        note: `Upgraded ${SLIME_MAP[slimeId]?.name ?? slimeId} to Arena Lv.${resUpgrade.newLevel}`,
        actor: session.address,
      });
    }
    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({ ok: true, profile: player.profile, newLevel: resUpgrade.newLevel });
  });

  // Server-authoritative Shop Purchases (Operator Buffs, Tickets, SlimePass)
  app.post('/api/shop/action', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const st = db.getState();
    if (!st.config.featureFlags.shopEnabled) {
      res.status(403).json({ error: 'Shop is temporarily disabled.' });
      return;
    }
    const action = sanitizePlainText((req.body as Record<string, unknown>)?.action, 32);

    if (action === 'atk_buff') {
      const r = buyOperatorAtkBuff(player.profile);
      if (!r.purchased) {
        res.status(400).json({ error: r.error || 'Purchase failed.' });
        return;
      }
      player.profile = r.profile;
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: 'orichalcum',
        delta: -OPERATOR_BUFF_COST_ORI,
        balanceAfter: player.profile.orichalcumReady,
        txType: 'operator_atk_buff',
        note: `ATK Buff Lv.${player.profile.operatorAtkLevel}/${OPERATOR_BUFF_MAX_LEVEL}`,
        actor: session.address,
      });
      db.saveToDisk();
      await db.syncPlayerToSupabase(player);
      res.json({
        ok: true,
        profile: player.profile,
        message: `Permanent +5% All Slime ATK unlocked (${player.profile.operatorAtkLevel}/${OPERATOR_BUFF_MAX_LEVEL})!`,
      });
      return;
    }

    if (action === 'gold_buff') {
      const r = buyOperatorGoldBuff(player.profile);
      if (!r.purchased) {
        res.status(400).json({ error: r.error || 'Purchase failed.' });
        return;
      }
      player.profile = r.profile;
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: 'orichalcum',
        delta: -OPERATOR_BUFF_COST_ORI,
        balanceAfter: player.profile.orichalcumReady,
        txType: 'operator_gold_buff',
        note: `Gold Buff Lv.${player.profile.operatorGoldLevel}/${OPERATOR_BUFF_MAX_LEVEL}`,
        actor: session.address,
      });
      db.saveToDisk();
      await db.syncPlayerToSupabase(player);
      res.json({
        ok: true,
        profile: player.profile,
        message: `Permanent +5% Battle Gold Gain unlocked (${player.profile.operatorGoldLevel}/${OPERATOR_BUFF_MAX_LEVEL})!`,
      });
      return;
    }

    if (action === 'ori_ticket') {
      const r = buyOperatorTicket(player.profile);
      if (!r.purchased) {
        res.status(400).json({ error: r.error || 'Not enough Ready Orichalcum.' });
        return;
      }
      player.profile = r.profile;
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: 'orichalcum',
        delta: -OPERATOR_TICKET_COST_ORI,
        balanceAfter: player.profile.orichalcumReady,
        txType: 'operator_ticket',
        note: 'Purchased +1 Infinity Ticket with Ready Orichalcum',
        actor: session.address,
      });
      db.saveToDisk();
      await db.syncPlayerToSupabase(player);
      res.json({
        ok: true,
        profile: player.profile,
        message: 'Purchased +1 Infinity Ticket with Ready Orichalcum!',
      });
      return;
    }

    if (action === 'gem_ticket_1' || action === 'gem_ticket_3') {
      const gemCost = action === 'gem_ticket_3' ? 100 : 40;
      const ticketCount = action === 'gem_ticket_3' ? 3 : 1;
      if (player.profile.gems < gemCost) {
        res.status(400).json({ error: 'Not enough Gems!' });
        return;
      }
      player.profile = {
        ...player.profile,
        gems: player.profile.gems - gemCost,
        tickets: Math.min(player.profile.maxTickets + 5, player.profile.tickets + ticketCount),
      };
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: 'gems',
        delta: -gemCost,
        balanceAfter: player.profile.gems,
        txType: 'gem_ticket',
        note: `Purchased +${ticketCount} Infinity Ticket(s)`,
        actor: session.address,
      });
      db.saveToDisk();
      await db.syncPlayerToSupabase(player);
      res.json({
        ok: true,
        profile: player.profile,
        message: `Added +${ticketCount} Infinity Ticket(s)!`,
      });
      return;
    }

    if (action === 'earner_pass') {
      res.status(400).json({ error: 'SlimePass can only be purchased with Base ETH/USDC in the Exchange menu.' });
      return;
    }

    res.status(400).json({ error: 'Unknown shop action.' });
  });

  // Server-authoritative ORI -> USD Withdrawal Request
  app.post('/api/exchange/withdraw', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const st = db.getState();
    if (!st.config.featureFlags.exchangeEnabled) {
      res.status(403).json({ error: 'Exchange withdrawals are temporarily disabled.' });
      return;
    }
    const oriAmount = Math.floor(Number((req.body as Record<string, unknown>)?.oriAmount) || 0);
    const resWd = withdrawOrichalcumAsUsd(player.profile, oriAmount, Date.now());
    if (!resWd.requested || !resWd.request) {
      res.status(400).json({ error: resWd.error || 'Withdrawal failed.' });
      return;
    }
    player.profile = resWd.profile;
    player.updatedAt = new Date().toISOString();

    const newWd = {
      id: resWd.request.id,
      walletAddress: session.address,
      nickname: player.profile.nickname,
      createdAtDate: resWd.request.createdAtDate,
      oriAmount,
      grossUsd: resWd.grossUsd,
      feeUsd: resWd.feeUsd,
      netUsd: resWd.netUsd,
      status: 'Queued' as const,
      txHash: null,
      reviewedBy: null,
      reviewNote: null,
      reviewedAt: null,
      createdAt: player.updatedAt,
    };
    st.withdrawals.unshift(newWd);
    db.recordEconomyTx({
      walletAddress: session.address,
      currency: 'usd',
      delta: resWd.netUsd,
      balanceAfter: player.profile.usdBalance,
      txType: 'withdrawal_request',
      referenceId: newWd.id,
      note: `Requested $${resWd.netUsd.toFixed(2)} net ($${resWd.grossUsd.toFixed(2)} gross)`,
      actor: session.address,
    });
    db.saveToDisk();
    await Promise.all([
      db.syncPlayerToSupabase(player),
      db.syncWithdrawalToSupabase(newWd),
    ]);
    res.json({
      ok: true,
      profile: player.profile,
      grossUsd: resWd.grossUsd,
      feeUsd: resWd.feeUsd,
      netUsd: resWd.netUsd,
    });
  });

  // Server-authoritative Quest Claim
  app.post('/api/quest/claim', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const questId = sanitizePlainText((req.body as Record<string, unknown>)?.questId, 64);
    const q = player.profile.quests.find((item) => item.id === questId);
    if (!q) {
      res.status(404).json({ error: 'Quest not found.' });
      return;
    }
    if (q.claimed || q.progress < q.target) {
      res.status(400).json({ error: 'Quest is not ready to claim.' });
      return;
    }
    const rewarded = applyRewardToProfile(player.profile, q.rewardType, q.rewardAmount, Date.now());
    player.profile = {
      ...rewarded,
      quests: player.profile.quests.map((item) =>
        item.id === questId ? { ...item, claimed: true } : item,
      ),
    };
    player.updatedAt = new Date().toISOString();
    db.recordEconomyTx({
      walletAddress: session.address,
      currency: q.rewardType,
      delta: q.rewardAmount,
      balanceAfter:
        q.rewardType === 'gems'
          ? player.profile.gems
          : q.rewardType === 'orichalcum'
            ? player.profile.orichalcumReady
            : player.profile.tickets,
      txType: 'quest_claim',
      referenceId: q.id,
      note: `Claimed quest ${q.title}`,
      actor: session.address,
    });
    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({ ok: true, profile: player.profile });
  });

  // Server-authoritative Mail Claim
  app.post('/api/mail/claim', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const mailId = sanitizePlainText((req.body as Record<string, unknown>)?.mailId, 64);
    const item = player.profile.mail.find((m) => m.id === mailId);
    if (!item || item.claimed || !item.rewardType || !item.rewardAmount) {
      res.status(400).json({ error: 'Mail reward already claimed or unavailable.' });
      return;
    }
    const rewarded = applyRewardToProfile(
      player.profile,
      item.rewardType,
      item.rewardAmount,
      Date.now(),
    );
    player.profile = {
      ...rewarded,
      mail: player.profile.mail.map((m) => (m.id === mailId ? { ...m, claimed: true } : m)),
    };
    player.updatedAt = new Date().toISOString();
    db.recordEconomyTx({
      walletAddress: session.address,
      currency: item.rewardType,
      delta: item.rewardAmount,
      balanceAfter:
        item.rewardType === 'gems'
          ? player.profile.gems
          : item.rewardType === 'orichalcum'
            ? player.profile.orichalcumReady
            : player.profile.tickets,
      txType: 'mail_claim',
      referenceId: item.id,
      note: `Claimed mail ${item.title}`,
      actor: session.address,
    });
    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({ ok: true, profile: player.profile });
  });

  // Server-authoritative Guild Daily Supply Claim
  app.post('/api/guild/claim', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    if (!player.profile.guildId) {
      res.status(400).json({ error: 'Join a Guild Order first to claim daily supplies.' });
      return;
    }
    const today = getDateKey(Date.now());
    if (player.profile.lastGuildClaimDate === today) {
      res.status(400).json({ error: 'Daily Guild Supply Crate already claimed today.' });
      return;
    }
    const withGems = applyRewardToProfile(player.profile, 'gems', 25, Date.now());
    const withOri = applyRewardToProfile(withGems, 'orichalcum', 15, Date.now());
    player.profile = {
      ...withOri,
      lastGuildClaimDate: today,
    };
    player.updatedAt = new Date().toISOString();
    db.recordEconomyTx({
      walletAddress: session.address,
      currency: 'gems',
      delta: 25,
      balanceAfter: player.profile.gems,
      txType: 'guild_supply',
      note: `Daily Guild Crate (${player.profile.guildId})`,
      actor: session.address,
    });
    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({ ok: true, profile: player.profile });
  });

  // Server-authoritative PvP Arena Match Resolution
  app.post('/api/arena/fight', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const st = db.getState();
    if (!st.config.featureFlags.arenaEnabled) {
      res.status(403).json({ error: 'Arena is temporarily disabled.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const opponent = body.opponent as Partial<ArenaOpponent> | undefined;
    if (!opponent || typeof opponent.id !== 'string' || typeof opponent.powerScore !== 'number') {
      res.status(400).json({ error: 'Invalid arena opponent.' });
      return;
    }
    const safeOpp: ArenaOpponent = {
      id: sanitizePlainText(opponent.id, 32, 'opp_1'),
      name: sanitizePlainText(opponent.name, 40, 'Arena Bot'),
      rankTitle: sanitizePlainText(opponent.rankTitle, 24, 'Bronze'),
      leaguePoints: Math.max(0, Math.floor(Number(opponent.leaguePoints) || 1000)),
      powerScore: Math.max(50, Math.floor(Number(opponent.powerScore) || 100)),
      slimeIds: Array.isArray(opponent.slimeIds) ? opponent.slimeIds.slice(0, 3) : ['ember_pup'],
      avatarSlimeId: sanitizePlainText(opponent.avatarSlimeId, 40, 'ember_pup'),
    };

    const daily = applyDailyResetIfNeeded(player.profile, Date.now());
    const result = resolveArenaMatch(daily, safeOpp);
    if (result.limitReached) {
      res.status(400).json({ error: 'Daily Arena limit reached.', limitReached: true });
      return;
    }

    const updatedQuests = incrementQuestProgress(result.profile.quests, 'arena', 1);
    player.profile = { ...result.profile, quests: updatedQuests };
    player.updatedAt = new Date().toISOString();

    const id = db.makeId('arena');
    st.arenaMatches.unshift({
      id,
      walletAddress: session.address,
      nickname: player.profile.nickname,
      opponentId: safeOpp.id,
      opponentName: safeOpp.name,
      won: result.won,
      playerScore: result.playerScore,
      opponentScore: result.opponentScore,
      pointsDelta: result.pointsDelta,
      orichalcumReward: result.orichalcumReward,
      createdAt: player.updatedAt,
    });
    if (st.arenaMatches.length > 500) st.arenaMatches = st.arenaMatches.slice(0, 500);

    if (result.orichalcumReward > 0) {
      db.recordEconomyTx({
        walletAddress: session.address,
        currency: 'orichalcum',
        delta: result.orichalcumReward,
        balanceAfter: player.profile.orichalcumReady,
        txType: 'arena_reward',
        referenceId: id,
        note: `Arena Win vs ${safeOpp.name}`,
        actor: session.address,
      });
    }

    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({
      ok: true,
      profile: player.profile,
      won: result.won,
      pointsDelta: result.pointsDelta,
      orichalcumReward: result.orichalcumReward,
    });
  });

  // Record PvP arena match
  app.post('/api/arena/report', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const st = db.getState();
    const id = db.makeId('arena');
    st.arenaMatches.unshift({
      id,
      walletAddress: session.address,
      nickname: player.profile.nickname,
      opponentId: sanitizePlainText(body.opponentId, 32, 'opp_1'),
      opponentName: sanitizePlainText(body.opponentName, 40, 'Arena Bot'),
      won: Boolean(body.won),
      playerScore: Math.max(0, Math.round(Number(body.playerScore) || 0)),
      opponentScore: Math.max(0, Math.round(Number(body.opponentScore) || 0)),
      pointsDelta: Math.round(Number(body.pointsDelta) || 0),
      orichalcumReward: Math.max(0, Math.round(Number(body.orichalcumReward) || 0)),
      createdAt: new Date().toISOString(),
    });
    if (st.arenaMatches.length > 500) st.arenaMatches = st.arenaMatches.slice(0, 500);
    db.saveToDisk();
    res.json({ ok: true, id });
  });

  // Record Roulette Spin
  app.post('/api/roulette/report', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session } = auth;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const st = db.getState();
    const id = db.makeId('spin');
    const rewardType =
      body.rewardType === 'gems' || body.rewardType === 'tickets' ? body.rewardType : 'orichalcum';
    st.rouletteSpins.unshift({
      id,
      walletAddress: session.address,
      sliceId: sanitizePlainText(body.sliceId, 32, 'r1'),
      label: sanitizePlainText(body.label, 60, 'Reward'),
      rewardType,
      rewardAmount: Math.max(0, Math.floor(Number(body.rewardAmount) || 0)),
      wasFree: body.wasFree !== false,
      createdAt: new Date().toISOString(),
    });
    if (st.rouletteSpins.length > 500) st.rouletteSpins = st.rouletteSpins.slice(0, 500);
    db.saveToDisk();
    res.json({ ok: true, id });
  });

  // Redeem Promo Code
  app.post('/api/promo/redeem', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res);
    if (!auth) return;
    const { session, player } = auth;
    const st = db.getState();
    if (!st.config.featureFlags.promoEnabled) {
      res.status(403).json({ error: 'Promo code redemption is temporarily disabled.' });
      return;
    }

    const code = sanitizePlainText((req.body as Record<string, unknown>)?.code, 32).toUpperCase();
    if (!code) {
      res.status(400).json({ error: 'Enter a promo code.' });
      return;
    }

    const promo = st.promoCodes.find((p) => p.code.toUpperCase() === code);
    if (!promo || !promo.isActive) {
      res.status(404).json({ error: 'Promo code not found or inactive.' });
      return;
    }
    if (promo.expiresAt && new Date(promo.expiresAt).getTime() < Date.now()) {
      res.status(400).json({ error: 'Promo code has expired.' });
      return;
    }
    if (promo.usesCount >= promo.maxUses) {
      res.status(400).json({ error: 'Promo code redemption limit reached.' });
      return;
    }
    const already = st.promoRedemptions.some(
      (r) =>
        r.code.toUpperCase() === code &&
        r.walletAddress.toLowerCase() === session.address.toLowerCase(),
    );
    if (already) {
      res.status(409).json({ error: 'You already redeemed this promo code.' });
      return;
    }

    player.profile = applyRewardToProfile(player.profile, promo.rewardType, promo.rewardAmount);
    player.updatedAt = new Date().toISOString();
    promo.usesCount += 1;
    st.promoRedemptions.unshift({
      id: db.makeId('prd'),
      code: promo.code,
      walletAddress: session.address,
      redeemedAt: new Date().toISOString(),
    });
    db.recordEconomyTx({
      walletAddress: session.address,
      currency: promo.rewardType,
      delta: promo.rewardAmount,
      balanceAfter:
        promo.rewardType === 'gems'
          ? player.profile.gems
          : promo.rewardType === 'orichalcum'
            ? player.profile.orichalcumReady
            : player.profile.tickets,
      txType: 'promo_redeem',
      referenceId: promo.code,
      note: `Redeemed promo ${promo.code}`,
      actor: session.address,
    });
    db.saveToDisk();
    await db.syncPlayerToSupabase(player);
    res.json({
      ok: true,
      rewardType: promo.rewardType,
      rewardAmount: promo.rewardAmount,
      profile: player.profile,
    });
  });

  // Collect client error/diagnostic logs
  app.post('/api/client-log', clientLogLimiter, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const st = db.getState();
    const level =
      body.level === 'warn' || body.level === 'error' ? body.level : 'info';
    st.clientLogs.unshift({
      id: db.makeId('clog'),
      level,
      source: sanitizePlainText(body.source, 80, 'client'),
      message: sanitizePlainText(body.message, 500, ''),
      walletAddress:
        typeof body.walletAddress === 'string'
          ? sanitizePlainText(body.walletAddress, 64)
          : null,
      createdAt: new Date().toISOString(),
    });
    if (st.clientLogs.length > 300) st.clientLogs = st.clientLogs.slice(0, 300);
    db.saveToDisk();
    res.json({ ok: true });
  });

  // Public / Authenticated Global Leaderboard (Infinity Bastion Defense)
  app.get('/api/leaderboard', async (req, res) => {
    await db.hydrateAllPlayersFromSupabase();
    const unlockAtMs = db.getState().config.liveops.leaderboardUnlockAtMs ?? 0;
    const nowMs = Date.now();
    if (unlockAtMs > nowMs) {
      res.json({
        ok: true,
        locked: true,
        unlockAtMs,
        remainingMs: unlockAtMs - nowMs,
        totalPlayers: 0,
        myRank: null,
        entries: [],
      });
      return;
    }

    const authHeader =
      typeof req.headers.authorization === 'string' ? req.headers.authorization : undefined;
    const session = walletAuth.verifyBearerHeader(authHeader);
    const callerAddr = session?.address?.toLowerCase() ?? null;

    const allPlayers = Object.values(db.getState().players).filter(
      (p) => !p.isBanned && !p.hideFromLeaderboard,
    );
    const sorted = [...allPlayers].sort((a, b) => {
      const roundDiff = (b.profile.bestRound ?? 1) - (a.profile.bestRound ?? 1);
      if (roundDiff !== 0) return roundDiff;
      const killDiff = (b.profile.totalKills ?? 0) - (a.profile.totalKills ?? 0);
      if (killDiff !== 0) return killDiff;
      return (b.profile.totalBattles ?? 0) - (a.profile.totalBattles ?? 0);
    });

    const maskAddr = (addr: string) =>
      addr.length >= 10 ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : addr;

    const entries = sorted.slice(0, 50).map((p, idx) => ({
      rank: idx + 1,
      nickname: p.profile.nickname?.trim() || maskAddr(p.walletAddress),
      walletShort: maskAddr(p.walletAddress),
      avatarSlimeId: p.profile.avatarSlimeId,
      bestRound: p.profile.bestRound ?? 1,
      totalKills: p.profile.totalKills ?? 0,
      totalBattles: p.profile.totalBattles ?? 0,
      isSelf: callerAddr !== null && p.walletAddress.toLowerCase() === callerAddr,
    }));

    const myIndex =
      callerAddr !== null
        ? sorted.findIndex((p) => p.walletAddress.toLowerCase() === callerAddr)
        : -1;

    res.json({
      ok: true,
      locked: false,
      unlockAtMs,
      remainingMs: 0,
      totalPlayers: sorted.length,
      myRank: myIndex >= 0 ? myIndex + 1 : null,
      entries,
    });
  });

  app.get('/api/referral/status', async (req, res) => {
    const auth = await requireActivePlayer(req, res, true);
    if (!auth) return;
    const status = await db.getReferralStatus(auth.player.walletAddress);
    res.json({
      ok: true,
      ...status,
    });
  });

  app.post('/api/referral/activate', gameplayWriteLimiter, async (req, res) => {
    const auth = await requireActivePlayer(req, res, true);
    if (!auth) return;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const code = sanitizePlainText(body.code, 24);
    if (!code) {
      res.status(400).json({ error: 'Please enter a referral code.' });
      return;
    }

    const result = await db.activateReferralCode(auth.player.walletAddress, code);
    if (!result.ok) {
      res.status(result.status ?? 400).json({ error: result.error || 'Could not activate referral code.' });
      return;
    }

    const status = await db.getReferralStatus(auth.player.walletAddress);
    res.json({
      ok: true,
      profile: result.profile,
      referrerNickname: result.referrerNickname,
      referredByCode: result.referredByCode,
      referralStatus: status,
    });
  });
}
