-- ============================================================================
-- Slime Defense - Referral System (SlimePass-gated manual code activation)
-- ============================================================================

ALTER TABLE public.players
  ADD COLUMN IF NOT EXISTS referral_code TEXT,
  ADD COLUMN IF NOT EXISTS referred_by_wallet TEXT,
  ADD COLUMN IF NOT EXISTS referral_activated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS referral_count INTEGER NOT NULL DEFAULT 0 CHECK (referral_count >= 0),
  ADD COLUMN IF NOT EXISTS referral_gems_earned INTEGER NOT NULL DEFAULT 0 CHECK (referral_gems_earned >= 0);

CREATE UNIQUE INDEX IF NOT EXISTS idx_players_referral_code_unique
  ON public.players (UPPER(referral_code))
  WHERE referral_code IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_players_referred_by_wallet
  ON public.players (referred_by_wallet)
  WHERE referred_by_wallet IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.referral_redemptions (
  id TEXT PRIMARY KEY,
  referrer_wallet TEXT NOT NULL REFERENCES public.players(wallet_address) ON DELETE CASCADE,
  referee_wallet TEXT NOT NULL REFERENCES public.players(wallet_address) ON DELETE CASCADE,
  referral_code TEXT NOT NULL,
  referrer_reward_gems INTEGER NOT NULL DEFAULT 150 CHECK (referrer_reward_gems >= 0),
  referee_reward_gems INTEGER NOT NULL DEFAULT 100 CHECK (referee_reward_gems >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_referral_redemptions_referee UNIQUE (referee_wallet),
  CONSTRAINT chk_referral_no_self CHECK (LOWER(referrer_wallet) <> LOWER(referee_wallet))
);

CREATE INDEX IF NOT EXISTS idx_referral_redemptions_referrer
  ON public.referral_redemptions (referrer_wallet, created_at DESC);

ALTER TABLE public.referral_redemptions ENABLE ROW LEVEL SECURITY;
