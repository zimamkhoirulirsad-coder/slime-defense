import type { GachaWheelTierId, PaymentAsset } from './economy';
import type { ArenaOpponent, PlayerProfile, SlimeDefinition } from './types';

async function postAuthed<T>(
  path: string,
  token: string,
  body?: Record<string, unknown>,
): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : '{}',
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function apiStartBattle(token: string) {
  return postAuthed<{ ok: boolean; profile: PlayerProfile }>('/api/battle/start', token);
}

export function apiReportBattle(
  token: string,
  payload: {
    roundReached: number;
    kills: number;
    summonsUsed: number;
    mergesDone: number;
    orichalcumEarned: number;
    durationSec: number;
  },
) {
  return postAuthed<{
    ok: boolean;
    runId: string;
    flagged: boolean;
    profile: PlayerProfile;
  }>('/api/battle/report', token, payload);
}

export function apiSpinSlimeGacha(
  token: string,
  tierId: GachaWheelTierId,
  useFreeDaily: boolean,
) {
  return postAuthed<{
    ok: boolean;
    profile: PlayerProfile;
    wonSlime: SlimeDefinition;
    isDuplicate: boolean;
    newDuplicateCount: number;
  }>('/api/gacha/spin', token, { tierId, useFreeDaily });
}

export function apiUpgradeSlime(token: string, slimeId: string) {
  return postAuthed<{ ok: boolean; profile: PlayerProfile; newLevel: number }>(
    '/api/slime/upgrade',
    token,
    { slimeId },
  );
}

export function apiShopAction(
  token: string,
  action: 'atk_buff' | 'gold_buff' | 'ori_ticket' | 'gem_ticket_1' | 'gem_ticket_3' | 'earner_pass',
) {
  return postAuthed<{ ok: boolean; profile: PlayerProfile; message: string }>(
    '/api/shop/action',
    token,
    { action },
  );
}

export function apiWithdrawOri(token: string, oriAmount: number) {
  return postAuthed<{
    ok: boolean;
    profile: PlayerProfile;
    grossUsd: number;
    feeUsd: number;
    netUsd: number;
  }>('/api/exchange/withdraw', token, { oriAmount });
}

export function apiClaimQuest(token: string, questId: string) {
  return postAuthed<{ ok: boolean; profile: PlayerProfile }>('/api/quest/claim', token, { questId });
}

export function apiClaimMail(token: string, mailId: string) {
  return postAuthed<{ ok: boolean; profile: PlayerProfile }>('/api/mail/claim', token, { mailId });
}

export function apiClaimGuildSupply(token: string) {
  return postAuthed<{ ok: boolean; profile: PlayerProfile }>('/api/guild/claim', token);
}

export function apiArenaFight(token: string, opponent: ArenaOpponent) {
  return postAuthed<{
    ok: boolean;
    profile: PlayerProfile;
    won: boolean;
    pointsDelta: number;
    orichalcumReward: number;
  }>('/api/arena/fight', token, { opponent });
}

export function apiSubmitPayment(
  token: string,
  payload: {
    itemType: 'gems' | 'slimepass';
    asset: PaymentAsset;
    packageId?: string;
    txHash: string;
    chainId?: number;
  },
) {
  return postAuthed<{
    ok: boolean;
    profile: PlayerProfile;
    gemsAdded?: number;
    message: string;
  }>('/api/payments/submit', token, payload);
}

export function apiSetUsername(token: string, username: string) {
  return postAuthed<{ ok: boolean; profile: PlayerProfile }>('/api/profile/username', token, {
    username,
  });
}

export interface LeaderboardEntry {
  rank: number;
  nickname: string;
  walletShort: string;
  avatarSlimeId: string;
  bestRound: number;
  totalKills: number;
  totalBattles: number;
  isSelf: boolean;
}

export async function apiFetchLeaderboard(token?: string | null): Promise<{
  ok: boolean;
  locked?: boolean;
  unlockAtMs?: number;
  remainingMs?: number;
  totalPlayers: number;
  myRank: number | null;
  entries: LeaderboardEntry[];
}> {
  const res = await fetch('/api/leaderboard', {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  const data = (await res.json()) as {
    ok: boolean;
    locked?: boolean;
    unlockAtMs?: number;
    remainingMs?: number;
    totalPlayers: number;
    myRank: number | null;
    entries: LeaderboardEntry[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || `Failed to load leaderboard (${res.status})`);
  }
  return data;
}

export interface ReferralEntry {
  id: string;
  refereeNickname: string;
  refereeWallet: string;
  rewardGems: number;
  createdAt: string;
}

export interface ReferralStatusResponse {
  ok: boolean;
  referralCode: string;
  hasEarnerPass: boolean;
  referredByCode: string | null;
  referredByNickname: string | null;
  referralCount: number;
  referralGemsEarned: number;
  referrerRewardGems: number;
  refereeRewardGems: number;
  referrals: ReferralEntry[];
}

export async function apiGetReferralStatus(token: string): Promise<ReferralStatusResponse> {
  const res = await fetch('/api/referral/status', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json()) as ReferralStatusResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Failed to load referral status (${res.status})`);
  }
  return data;
}

export function apiActivateReferralCode(token: string, code: string) {
  return postAuthed<{
    ok: boolean;
    profile: PlayerProfile;
    referrerNickname?: string;
    referredByCode?: string;
    referralStatus?: ReferralStatusResponse;
  }>('/api/referral/activate', token, { code });
}
