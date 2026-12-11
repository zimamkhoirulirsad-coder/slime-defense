export type ElementType = 'Fire' | 'Ice' | 'Lightning' | 'Nature' | 'Earth' | 'Arcane';

export type RarityTier = 'Common' | 'Rare' | 'Epic' | 'Legendary';

export type SlimeEffectType =
  | 'none'
  | 'chain_lightning'
  | 'burn'
  | 'freeze'
  | 'poison'
  | 'shatter'
  | 'arcane_nova';

export type SlimeStarLevel = 1 | 2 | 3 | 4 | 5;

export interface SlimeDefinition {
  id: string;
  name: string;
  title: string;
  element: ElementType;
  rarity: RarityTier;
  baseAtk: number;
  baseSpd: number; // attacks per second
  elementBonusPct: number;
  rangeTiles: number;
  critChance: number; // % (e.g., 5, 8, 12, 18)
  critDamage: number; // % (e.g., 150, 160, 175, 200)
  projectileSpeed: number;
  primaryColor: string;
  secondaryColor: string;
  highlightColor: string;
  accessory: 'crown' | 'flame' | 'crystal' | 'leaf' | 'bolt' | 'halo' | 'helmet' | 'star';
  spriteFolder?: string;
  spriteRows?: 3 | 4;
  description: string;
  effectType: SlimeEffectType;
  effectBaseChancePct: number; // % chance at 1★ (Lv.1)
  effectChancePerLevelPct: number; // +% per star level
  effectBaseDurationSec: number; // seconds at 1★ (Lv.1)
  effectDurationPerLevelSec: number; // +seconds per star level
  effectBaseTargets: number; // chain targets at 1★ (Lv.1)
  effectTargetsPerLevel: number; // +targets per star level
}

export interface OwnedSlimeData {
  slimeId: string;
  level?: number; // Arena-only upgrade level (1..10, non-starter slimes only)
  duplicates?: number; // Duplicate shards collected from Lucky Slime Gacha
}

export type GameScreen =
  | 'lobby'
  | 'battle'
  | 'shop'
  | 'exchange'
  | 'roulette'
  | 'quests'
  | 'profile'
  | 'upgrade'
  | 'referral';

export type GameStateAttr = 'title' | 'playing' | 'paused' | 'gameover';

export type RegularEnemyVariant =
  | 'standard'
  | 'fast'
  | 'swarm'
  | 'armored'
  | 'specter'
  | 'berserker';

export type BossEnemyVariant =
  | 'boss'
  | 'boss_titan'
  | 'boss_phantom'
  | 'boss_overlord';

export type EnemyVariant = RegularEnemyVariant | BossEnemyVariant;

export interface GridSlimeInstance {
  id: string;
  slimeId: string;
  starLevel: SlimeStarLevel;
  stackCount: number; // 1..2 while building 3 matching slimes to evolve to next star
  row: number; // 0..3
  col: number; // 0..7
  cooldown: number;
  kills: number;
  attackAnimTimer: number;
  spawnPopTimer: number;
}

export interface DarkSlimeEnemy {
  id: string;
  variant: EnemyVariant;
  element: ElementType;
  pathDist: number; // distance along the outer perimeter loop around the stone pen
  x: number; // logical grid-space X (-0.62 .. 8.62)
  y: number; // logical grid-space Y (-0.62 .. 5.62)
  yOffset: number; // subtle visual jitter
  hp: number;
  maxHp: number;
  speed: number; // tiles per second along perimeter
  armor: number; // flat damage reduction ratio (0..0.45)
  goldReward: number;
  orichalcumDrop: number;
  hitFlashTimer: number;
  slowTimer: number;
  freezeTimer: number;
  shockTimer: number;
  burnTimer: number;
  burnDps: number;
}

export interface Projectile {
  id: string;
  slimeId: string;
  sourceStarLevel: SlimeStarLevel;
  element: ElementType;
  x: number; // grid x (0..8)
  y: number; // grid y (0..4)
  targetEnemyId: string;
  damage: number;
  critChance: number;
  critDamage: number;
  speed: number;
  color: string;
  sourceSlimeInstanceId: string;
}

export interface LightningArc {
  id: string;
  points: Array<{ x: number; y: number }>;
  ttl: number;
  maxTtl: number;
}

export interface FloatingBubble {
  id: string;
  x: number; // normalized or pixel-relative
  y: number;
  text: string;
  color: string;
  ttl: number;
  maxTtl: number;
}

