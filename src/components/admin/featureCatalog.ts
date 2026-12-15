export type AdminTabId =
  | 'overview'
  | 'players'
  | 'referrals'
  | 'slimes'
  | 'economy'
  | 'battle'
  | 'quests'
  | 'liveops'
  | 'security'
  | 'database'
  | 'audit';

export interface AdminFeatureDef {
  id: number;
  tab: AdminTabId;
  title: string;
  description: string;
}

export const ADMIN_TABS: Array<{ id: AdminTabId; label: string; range: string }> = [
  { id: 'overview', label: 'Overview', range: '#001–#010' },
  { id: 'players', label: 'Players & Activity', range: '#011–#020' },
  { id: 'referrals', label: 'Referrals', range: 'Network' },
  { id: 'economy', label: 'Withdrawals & Economy', range: '#031–#040' },
  { id: 'battle', label: 'Battles & Anti-Cheat', range: '#041–#050' },
  { id: 'slimes', label: 'Slimes & Balance', range: '#021–#030' },
  { id: 'quests', label: 'Quests, Gacha & Promo', range: '#051–#060' },
  { id: 'liveops', label: 'Mail & Announcements', range: '#061–#070' },
  { id: 'security', label: 'Security & Bans', range: '#071–#080' },
  { id: 'database', label: 'Database', range: '#081–#090' },
  { id: 'audit', label: 'Audit & Dev Tools', range: '#091–#100' },
];

