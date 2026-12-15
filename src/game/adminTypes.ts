import type {
  AnnouncementItem,
  PlayerProfile,
  QuestItem,
  RarityTier,
  SlimeDefinition,
  WithdrawalRequest,
} from './types';

export interface PlayerRecord {
  walletAddress: string;
  profile: PlayerProfile;
  referredByWallet?: string | null;
  isBanned: boolean;
  hideFromLeaderboard?: boolean;
  banReason: string | null;
  bannedAt: string | null;
  role: string;
  adminNotes: string;
  lastSeenAt: string;
  createdAt: string;
  updatedAt: string;
}

export type WithdrawalAdminStatus =
  | 'Queued'
  | 'Processing'
  | 'Paid'
  | 'Rejected';

export interface WithdrawalRecord extends Omit<WithdrawalRequest, 'status'> {
  walletAddress: string;
  nickname?: string;
  oriAmount: number;
  status: WithdrawalAdminStatus;
  txHash: string | null;
  reviewedBy: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface BattleRunRecord {
  id: string;
  walletAddress: string;
  nickname: string;
  roundReached: number;
  kills: number;
  bossesDefeated: number;
  orichalcumEarned: number;
  bonusOrichalcum: number;
  durationSec: number;
  antiCheatScore: number;
  flagged: boolean;
  flagReason: string | null;
  createdAt: string;
}

export interface ArenaMatchRecord {
  id: string;
  walletAddress: string;
  nickname: string;
  opponentId: string;
  opponentName: string;
  won: boolean;
  playerScore: number;
  opponentScore: number;
  pointsDelta: number;
  orichalcumReward: number;
  createdAt: string;
}

export interface RouletteSpinRecord {
  id: string;
  walletAddress: string;
  sliceId: string;
  label: string;
  rewardType: 'gems' | 'orichalcum' | 'tickets';
  rewardAmount: number;
  wasFree: boolean;
  createdAt: string;
}

export interface EconomyTxRecord {
  id: string;
  walletAddress: string;
  currency: 'gems' | 'orichalcum' | 'usd' | 'tickets' | 'pass';
  delta: number;
  balanceAfter: number;
  txType: string;
  referenceId: string | null;
  note: string;
  actor: string;
  createdAt: string;
}

export interface AnnouncementRecord extends AnnouncementItem {
  pinned: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface QuestTemplateRecord extends Omit<QuestItem, 'progress' | 'claimed'> {
  isActive: boolean;
  updatedAt: string;
}

export interface RouletteSliceConfig {
  id: string;
  label: string;
  rewardType: 'orichalcum' | 'gems' | 'tickets';
  amount: number;
  color: string;
  weight: number;
}

export interface PromoCodeRecord {
  code: string;
  rewardType: 'gems' | 'orichalcum' | 'tickets';
  rewardAmount: number;
  maxUses: number;
  usesCount: number;
  expiresAt: string | null;
  isActive: boolean;
  createdBy: string;
  createdAt: string;
}

export interface PromoRedemptionRecord {
  id: string;
  code: string;
  walletAddress: string;
  redeemedAt: string;
}

export interface MailTemplateRecord {
  id: string;
  name: string;
  title: string;
  sender: string;
  body: string;
  rewardType: 'gems' | 'orichalcum' | 'tickets' | null;
  rewardAmount: number;
  createdAt: string;
}

export interface SecurityAlertRecord {
  id: string;
  walletAddress: string | null;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: string;
  message: string;
  resolved: boolean;
  resolutionNote: string | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface WalletBlacklistRecord {
  walletAddress: string;
  reason: string;
  addedBy: string;
  createdAt: string;
}

export interface AdminUserRecord {
  walletAddress: string;
  label: string;
  role: 'superadmin' | 'admin' | 'moderator' | 'analyst';
  isActive: boolean;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  featureId: number | null;
  action: string;
  actor: string;
  target: string | null;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface ClientLogRecord {
  id: string;
  level: 'info' | 'warn' | 'error';
  source: string;
  message: string;
  walletAddress: string | null;
  createdAt: string;
}

export interface SlimeAdminEntry extends SlimeDefinition {
  gemPrice: number;
  isActive: boolean;
}

export interface GameConfigState {
  economy: {
    oriPerUsd: number;
    minWithdrawUsd: number;
    withdrawFeeRate: number;
    earnerPassPriceUsd: number;
    operatorBuffCostOri: number;
    operatorTicketCostOri: number;
    rarityGemPrices: Record<RarityTier, number>;
  };
  battle: {
    baseEnemyHp: number;
    roundScaling: number;
    bossHpMultiplier: number;
    bossInterval: number;
    summonCostGold: number;
    maxUpgradeLevel: number;
    arenaDailyLimit: number;
    arenaWinLp: number;
    arenaLossLp: number;
  };
  liveops: {
    maintenanceMode: boolean;
    maintenanceMessage: string;
    lobbyBanner: string;
    goldMultiplier: number;
    orichalcumMultiplier: number;
    xpMultiplier: number;
    leaderboardUnlockAtMs?: number;
  };
  featureFlags: {
    arenaEnabled: boolean;
    rouletteEnabled: boolean;
    exchangeEnabled: boolean;
    shopEnabled: boolean;
    promoEnabled: boolean;
  };
  security: {
    nonceTtlMinutes: number;
    sessionTtlHours: number;
    maxRequestsPerMinute: number;
  };
}

export interface ActiveSessionView {
  jti: string;
  address: string;
  chainId: number;
  providerName: string;
  issuedAt: number;
  expiresAt: number;
}

export interface TableHealthInfo {
  table: string;
  localCount: number;
  supabaseCount: number | null;
}

export interface SupabaseStatusInfo {
  configured: boolean;
  connected: boolean;
  mode: 'supabase' | 'local-fallback';
  urlMasked: string | null;
  latencyMs: number | null;
  error: string | null;
  lastCheckedAt: string;
  secretFingerprint: string;
}

export interface ApiMetricsSummary {
  totalRequests: number;
  errorCount: number;
  avgLatencyMs: number;
  uptimeSec: number;
}

export interface ReferralRedemptionRecord {
  id: string;
  referrerWallet: string;
  refereeWallet: string;
  referralCode: string;
  referrerRewardGems: number;
  refereeRewardGems: number;
  createdAt: string;
}

export interface AdminBootstrapPayload {
  supabaseStatus: SupabaseStatusInfo;
  players: PlayerRecord[];
  slimes: SlimeAdminEntry[];
  withdrawals: WithdrawalRecord[];
  battleRuns: BattleRunRecord[];
  arenaMatches: ArenaMatchRecord[];
  rouletteSpins: RouletteSpinRecord[];
  rouletteSlices: RouletteSliceConfig[];
  economyTransactions: EconomyTxRecord[];
  announcements: AnnouncementRecord[];
  questTemplates: QuestTemplateRecord[];
  promoCodes: PromoCodeRecord[];
  promoRedemptions: PromoRedemptionRecord[];
  referralRedemptions: ReferralRedemptionRecord[];
  mailTemplates: MailTemplateRecord[];
  securityAlerts: SecurityAlertRecord[];
  walletBlacklist: WalletBlacklistRecord[];
  adminUsers: AdminUserRecord[];
  auditLogs: AuditLogRecord[];
  clientLogs: ClientLogRecord[];
  activeSessions: ActiveSessionView[];
  config: GameConfigState;
  tableHealth: TableHealthInfo[];
  apiMetrics: ApiMetricsSummary;
}
