-- ============================================================================
-- Slime Defense - Complete Supabase PostgreSQL Schema & Seed Data
-- Run this migration in Supabase SQL Editor or via Supabase CLI / MCP
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper trigger for automatic updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. Players
CREATE TABLE IF NOT EXISTS public.players (
  wallet_address TEXT PRIMARY KEY,
  nickname TEXT NOT NULL DEFAULT 'SlimeTamer',
  avatar_slime_id TEXT NOT NULL DEFAULT 'ember_pup',
  account_created_at_ms BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT,
  tickets INTEGER NOT NULL DEFAULT 3,
  max_tickets INTEGER NOT NULL DEFAULT 5,
  last_ticket_update_ms BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT,
  orichalcum_ready INTEGER NOT NULL DEFAULT 120 CHECK (orichalcum_ready >= 0),
  has_earner_pass BOOLEAN NOT NULL DEFAULT FALSE,
  usd_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (usd_balance >= 0),
  operator_atk_level INTEGER NOT NULL DEFAULT 0 CHECK (operator_atk_level BETWEEN 0 AND 5),
  operator_gold_level INTEGER NOT NULL DEFAULT 0 CHECK (operator_gold_level BETWEEN 0 AND 5),
  arena_battles_today INTEGER NOT NULL DEFAULT 0 CHECK (arena_battles_today >= 0),
  gems INTEGER NOT NULL DEFAULT 450 CHECK (gems >= 0),
  best_round INTEGER NOT NULL DEFAULT 1 CHECK (best_round >= 1),
  total_kills INTEGER NOT NULL DEFAULT 0 CHECK (total_kills >= 0),
  total_battles INTEGER NOT NULL DEFAULT 0 CHECK (total_battles >= 0),
  total_merges INTEGER NOT NULL DEFAULT 0 CHECK (total_merges >= 0),
  league_points INTEGER NOT NULL DEFAULT 1050 CHECK (league_points >= 0),
  equipped_deck_ids JSONB NOT NULL DEFAULT '["ember_pup","frost_blossom","sunny_hero"]'::JSONB,
  last_daily_reset_date TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD'),
  free_roulette_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_banned BOOLEAN NOT NULL DEFAULT FALSE,
  ban_reason TEXT,
  banned_at TIMESTAMPTZ,
  role TEXT NOT NULL DEFAULT 'player',
  admin_notes TEXT DEFAULT '',
  last_seen_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_players_best_round ON public.players (best_round DESC);
CREATE INDEX IF NOT EXISTS idx_players_league_points ON public.players (league_points DESC);
CREATE INDEX IF NOT EXISTS idx_players_banned ON public.players (is_banned);

DROP TRIGGER IF EXISTS trg_players_updated_at ON public.players;
CREATE TRIGGER trg_players_updated_at
  BEFORE UPDATE ON public.players
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Player Owned Slimes
CREATE TABLE IF NOT EXISTS public.player_owned_slimes (
  wallet_address TEXT NOT NULL REFERENCES public.players(wallet_address) ON DELETE CASCADE,
  slime_id TEXT NOT NULL,
  acquired_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (wallet_address, slime_id)
);

-- 3. Player Settings
CREATE TABLE IF NOT EXISTS public.player_settings (
  wallet_address TEXT PRIMARY KEY REFERENCES public.players(wallet_address) ON DELETE CASCADE,
  sfx_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sfx_volume INTEGER NOT NULL DEFAULT 85 CHECK (sfx_volume BETWEEN 0 AND 100),
  show_damage_numbers BOOLEAN NOT NULL DEFAULT TRUE,
  show_range_ring BOOLEAN NOT NULL DEFAULT TRUE,
  default_battle_speed INTEGER NOT NULL DEFAULT 1 CHECK (default_battle_speed IN (1, 2)),
  low_fx_mode BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Player Quests
CREATE TABLE IF NOT EXISTS public.player_quests (
  id TEXT NOT NULL,
  wallet_address TEXT NOT NULL REFERENCES public.players(wallet_address) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('kills', 'summons', 'merges', 'rounds', 'arena')),
  target INTEGER NOT NULL CHECK (target > 0),
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0),
  reward_type TEXT NOT NULL CHECK (reward_type IN ('gems', 'orichalcum', 'tickets')),
  reward_amount INTEGER NOT NULL CHECK (reward_amount > 0),
  claimed BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (wallet_address, id)
);