export interface MineSlot {
  slotIndex: number; // 0..4
  unlocked: boolean;
  unlockCost: number;
  assignedSlimeId: string | null; // slimeId from catalog
  assignedStarLevel: SlimeStarLevel;
  progress: number; // 0..1 toward next gold payout
  cycleSeconds: number;
  payoutAmount: number;
}

export interface BattleUpgrades {
  atkLevel: number;
  spdLevel: number;
  goldLevel: number;
}

export interface BattleState {
  round: number;
  roundTimer: number;
  roundDuration: number;
  hearts: number;
  maxHearts: number;
  gold: number;
  orichalcumEarned: number;
  bonusOrichalcumEarned: number;
  goldSpent: number;
  kills: number;
  summonedCount: number;
  combinedCount: number;
  bossesDefeated: number;
  maxSlimes: number;
  speedMultiplier: 1 | 2;
  paused: boolean;
  isGameOver: boolean;
  gridSlimes: GridSlimeInstance[];
  enemies: DarkSlimeEnemy[];
  projectiles: Projectile[];
  lightningArcs: LightningArc[];
  floatingBubbles: FloatingBubble[];
  upgrades: BattleUpgrades;
  operatorAtkBonusPct: number;
  operatorGoldBonusPct: number;
  mineSlots: MineSlot[];
  selectedSlimeId: string | null;
  spawnTimer: number;
  enemiesRemainingInWave: number;
  bossSpawnedThisRound: boolean;
  elapsedSeconds: number;
  nextEntitySeq: number;
}

export interface QuestItem {
  id: string;
  title: string;
  description: string;
  type: 'kills' | 'summons' | 'merges' | 'rounds' | 'arena';
  target: number;
  progress: number;
  rewardType: 'gems' | 'orichalcum' | 'tickets';
  rewardAmount: number;
  claimed: boolean;
}

export interface MailItem {
  id: string;
  title: string;
  sender: string;
  body: string;
  date: string;
  rewardType?: 'gems' | 'orichalcum' | 'tickets';
  rewardAmount?: number;
  claimed: boolean;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  tag: string;
  date: string;
  body: string;
}

export interface ArenaOpponent {
  id: string;
  name: string;
  rankTitle: string;
  leaguePoints: number;
  powerScore: number;
  slimeIds: string[];
  avatarSlimeId: string;
}

export type LeagueTierName = 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond' | 'Master';

export interface WithdrawalRequest {
  id: string;
  createdAtDate: string;
  grossUsd: number;
  feeUsd: number;
  netUsd: number;
  status: 'Queued' | 'Processing' | 'Paid' | 'Rejected';
}

export interface GameSettings {
  sfxEnabled: boolean;
  sfxVolume: number; // 0..100
  bgmEnabled?: boolean;
  bgmVolume?: number; // 0..100
  showDamageNumbers: boolean;
  showRangeRing: boolean;
  defaultBattleSpeed: 1 | 2; // x2 requires SlimePass
  lowFxMode: boolean;
}

export interface WalletSession {
  address: string;
  chainId: number;
  providerName: string;
  mode: 'injected' | 'walletconnect' | 'farcaster';
  issuedAt: number;
  expiresAt: number;
}

export interface PlayerProfile {
  walletAddress?: string;
  nickname: string;
  avatarSlimeId: string;
  accountCreatedAtMs: number;
  tickets: number;
  maxTickets: number;
  lastTicketUpdateMs: number;
  orichalcum: number; // synced to Ready Orichalcum balance
  orichalcumReady: number;
  hasEarnerPass: boolean;
  usdBalance: number;
  withdrawalRequests: WithdrawalRequest[];
  operatorAtkLevel: number; // 0..5 (+5% ATK per purchase)
  operatorGoldLevel: number; // 0..5 (+5% Gold gain per purchase)
  arenaBattlesToday: number; // 0..10 daily limit
  gems: number;
  bestRound: number;
  totalKills: number;
  totalBattles: number;
  totalMerges: number;
  leaguePoints: number;
  ownedSlimes: Record<string, OwnedSlimeData>;
  equippedDeckIds: string[]; // up to 3 active slimes shown in Arena & Profile
  lastDailyResetDate: string; // YYYY-MM-DD
  freeRouletteAvailable: boolean;
  guildId?: 'ember' | 'glacial' | 'astral';
  lastGuildClaimDate?: string;
  quests: QuestItem[];
  mail: MailItem[];
  settings: GameSettings;
  referralCode?: string;
  referredByCode?: string;
  referredByNickname?: string;
  referralCount?: number;
  referralGemsEarned?: number;
}
