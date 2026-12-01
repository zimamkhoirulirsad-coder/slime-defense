CREATE INDEX IF NOT EXISTS idx_arena_matches_wallet ON public.arena_matches (wallet_address, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_roulette_spins_wallet ON public.roulette_spins (wallet_address, created_at DESC);
