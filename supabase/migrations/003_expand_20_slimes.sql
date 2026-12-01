-- Expand slime_catalog element check constraint to support Earth and Arcane, and seed all 17 new slimes
ALTER TABLE public.slime_catalog DROP CONSTRAINT IF EXISTS slime_catalog_element_check;
ALTER TABLE public.slime_catalog
  ADD CONSTRAINT slime_catalog_element_check
  CHECK (element IN ('Fire', 'Ice', 'Lightning', 'Nature', 'Earth', 'Arcane'));

INSERT INTO public.slime_catalog (
  id, name, title, element, rarity, base_atk, base_spd, element_bonus_pct,
  range_tiles, crit_chance, crit_damage, projectile_speed, effect_type,
  effect_base_chance_pct, effect_chance_per_level_pct,
  effect_base_duration_sec, effect_duration_per_level_sec,
  effect_base_targets, effect_targets_per_level, gem_price
) VALUES
  ('cinder_pop', 'Cinder Pop', 'Sparkcracker', 'Fire', 'Common', 9, 1.12, 0, 2.2, 6, 150, 8.8, 'burn', 18, 12, 1.8, 0.8, 1, 0, 50),
  ('snow_mochi', 'Snow Mochi', 'Frost Bunny', 'Ice', 'Common', 9, 1.12, 0, 2.2, 6, 150, 8.6, 'freeze', 15, 11, 1.0, 0.55, 1, 0, 50),
  ('volt_spark', 'Volt Spark', 'Zippy Bolt', 'Lightning', 'Common', 9, 1.14, 0, 2.2, 6, 150, 9.6, 'chain_lightning', 18, 12, 0.5, 0.25, 2, 1, 50),
  ('sprout_hop', 'Sprout Hop', 'Verdant Frog', 'Nature', 'Common', 9, 1.12, 0, 2.2, 6, 150, 8.4, 'poison', 22, 12, 2.0, 0.8, 1, 0, 50),
  ('dusty_pebble', 'Dusty Pebble', 'Quarry Miner', 'Earth', 'Common', 11, 0.92, 0, 2.3, 5, 155, 7.8, 'shatter', 22, 12, 1.6, 0.65, 1, 0, 50),
  ('rune_puff', 'Rune Puff', 'Apprentice Mage', 'Arcane', 'Common', 10, 1.00, 0, 2.4, 6, 150, 9.0, 'arcane_nova', 20, 12, 0.7, 0.25, 2, 1, 50),
  ('storm_lynx', 'Storm Lynx', 'Tempest Claw', 'Lightning', 'Rare', 13, 1.14, 0, 2.3, 10, 165, 9.8, 'chain_lightning', 22, 13, 0.6, 0.3, 2, 1, 120),
  ('clover_bloom', 'Clover Bloom', 'Lucky Petal', 'Nature', 'Rare', 14, 1.04, 0, 2.4, 11, 165, 8.6, 'poison', 25, 13, 2.4, 0.9, 1, 0, 120),
  ('quartz_crag', 'Quartz Crag', 'Amber Golem', 'Earth', 'Rare', 16, 0.92, 0, 2.3, 9, 165, 8.0, 'shatter', 26, 13, 2.0, 0.75, 1, 0, 120),
  ('astral_owl', 'Astral Owl', 'Starlight Sage', 'Arcane', 'Rare', 14, 1.04, 0, 2.5, 10, 165, 9.2, 'arcane_nova', 24, 13, 0.8, 0.3, 3, 1, 120),
  ('solar_phoenix', 'Solar Phoenix', 'Sunfire Wing', 'Fire', 'Epic', 21, 1.06, 0, 2.6, 12, 175, 9.2, 'burn', 28, 14, 2.8, 1.0, 1, 0, 300),
  ('aurora_wisp', 'Aurora Wisp', 'Boreal Spirit', 'Ice', 'Epic', 19, 1.15, 0, 2.7, 13, 175, 9.4, 'freeze', 24, 13, 1.5, 0.7, 1, 0, 300),
  ('elder_dryad', 'Elder Dryad', 'Forest Sovereign', 'Nature', 'Epic', 20, 1.10, 0, 2.6, 13, 175, 9.0, 'poison', 30, 14, 2.8, 1.0, 1, 0, 300),
  ('terra_boulder', 'Pebble Knight', 'Iron Vanguard', 'Earth', 'Epic', 24, 0.92, 0, 2.4, 12, 185, 8.4, 'shatter', 30, 14, 2.4, 0.85, 1, 0, 300),
  ('crimson_king', 'Blaze Rex', 'Crimson Dragon', 'Fire', 'Legendary', 32, 1.08, 0, 2.7, 18, 205, 9.8, 'burn', 34, 14, 3.2, 1.2, 1, 0, 800),
  ('glacial_archon', 'Glacial Archon', 'Permafrost Sovereign', 'Ice', 'Legendary', 29, 1.18, 0, 2.8, 18, 205, 10.0, 'freeze', 28, 14, 1.8, 0.8, 1, 0, 800),
  ('nebula_wish', 'Nebula Star', 'Cosmic Halo', 'Arcane', 'Legendary', 28, 1.24, 0, 2.9, 19, 200, 10.5, 'arcane_nova', 32, 14, 1.0, 0.35, 4, 1, 800)
ON CONFLICT (id) DO NOTHING;