-- 5. Player Mail
CREATE TABLE IF NOT EXISTS public.player_mail (
  id TEXT NOT NULL,
  wallet_address TEXT NOT NULL REFERENCES public.players(wallet_address) ON DELETE CASCADE,
  title TEXT NOT NULL,
  sender TEXT NOT NULL DEFAULT 'Castle Council',
  body TEXT NOT NULL,
  date_label TEXT NOT NULL DEFAULT 'Today',
  reward_type TEXT CHECK (reward_type IN ('gems', 'orichalcum', 'tickets')),
  reward_amount INTEGER CHECK (reward_amount IS NULL OR reward_amount >= 0),
  claimed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (wallet_address, id)
);

-- 6. Slime Catalog (Live Balance Tuning)
CREATE TABLE IF NOT EXISTS public.slime_catalog (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  title TEXT NOT NULL,
  element TEXT NOT NULL CHECK (element IN ('Fire', 'Ice', 'Lightning', 'Nature')),
  rarity TEXT NOT NULL CHECK (rarity IN ('Common', 'Rare', 'Epic', 'Legendary')),
  base_atk NUMERIC(10, 2) NOT NULL,
  base_spd NUMERIC(10, 2) NOT NULL,
  element_bonus_pct NUMERIC(10, 2) NOT NULL DEFAULT 0,
  range_tiles NUMERIC(10, 2) NOT NULL,
  crit_chance NUMERIC(10, 2) NOT NULL,
  crit_damage NUMERIC(10, 2) NOT NULL,
  projectile_speed NUMERIC(10, 2) NOT NULL,
  effect_type TEXT NOT NULL,
  effect_base_chance_pct NUMERIC(10, 2) NOT NULL DEFAULT 0,
  effect_chance_per_level_pct NUMERIC(10, 2) NOT NULL DEFAULT 0,
  effect_base_duration_sec NUMERIC(10, 2) NOT NULL DEFAULT 0,
  effect_duration_per_level_sec NUMERIC(10, 2) NOT NULL DEFAULT 0,
  effect_base_targets INTEGER NOT NULL DEFAULT 1,
  effect_targets_per_level INTEGER NOT NULL DEFAULT 0,
  gem_price INTEGER NOT NULL DEFAULT 120,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Withdrawal Requests
CREATE TABLE IF NOT EXISTS public.withdrawal_requests (
  id TEXT PRIMARY KEY,
  wallet_address TEXT NOT NULL REFERENCES public.players(wallet_address) ON DELETE CASCADE,
  created_at_date TEXT NOT NULL,
  ori_amount INTEGER NOT NULL DEFAULT 0,
  gross_usd NUMERIC(12, 2) NOT NULL,
  fee_usd NUMERIC(12, 2) NOT NULL,
  net_usd NUMERIC(12, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'Queued — Friday batch',
  tx_hash TEXT,
  reviewed_by TEXT,
  review_note TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_withdrawals_status ON public.withdrawal_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_withdrawals_wallet ON public.withdrawal_requests (wallet_address, created_at DESC);

-- 8. Battle Runs
CREATE TABLE IF NOT EXISTS public.battle_runs (
  id TEXT PRIMARY KEY,
  wallet_address TEXT NOT NULL REFERENCES public.players(wallet_address) ON DELETE CASCADE,
  round_reached INTEGER NOT NULL DEFAULT 1,
  kills INTEGER NOT NULL DEFAULT 0,
  bosses_defeated INTEGER NOT NULL DEFAULT 0,
  orichalcum_earned INTEGER NOT NULL DEFAULT 0,
  bonus_orichalcum INTEGER NOT NULL DEFAULT 0,
  duration_sec INTEGER NOT NULL DEFAULT 0,
  anti_cheat_score INTEGER NOT NULL DEFAULT 100,
  flagged BOOLEAN NOT NULL DEFAULT FALSE,
  flag_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_battle_runs_wallet ON public.battle_runs (wallet_address, created_at DESC);

-- 9. Arena Matches
CREATE TABLE IF NOT EXISTS public.arena_matches (
  id TEXT PRIMARY KEY,
  wallet_address TEXT NOT NULL REFERENCES public.players(wallet_address) ON DELETE CASCADE,
  opponent_id TEXT NOT NULL,
  opponent_name TEXT NOT NULL,
  won BOOLEAN NOT NULL,
  player_score INTEGER NOT NULL,
  opponent_score INTEGER NOT NULL,
  points_delta INTEGER NOT NULL,
  orichalcum_reward INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Roulette Spins
CREATE TABLE IF NOT EXISTS public.roulette_spins (
  id TEXT PRIMARY KEY,
  wallet_address TEXT NOT NULL REFERENCES public.players(wallet_address) ON DELETE CASCADE,
  slice_id TEXT NOT NULL,
  label TEXT NOT NULL,
  reward_type TEXT NOT NULL CHECK (reward_type IN ('gems', 'orichalcum', 'tickets')),
  reward_amount INTEGER NOT NULL,
  was_free BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Economy Transactions Ledger
CREATE TABLE IF NOT EXISTS public.economy_transactions (
  id TEXT PRIMARY KEY,
  wallet_address TEXT NOT NULL,
  currency TEXT NOT NULL CHECK (currency IN ('gems', 'orichalcum', 'usd', 'tickets', 'pass')),
  delta NUMERIC(14, 2) NOT NULL,
  balance_after NUMERIC(14, 2) NOT NULL DEFAULT 0,
  tx_type TEXT NOT NULL,
  reference_id TEXT,
  note TEXT,
  actor TEXT NOT NULL DEFAULT 'system',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_economy_tx_wallet ON public.economy_transactions (wallet_address, created_at DESC);

-- 12. Announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  tag TEXT NOT NULL DEFAULT 'Event',
  date_label TEXT NOT NULL,
  body TEXT NOT NULL,
  pinned BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Quest Templates
CREATE TABLE IF NOT EXISTS public.quest_templates (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('kills', 'summons', 'merges', 'rounds', 'arena')),
  target INTEGER NOT NULL CHECK (target > 0),
  reward_type TEXT NOT NULL CHECK (reward_type IN ('gems', 'orichalcum', 'tickets')),
  reward_amount INTEGER NOT NULL CHECK (reward_amount > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Promo Codes & Redemptions
CREATE TABLE IF NOT EXISTS public.promo_codes (
  code TEXT PRIMARY KEY,
  reward_type TEXT NOT NULL CHECK (reward_type IN ('gems', 'orichalcum', 'tickets')),
  reward_amount INTEGER NOT NULL CHECK (reward_amount > 0),
  max_uses INTEGER NOT NULL DEFAULT 100 CHECK (max_uses > 0),
  uses_count INTEGER NOT NULL DEFAULT 0 CHECK (uses_count >= 0),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.promo_redemptions (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL REFERENCES public.promo_codes(code) ON DELETE CASCADE,
  wallet_address TEXT NOT NULL,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (code, wallet_address)
);

-- 15. Mail Templates & Global Game Config
CREATE TABLE IF NOT EXISTS public.mail_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  title TEXT NOT NULL,
  sender TEXT NOT NULL DEFAULT 'Castle Council',
  body TEXT NOT NULL,
  reward_type TEXT CHECK (reward_type IN ('gems', 'orichalcum', 'tickets')),
  reward_amount INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.game_config (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_by TEXT NOT NULL DEFAULT 'system',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Security Alerts, Wallet Blacklist, Admin Users & Audit Logs
CREATE TABLE IF NOT EXISTS public.security_alerts (
  id TEXT PRIMARY KEY,
  wallet_address TEXT,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  resolution_note TEXT,
  resolved_by TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.wallet_blacklist (
  wallet_address TEXT PRIMARY KEY,
  reason TEXT NOT NULL,
  added_by TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.admin_users (
  wallet_address TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('superadmin', 'admin', 'moderator', 'analyst')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id TEXT PRIMARY KEY,
  feature_id INTEGER,
  action TEXT NOT NULL,
  actor TEXT NOT NULL,
  target TEXT,
  details JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.admin_audit_logs (created_at DESC);

-- ============================================================================
-- Row Level Security (RLS)
-- Server uses SUPABASE_SERVICE_ROLE_KEY (bypasses RLS safely).
-- Public/Anon access is strictly read-only for public catalog & announcements.
-- ============================================================================
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_owned_slimes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_mail ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.slime_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawal_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.battle_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.arena_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roulette_spins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.economy_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quest_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mail_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_blacklist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active slimes" ON public.slime_catalog;
CREATE POLICY "Public read active slimes" ON public.slime_catalog
  FOR SELECT TO anon, authenticated USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read active announcements" ON public.announcements;
CREATE POLICY "Public read active announcements" ON public.announcements
  FOR SELECT TO anon, authenticated USING (is_active = TRUE);

-- ============================================================================
-- Initial Seed Data
-- ============================================================================
INSERT INTO public.slime_catalog (
  id, name, title, element, rarity, base_atk, base_spd, element_bonus_pct,
  range_tiles, crit_chance, crit_damage, projectile_speed, effect_type,
  effect_base_chance_pct, effect_chance_per_level_pct,
  effect_base_duration_sec, effect_duration_per_level_sec,
  effect_base_targets, effect_targets_per_level, gem_price
) VALUES
  ('ember_pup', 'Fire Slime', 'Inferno Burn', 'Fire', 'Rare', 14, 1.05, 0, 2.3, 8, 160, 8.5, 'burn', 24, 14, 2.4, 1.2, 1, 0, 120),
  ('frost_blossom', 'Ice Slime', 'Glacier Freeze', 'Ice', 'Rare', 14, 1.05, 0, 2.3, 8, 160, 8.6, 'freeze', 20, 13, 1.3, 0.75, 1, 0, 120),
  ('sunny_hero', 'Lightning Slime', 'Chain Volt', 'Lightning', 'Epic', 20, 1.10, 0, 2.5, 12, 175, 9.8, 'chain_lightning', 22, 14, 0.8, 0.25, 2, 1, 300)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.announcements (id, title, tag, date_label, body, pinned, is_active) VALUES
  ('ann_1', 'Welcome to Slime Defense Season 1!', 'Event', 'Nov 2026', 'Enter Infinity Mode to defend the Bastion, merge matching slimes up to 5★, and earn Ready Orichalcum directly!', TRUE, TRUE),
  ('ann_2', '3 Animated Guardian Slimes Live', 'Shop', 'Nov 2026', 'Command Fire Slime, Ice Slime, and Lightning Slime with full 5-star evolutions. Master the element triangle for ×1.2 advantage hits!', FALSE, TRUE),
  ('ann_3', 'Direct ORI → USD Withdrawal Live', 'Exchange', 'Nov 2026', 'All earned Orichalcum is immediately Ready! Spend Ready Ori on permanent ATK/Gold buffs or convert and withdraw directly to USD with your SlimePass.', FALSE, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.quest_templates (id, title, description, type, target, reward_type, reward_amount) VALUES
  ('q_kills', 'Dark Slime Sweeper', 'Defeat 25 Dark Slimes in Infinity Mode', 'kills', 25, 'orichalcum', 30),
  ('q_summons', 'Call the Squad', 'Summon 10 Guardian Slimes during battle', 'summons', 10, 'gems', 50),
  ('q_merges', 'Star Evolution', 'Merge slimes 4 times to unlock higher stars', 'merges', 4, 'orichalcum', 40),
  ('q_round', 'Hold the Bastion', 'Reach Round 5 in Infinity Mode', 'rounds', 5, 'orichalcum', 45),
  ('q_arena', 'Colosseum Challenger', 'Complete 2 Ranked Arena battles', 'arena', 2, 'tickets', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.promo_codes (code, reward_type, reward_amount, max_uses, is_active, created_by) VALUES
  ('SLIME2026', 'gems', 150, 500, TRUE, 'seed'),
  ('ORICHALCUM100', 'orichalcum', 100, 250, TRUE, 'seed')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.game_config (key, value, updated_by) VALUES
  ('economy', '{"oriPerUsd":5000,"minWithdrawUsd":5,"withdrawFeeRate":0.05,"earnerPassPriceUsd":1,"operatorBuffCostOri":2000,"operatorTicketCostOri":500,"rarityGemPrices":{"Common":50,"Rare":120,"Epic":300,"Legendary":800}}'::JSONB, 'seed'),
  ('battle', '{"baseEnemyHp":36,"roundScaling":1.18,"bossHpMultiplier":10,"bossInterval":10,"summonCostGold":100,"maxUpgradeLevel":10,"arenaDailyLimit":10,"arenaWinLp":35,"arenaLossLp":-15}'::JSONB, 'seed'),
  ('liveops', '{"maintenanceMode":false,"maintenanceMessage":"Server sedang dalam pemeliharaan berkala. Silakan coba beberapa saat lagi.","lobbyBanner":"","goldMultiplier":1,"orichalcumMultiplier":1,"xpMultiplier":1}'::JSONB, 'seed'),
  ('feature_flags', '{"arenaEnabled":true,"rouletteEnabled":true,"exchangeEnabled":true,"shopEnabled":true,"promoEnabled":true}'::JSONB, 'seed'),
  ('security', '{"nonceTtlMinutes":5,"sessionTtlHours":24,"maxRequestsPerMinute":120}'::JSONB, 'seed')
ON CONFLICT (key) DO NOTHING;