export const ADMIN_FEATURES: AdminFeatureDef[] = [
  // 1. Overview & Live Telemetry (#001 - #010)
  { id: 1, tab: 'overview', title: 'Total Players & Registrations KPI', description: 'Track total registered player accounts and new sign-ups.' },
  { id: 2, tab: 'overview', title: 'Active Wallet Sessions Counter', description: 'Monitor active wallet sessions in real time.' },
  { id: 3, tab: 'overview', title: 'Orichalcum Ready Supply Tracker', description: 'Total Ready Orichalcum circulating across all player accounts.' },
  { id: 4, tab: 'overview', title: 'Gems & USD Balance Circulation', description: 'Total Gems supply and USD balances across the game economy.' },
  { id: 5, tab: 'overview', title: 'Pending Withdrawal Liability', description: 'Total queued USD payouts awaiting the Friday payout batch.' },
  { id: 6, tab: 'overview', title: 'Battle Runs, Best Round & Kills', description: 'Aggregate battle runs, all-time highest round, and total kills.' },
  { id: 7, tab: 'overview', title: 'SlimePass Adoption Rate (%)', description: 'Percentage of players with an active SlimePass.' },
  { id: 8, tab: 'overview', title: '7-Day Activity & Economy Chart', description: 'Interactive SVG chart of 7-day battles, transactions, and withdrawals.' },
  { id: 9, tab: 'overview', title: 'Supabase & DB Health Summary', description: 'Supabase connection status, storage mode, and API latency.' },
  { id: 10, tab: 'overview', title: 'One-Click System Telemetry Export', description: 'Export a complete system telemetry snapshot to a JSON file.' },

  // 2. Player Management & CRM (#011 - #020)
  { id: 11, tab: 'players', title: 'Search & Filter Player Directory', description: 'Search players by wallet or nickname and filter by Pass or Ban status.' },
  { id: 12, tab: 'players', title: 'Full Player Dossier Inspector', description: 'Inspect full player profile, deck, quests, mail, and settings.' },
  { id: 13, tab: 'players', title: 'Edit Nickname, Avatar & Notes', description: 'Update player nickname, avatar slime, and internal CRM notes.' },
  { id: 14, tab: 'players', title: 'Grant / Deduct Player Gems', description: 'Add or deduct Gems with automatic audit ledger logging.' },
  { id: 15, tab: 'players', title: 'Grant / Deduct Ready Orichalcum', description: 'Adjust Ready Orichalcum balance directly on a player account.' },
  { id: 16, tab: 'players', title: 'Adjust USD Balance & League Points', description: 'Modify player USD payout balance and PvP Arena League Points.' },
  { id: 17, tab: 'players', title: 'Refill Tickets & Reset Daily Limits', description: 'Refill Infinity Tickets and reset daily Arena and Roulette limits.' },
  { id: 18, tab: 'players', title: 'Toggle SlimePass & Operator Buffs', description: 'Enable or disable SlimePass and set ATK/Gold Buff levels (0–5).' },
  { id: 19, tab: 'players', title: 'Ban / Unban Player Account', description: 'Suspend or reinstate accounts with an official moderation reason.' },
  { id: 20, tab: 'players', title: 'Export Single Player JSON Dossier', description: 'Download all account data for the selected player as JSON.' },

  // 3. Slime Catalog & Balance Tuning (#021 - #030)
  { id: 21, tab: 'slimes', title: 'Browse & Filter Slime Catalog', description: 'Search slimes by name, element, or rarity tier.' },
  { id: 22, tab: 'slimes', title: 'Tune Base ATK & Attack Speed', description: 'Edit base attack damage and firing speed stats for any slime.' },
  { id: 23, tab: 'slimes', title: 'Tune Crit Chance, Crit DMG & Range', description: 'Configure critical hit chance, crit multiplier, and tile range.' },
  { id: 24, tab: 'slimes', title: 'Tune Element Bonus & Projectile Speed', description: 'Adjust elemental damage bonus (%) and projectile travel speed.' },
  { id: 25, tab: 'slimes', title: 'Tune Status Effect Parameters', description: 'Edit proc chance %, duration, and target chain count for status effects.' },
  { id: 26, tab: 'slimes', title: 'Grant Slime to Player Account', description: 'Unlock a specific guardian slime directly in a player collection.' },
  { id: 27, tab: 'slimes', title: 'Revoke Slime from Player Account', description: 'Remove ownership of a specific slime from a player account.' },
  { id: 28, tab: 'slimes', title: 'Bulk Element Stat Multiplier', description: 'Scale ATK or SPD in bulk (%) per element or across all slimes.' },
  { id: 29, tab: 'slimes', title: 'Edit Shop Gem Prices by Rarity', description: 'Update shop Gem prices for Common, Rare, Epic, and Legendary slimes.' },
  { id: 30, tab: 'slimes', title: 'Reset Slime Catalog to Defaults', description: 'Restore all slime catalog stats back to factory defaults.' },

  // 4. Economy, Treasury & Withdrawals (#031 - #040)
  { id: 31, tab: 'economy', title: 'Withdrawal Queue Filterable Table', description: 'Filter payout requests by status (Queued, Processing, Paid, Rejected).' },
  { id: 32, tab: 'economy', title: 'Approve Withdrawal & Record TX Hash', description: 'Approve a payout request and record its on-chain transaction hash.' },
  { id: 33, tab: 'economy', title: 'Mark Withdrawal as Processing', description: 'Mark a withdrawal request as processing for the Friday payout batch.' },
  { id: 34, tab: 'economy', title: 'Reject Withdrawal & Auto-Refund', description: 'Reject a payout request and automatically refund Orichalcum.' },
  { id: 35, tab: 'economy', title: 'Batch Approve Eligible Withdrawals', description: 'Bulk-approve all eligible queued withdrawal requests.' },
  { id: 36, tab: 'economy', title: 'Tune ORI/USD Rate & Min Withdraw', description: 'Configure ORI_PER_USD conversion rate and minimum USD withdrawal.' },
  { id: 37, tab: 'economy', title: 'Tune Withdrawal Fee & SlimePass Price', description: 'Update withdrawal fee percentage and SlimePass price ($).' },
  { id: 38, tab: 'economy', title: 'Tune Operator Shop Ori Costs', description: 'Configure Orichalcum costs for permanent ATK/Gold Buffs and Tickets.' },
  { id: 39, tab: 'economy', title: 'Global Economy Ledger Viewer', description: 'Audit transaction history across Gems, Orichalcum, USD, and Tickets.' },
  { id: 40, tab: 'economy', title: 'Export Friday Payout Batch CSV', description: 'Export payout batch records to CSV for treasury transfer execution.' },

  // 5. Battle, Waves & Arena Control (#041 - #050)
  { id: 41, tab: 'battle', title: 'Battle Runs Telemetry Log', description: 'Monitor battle run history, rounds reached, kills, and bosses cleared.' },
  { id: 42, tab: 'battle', title: 'Anti-Cheat Speed & Score Inspector', description: 'Inspect round duration validation scores against battle results.' },
  { id: 43, tab: 'battle', title: 'Flag Run & Clawback Suspicious Ori', description: 'Flag suspicious runs and claw back illegitimate Orichalcum rewards.' },
  { id: 44, tab: 'battle', title: 'Tune Monster Base HP & Scaling', description: 'Edit base monster HP and per-round HP scaling multiplier.' },
  { id: 45, tab: 'battle', title: 'Tune Boss Multiplier & Interval', description: 'Configure Boss HP multiplier and boss wave round interval.' },
  { id: 46, tab: 'battle', title: 'Tune Summon Cost & Max Upgrade Lv', description: 'Update battle Gold summon cost and maximum Citadel Forge level.' },
  { id: 47, tab: 'battle', title: 'PvP Arena Matches Analytics', description: 'View PvP Arena match logs along with win/loss analytics.' },
  { id: 48, tab: 'battle', title: 'Tune Arena Daily Limit & LP Delta', description: 'Configure daily Arena entry limit and win/loss League Points.' },
  { id: 49, tab: 'battle', title: 'Quick Adjust Player LP & Arena Count', description: 'Quickly modify a player’s League Points and daily Arena attempts.' },
  { id: 50, tab: 'battle', title: 'Top 20 Live Leaderboard', description: 'Live player rankings by Best Round, Total Kills, and League Points.' },

  // 6. Quests, Roulette & Promo Codes (#051 - #060)
  { id: 51, tab: 'quests', title: 'Create Daily Quest Template', description: 'Create new daily quest templates for all players.' },
  { id: 52, tab: 'quests', title: 'Edit Quest Targets & Rewards', description: 'Update quest progress targets, reward currency type, and payout amount.' },
  { id: 53, tab: 'quests', title: 'Toggle Quest & Push to All Players', description: 'Enable or disable quest templates and sync to all player accounts.' },
  { id: 54, tab: 'quests', title: 'Tune Roulette Weights & Rewards', description: 'Adjust probability weights and rewards for each roulette wheel slice.' },
  { id: 55, tab: 'quests', title: 'Roulette Spin & Payout Audit Log', description: 'Monitor all roulette spin history and awarded prizes.' },
  { id: 56, tab: 'quests', title: 'Create Promo / Redeem Code', description: 'Create new promo codes with claim caps and expiration dates.' },
  { id: 57, tab: 'quests', title: 'Toggle & Delete Promo Codes', description: 'Deactivate or delete expired promotional codes.' },
  { id: 58, tab: 'quests', title: 'Promo Code Redemption History', description: 'View all wallet addresses that have redeemed promo codes.' },
  { id: 59, tab: 'quests', title: 'Trigger Global Daily Reset', description: 'Force a global daily reset of Arena, Roulette, and Quests for all players.' },
  { id: 60, tab: 'quests', title: 'Grant Free Roulette Spin', description: 'Grant a free roulette spin to a specific player or all accounts.' },

  // 7. Mail, Announcements & LiveOps (#061 - #070)
  { id: 61, tab: 'liveops', title: 'Publish Lobby Announcement', description: 'Draft and publish new announcements to the game Lobby.' },
  { id: 62, tab: 'liveops', title: 'Edit, Pin & Delete Announcements', description: 'Manage active announcements, pin priority news, or delete posts.' },
  { id: 63, tab: 'liveops', title: 'Send Targeted Mail with Rewards', description: 'Send direct in-game mail with reward attachments to a specific wallet.' },
  { id: 64, tab: 'liveops', title: 'Broadcast Global Compensation Mail', description: 'Broadcast messages and compensation rewards to all players.' },
  { id: 65, tab: 'liveops', title: 'Mail Delivery & Claim Tracker', description: 'Track reward mail delivery and claim status across accounts.' },
  { id: 66, tab: 'liveops', title: 'Toggle Global Maintenance Mode', description: 'Activate the server maintenance screen with a custom status message.' },
  { id: 67, tab: 'liveops', title: 'Live Event Multipliers (Gold/Ori/XP)', description: 'Configure 2x/3x live event multipliers for Gold, Orichalcum, and XP.' },
  { id: 68, tab: 'liveops', title: 'Lobby Global Ticker Banner', description: 'Display a global live announcement banner in the player Lobby.' },
  { id: 69, tab: 'liveops', title: 'Reusable Mail Template Library', description: 'Save and reuse compensation and event mail templates.' },
  { id: 70, tab: 'liveops', title: 'Bulk Purge Claimed Player Mail', description: 'Clean up already-claimed mail items across all player inboxes.' },

  // 8. Security, Anti-Cheat & Wallet Auth (#071 - #080)
  { id: 71, tab: 'security', title: 'Active Wallet Sessions Monitor', description: 'Inspect all active wallet session tokens and expiration timestamps.' },
  { id: 72, tab: 'security', title: 'Force Revoke Individual Session', description: 'Remotely terminate a specific wallet login session.' },
  { id: 73, tab: 'security', title: 'Emergency Revoke All Sessions', description: 'Revoke all active player sessions at once during security incidents.' },
  { id: 74, tab: 'security', title: 'Security Alerts Feed', description: 'Monitor anti-cheat warnings and security anomaly alerts.' },
  { id: 75, tab: 'security', title: 'Resolve Security Alert with Notes', description: 'Mark security alerts resolved with admin investigation notes.' },
  { id: 76, tab: 'security', title: 'Wallet Blacklist Manager', description: 'Block EVM wallet addresses from authenticating into the game.' },
  { id: 77, tab: 'security', title: 'Admin Wallet Whitelist & Roles', description: 'Manage authorized admin wallets and roles (Superadmin / Moderator).' },
  { id: 78, tab: 'security', title: 'Rotate Server Signing Secret', description: 'Rotate the runtime HMAC signing key to invalidate old tokens.' },
  { id: 79, tab: 'security', title: 'Nonce TTL & Session TTL Config', description: 'Configure challenge nonce lifetime (minutes) and session TTL (hours).' },
  { id: 80, tab: 'security', title: 'Auth & Signing Key Diagnostics', description: 'View active signing secret fingerprint and auth security diagnostics.' },

  // 9. Supabase Database & Schema Manager (#081 - #090)
  { id: 81, tab: 'database', title: 'Live Supabase Connection Tester', description: 'Test connection to your Supabase project using URL and Service Role Key.' },
  { id: 82, tab: 'database', title: 'SQL Migration Schema Viewer', description: 'View and copy the complete 001_initial_schema.sql migration script.' },
  { id: 83, tab: 'database', title: 'Download .SQL Migration File', description: 'Download the ready-to-run PostgreSQL migration file locally.' },
  { id: 84, tab: 'database', title: '21-Table Row Count Inspector', description: 'Compare row counts between local fallback storage and Supabase Postgres.' },
  { id: 85, tab: 'database', title: 'Seed Demo & Sample Data', description: 'Populate sample players, battle runs, withdrawals, and alerts for testing.' },
  { id: 86, tab: 'database', title: 'Sync Local Data → Supabase Cloud', description: 'Automatically push and upsert all local data into Supabase tables.' },
  { id: 87, tab: 'database', title: 'Full JSON Database Backup Export', description: 'Export the entire local database state to a JSON backup file.' },
  { id: 88, tab: 'database', title: 'Restore Database from JSON Backup', description: 'Restore full database state from a JSON backup file.' },
  { id: 89, tab: 'database', title: 'Data Integrity & Orphan Check', description: 'Validate negative balances and detect missing slime references.' },
  { id: 90, tab: 'database', title: 'Safe Table Row Previewer', description: 'Read-only live row inspector for every database table.' },

  // 10. Audit Logs, Settings & Developer Tools (#091 - #100)
  { id: 91, tab: 'audit', title: 'Admin Audit Log Viewer', description: 'Search every admin action by feature ID, actor, and target.' },
  { id: 92, tab: 'audit', title: 'Export Audit Logs to CSV / JSON', description: 'Download admin audit trails in CSV or JSON format for compliance.' },
  { id: 93, tab: 'audit', title: 'Prune Old Audit Logs (>30 Days)', description: 'Purge audit log entries older than 30 days to keep storage lean.' },
  { id: 94, tab: 'audit', title: 'Change Admin Console Password', description: 'Update the Admin Console login password at runtime.' },
  { id: 95, tab: 'audit', title: 'Global Feature Flags Toggles', description: 'Enable or disable Arena, Roulette, Exchange, Shop, and Promo modules.' },
  { id: 96, tab: 'audit', title: 'API Latency, Uptime & Error Monitor', description: 'Monitor total API requests, error rate, uptime, and average latency.' },
  { id: 97, tab: 'audit', title: 'Client Error & Diagnostic Logs', description: 'Inspect client-side error and diagnostic logs reported by players.' },
  { id: 98, tab: 'audit', title: 'Reset All Configs to Factory Defaults', description: 'Restore all economy and gameplay configurations to factory defaults.' },
  { id: 99, tab: 'audit', title: 'Interactive 100-Feature Directory', description: 'Searchable directory of all 100 admin features with quick navigation.' },
  { id: 100, tab: 'audit', title: 'Compact Density & Ctrl+K Command Bar', description: 'Toggle compact/comfortable UI density and instant Ctrl+K command search.' },
];
