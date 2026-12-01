export type AdminTabId =
  | 'overview'
  | 'players'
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
  { id: 'overview', label: 'Overview & Telemetry', range: '#001–#010' },
  { id: 'players', label: 'Players & CRM', range: '#011–#020' },
  { id: 'slimes', label: 'Slime Catalog', range: '#021–#030' },
  { id: 'economy', label: 'Economy & Withdrawals', range: '#031–#040' },
  { id: 'battle', label: 'Battle & Arena', range: '#041–#050' },
  { id: 'quests', label: 'Quests, Roulette & Promo', range: '#051–#060' },
  { id: 'liveops', label: 'Mail & LiveOps', range: '#061–#070' },
  { id: 'security', label: 'Security & Auth', range: '#071–#080' },
  { id: 'database', label: 'Supabase Database', range: '#081–#090' },
  { id: 'audit', label: 'Audit & Dev Tools', range: '#091–#100' },
];

export const ADMIN_FEATURES: AdminFeatureDef[] = [
  // 1. Overview & Live Telemetry (#001 - #010)
  { id: 1, tab: 'overview', title: 'Total Players & Registrations KPI', description: 'Hitung total akun player terdaftar & registrasi baru.' },
  { id: 2, tab: 'overview', title: 'Active Wallet Sessions Counter', description: 'Pantau jumlah sesi wallet aktif secara real-time.' },
  { id: 3, tab: 'overview', title: 'Orichalcum Ready Supply Tracker', description: 'Total Ready Orichalcum yang beredar di seluruh akun.' },
  { id: 4, tab: 'overview', title: 'Gems & USD Balance Circulation', description: 'Total supply Gems & saldo USD di ekosistem game.' },
  { id: 5, tab: 'overview', title: 'Pending Withdrawal Liability', description: 'Total antrian pencairan USD yang menunggu batch Jumat.' },
  { id: 6, tab: 'overview', title: 'Battle Runs, Best Round & Kills', description: 'Agregasi total battle, rekor round tertinggi, dan total kill.' },
  { id: 7, tab: 'overview', title: 'SlimePass Adoption Rate (%)', description: 'Persentase pemain yang mengaktifkan SlimePass.' },
  { id: 8, tab: 'overview', title: '7-Day Activity & Economy Chart', description: 'Grafik SVG interaktif tren battle, transaksi, dan penarikan.' },
  { id: 9, tab: 'overview', title: 'Supabase & DB Health Summary', description: 'Status koneksi Supabase, mode storage, dan latensi API.' },
  { id: 10, tab: 'overview', title: 'One-Click System Telemetry Export', description: 'Ekspor snapshot seluruh statistik sistem ke file JSON.' },

  // 2. Player Management & CRM (#011 - #020)
  { id: 11, tab: 'players', title: 'Search & Filter Player Directory', description: 'Cari player via wallet/nickname dan filter Pass/Ban status.' },
  { id: 12, tab: 'players', title: 'Full Player Dossier Inspector', description: 'Lihat detail lengkap profil, deck, quests, mail, & settings.' },
  { id: 13, tab: 'players', title: 'Edit Nickname, Avatar & Notes', description: 'Ubah nickname, avatar slime, dan catatan CRM internal.' },
  { id: 14, tab: 'players', title: 'Grant / Deduct Player Gems', description: 'Tambah atau kurangi Gems dengan pencatatan ledger audit.' },
  { id: 15, tab: 'players', title: 'Grant / Deduct Ready Orichalcum', description: 'Adjust saldo Ready Orichalcum langsung ke akun player.' },
  { id: 16, tab: 'players', title: 'Adjust USD Balance & League Points', description: 'Ubah saldo USD dan poin liga PvP Arena player.' },
  { id: 17, tab: 'players', title: 'Refill Tickets & Reset Daily Limits', description: 'Isi ulang Infinity Ticket dan reset batas harian Arena/Roulette.' },
  { id: 18, tab: 'players', title: 'Toggle SlimePass & Operator Buffs', description: 'Aktif/nonaktifkan SlimePass serta atur level ATK/Gold Buff (0-5).' },
  { id: 19, tab: 'players', title: 'Ban / Unban Player Account', description: 'Suspend akun bermasalah dengan alasan ban resmi.' },
  { id: 20, tab: 'players', title: 'Export Single Player JSON Dossier', description: 'Unduh seluruh data akun player terpilih dalam format JSON.' },

  // 3. Slime Catalog & Balance Tuning (#021 - #030)
  { id: 21, tab: 'slimes', title: 'Browse & Filter Slime Catalog', description: 'Cari slime berdasarkan nama, elemen, atau rarity.' },
  { id: 22, tab: 'slimes', title: 'Tune Base ATK & Attack Speed', description: 'Edit statistik serangan dasar dan kecepatan tembak slime.' },
  { id: 23, tab: 'slimes', title: 'Tune Crit Chance, Crit DMG & Range', description: 'Atur peluang kritikal, multiplier crit, dan jarak tembak.' },
  { id: 24, tab: 'slimes', title: 'Tune Element Bonus & Projectile Speed', description: 'Sesuaikan bonus elemen (%) dan kecepatan proyektil.' },
  { id: 25, tab: 'slimes', title: 'Tune Status Effect Parameters', description: 'Edit chance %, durasi, dan jumlah chain target efek status.' },
  { id: 26, tab: 'slimes', title: 'Grant Slime to Player Account', description: 'Kirim unit slime langsung ke koleksi akun player.' },
  { id: 27, tab: 'slimes', title: 'Revoke Slime from Player Account', description: 'Tarik kepemilikan slime tertentu dari akun player.' },
  { id: 28, tab: 'slimes', title: 'Bulk Element Stat Multiplier', description: 'Skalakan ATK/SPD sekaligus (%) per elemen atau semua slime.' },
  { id: 29, tab: 'slimes', title: 'Edit Shop Gem Prices by Rarity', description: 'Ubah harga toko untuk Common, Rare, Epic, dan Legendary.' },
  { id: 30, tab: 'slimes', title: 'Reset Slime Catalog to Defaults', description: 'Kembalikan seluruh stat katalog slime ke setelan pabrik.' },

  // 4. Economy, Treasury & Withdrawals (#031 - #040)
  { id: 31, tab: 'economy', title: 'Withdrawal Queue Filterable Table', description: 'Filter antrian withdraw (Queued, Processing, Paid, Rejected).' },
  { id: 32, tab: 'economy', title: 'Approve Withdrawal & Record TX Hash', description: 'Setujui payout dan simpan hash transaksi on-chain.' },
  { id: 33, tab: 'economy', title: 'Mark Withdrawal as Processing', description: 'Tandai request sedang diproses untuk batch Jumat.' },
  { id: 34, tab: 'economy', title: 'Reject Withdrawal & Auto-Refund', description: 'Tolak request dan kembalikan Orichalcum otomatis ke player.' },
  { id: 35, tab: 'economy', title: 'Batch Approve Eligible Withdrawals', description: 'Setujui massal seluruh antrian withdraw yang siap cair.' },
  { id: 36, tab: 'economy', title: 'Tune ORI/USD Rate & Min Withdraw', description: 'Atur rasio konversi ORI_PER_USD dan minimum pencairan ($).' },
  { id: 37, tab: 'economy', title: 'Tune Withdrawal Fee & SlimePass Price', description: 'Ubah persentase fee penarikan dan harga SlimePass ($).' },
  { id: 38, tab: 'economy', title: 'Tune Operator Shop Ori Costs', description: 'Atur biaya Orichalcum untuk ATK/Gold Buff dan Ticket.' },
  { id: 39, tab: 'economy', title: 'Global Economy Ledger Viewer', description: 'Audit riwayat transaksi Gems, Orichalcum, USD, dan Ticket.' },
  { id: 40, tab: 'economy', title: 'Export Friday Payout Batch CSV', description: 'Ekspor daftar payout ke file CSV untuk eksekusi transfer.' },

  // 5. Battle, Waves & Arena Control (#041 - #050)
  { id: 41, tab: 'battle', title: 'Battle Runs Telemetry Log', description: 'Monitor riwayat battle, round dicapai, kill, dan boss.' },
  { id: 42, tab: 'battle', title: 'Anti-Cheat Speed & Score Inspector', description: 'Periksa skor validasi durasi round vs hasil battle.' },
  { id: 43, tab: 'battle', title: 'Flag Run & Clawback Suspicious Ori', description: 'Tandai run mencurigakan dan tarik kembali reward Orichalcum.' },
  { id: 44, tab: 'battle', title: 'Tune Monster Base HP & Scaling', description: 'Edit HP dasar monster dan faktor scaling per round.' },
  { id: 45, tab: 'battle', title: 'Tune Boss Multiplier & Interval', description: 'Atur pengali HP Boss dan interval kemunculan round.' },
  { id: 46, tab: 'battle', title: 'Tune Summon Cost & Max Upgrade Lv', description: 'Ubah biaya Gold summon dan batas level upgrade grid.' },
  { id: 47, tab: 'battle', title: 'PvP Arena Matches Analytics', description: 'Lihat log pertandingan Arena beserta rasio menang/kalah.' },
  { id: 48, tab: 'battle', title: 'Tune Arena Daily Limit & LP Delta', description: 'Atur limit harian Arena serta poin menang/kalah.' },
  { id: 49, tab: 'battle', title: 'Quick Adjust Player LP & Arena Count', description: 'Modifikasi cepat League Points dan jatah Arena player.' },
  { id: 50, tab: 'battle', title: 'Top 20 Live Leaderboard', description: 'Peringkat player berdasarkan Best Round, Kills, dan LP.' },

  // 6. Quests, Roulette & Promo Codes (#051 - #060)
  { id: 51, tab: 'quests', title: 'Create Daily Quest Template', description: 'Buat template misi harian baru untuk seluruh player.' },
  { id: 52, tab: 'quests', title: 'Edit Quest Targets & Rewards', description: 'Ubah target progres serta tipe dan jumlah hadiah quest.' },
  { id: 53, tab: 'quests', title: 'Toggle Quest & Push to All Players', description: 'Aktif/nonaktifkan quest dan sinkronkan ke semua akun.' },
  { id: 54, tab: 'quests', title: 'Tune Roulette Weights & Rewards', description: 'Atur bobot probabilitas dan hadiah tiap segmen roda.' },
  { id: 55, tab: 'quests', title: 'Roulette Spin & Payout Audit Log', description: 'Pantau seluruh riwayat putaran roulette dan hadiah keluar.' },
  { id: 56, tab: 'quests', title: 'Create Promo / Redeem Code', description: 'Buat kode promo baru lengkap dengan limit klaim & kedaluwarsa.' },
  { id: 57, tab: 'quests', title: 'Toggle & Delete Promo Codes', description: 'Nonaktifkan atau hapus kode promo yang sudah tidak berlaku.' },
  { id: 58, tab: 'quests', title: 'Promo Code Redemption History', description: 'Lihat daftar wallet yang sudah menukarkan kode promo.' },
  { id: 59, tab: 'quests', title: 'Trigger Global Daily Reset', description: 'Paksa reset harian Arena, Roulette, dan Quest ke semua player.' },
  { id: 60, tab: 'quests', title: 'Grant Free Roulette Spin', description: 'Berikan spin roulette gratis ke player tertentu atau semua akun.' },

  // 7. Mail, Announcements & LiveOps (#061 - #070)
  { id: 61, tab: 'liveops', title: 'Publish Lobby Announcement', description: 'Buat dan publikasikan pengumuman baru di Lobby game.' },
  { id: 62, tab: 'liveops', title: 'Edit, Pin & Delete Announcements', description: 'Kelola pengumuman aktif, pin prioritas, atau hapus berita.' },
  { id: 63, tab: 'liveops', title: 'Send Targeted Mail with Rewards', description: 'Kirim surat pribadi ke 1 wallet beserta lampiran hadiah.' },
  { id: 64, tab: 'liveops', title: 'Broadcast Global Compensation Mail', description: 'Kirim pesan & kompensasi massal ke seluruh player.' },
  { id: 65, tab: 'liveops', title: 'Mail Delivery & Claim Tracker', description: 'Pantau status klaim hadiah mail di seluruh akun.' },
  { id: 66, tab: 'liveops', title: 'Toggle Global Maintenance Mode', description: 'Aktifkan layar pemeliharaan server beserta pesan kustom.' },
  { id: 67, tab: 'liveops', title: 'Live Event Multipliers (Gold/Ori/XP)', description: 'Atur event multiplier 2x/3x Gold, Orichalcum, dan XP.' },
  { id: 68, tab: 'liveops', title: 'Lobby Global Ticker Banner', description: 'Tampilkan banner pengumuman berjalan di Lobby player.' },
  { id: 69, tab: 'liveops', title: 'Reusable Mail Template Library', description: 'Simpan dan gunakan ulang template surat kompensasi.' },
  { id: 70, tab: 'liveops', title: 'Bulk Purge Claimed Player Mail', description: 'Bersihkan mail yang sudah diklaim dari semua inbox.' },

  // 8. Security, Anti-Cheat & Wallet Auth (#071 - #080)
  { id: 71, tab: 'security', title: 'Active Wallet Sessions Monitor', description: 'Lihat seluruh token sesi wallet aktif beserta waktu kedaluwarsa.' },
  { id: 72, tab: 'security', title: 'Force Revoke Individual Session', description: 'Putuskan paksa sesi login wallet tertentu dari jarak jauh.' },
  { id: 73, tab: 'security', title: 'Emergency Revoke All Sessions', description: 'Cabut seluruh sesi aktif sekaligus saat kondisi darurat.' },
  { id: 74, tab: 'security', title: 'Security Alerts Feed', description: 'Pantau peringatan anti-cheat dan anomali keamanan.' },
  { id: 75, tab: 'security', title: 'Resolve Security Alert with Notes', description: 'Tandai alert selesai beserta catatan investigasi admin.' },
  { id: 76, tab: 'security', title: 'Wallet Blacklist Manager', description: 'Blokir alamat wallet EVM agar tidak dapat melakukan sign-in.' },
  { id: 77, tab: 'security', title: 'Admin Wallet Whitelist & Roles', description: 'Kelola daftar wallet admin beserta role (Superadmin/Mod).' },
  { id: 78, tab: 'security', title: 'Rotate Server Signing Secret', description: 'Rotasi kunci HMAC server saat runtime untuk keamanan token.' },
  { id: 79, tab: 'security', title: 'Nonce TTL & Session TTL Config', description: 'Atur masa berlaku challenge nonce (menit) dan sesi (jam).' },
  { id: 80, tab: 'security', title: 'Auth & Signing Key Diagnostics', description: 'Lihat fingerprint secret aktif dan status keamanan auth.' },

  // 9. Supabase Database & Schema Manager (#081 - #090)
  { id: 81, tab: 'database', title: 'Live Supabase Connection Tester', description: 'Uji koneksi ke project Supabase via URL & Service Role Key.' },
  { id: 82, tab: 'database', title: 'SQL Migration Schema Viewer', description: 'Lihat dan salin skrip lengkap 001_initial_schema.sql.' },
  { id: 83, tab: 'database', title: 'Download .SQL Migration File', description: 'Unduh file migrasi PostgreSQL siap pakai ke komputer.' },
  { id: 84, tab: 'database', title: '21-Table Row Count Inspector', description: 'Bandingkan jumlah baris data lokal vs Supabase Postgres.' },
  { id: 85, tab: 'database', title: 'Seed Demo & Sample Data', description: 'Isi data contoh player, battle, withdraw, dan alert untuk uji coba.' },
  { id: 86, tab: 'database', title: 'Sync Local Data → Supabase Cloud', description: 'Push/upsert seluruh data lokal ke tabel Supabase secara otomatis.' },
  { id: 87, tab: 'database', title: 'Full JSON Database Backup Export', description: 'Ekspor seluruh isi database lokal ke file backup JSON.' },
  { id: 88, tab: 'database', title: 'Restore Database from JSON Backup', description: 'Pulihkan seluruh state database dari file backup JSON.' },
  { id: 89, tab: 'database', title: 'Data Integrity & Orphan Check', description: 'Validasi saldo negatif dan referensi slime yang hilang.' },
  { id: 90, tab: 'database', title: 'Safe Table Row Previewer', description: 'Inspeksi langsung isi baris dari tiap tabel secara read-only.' },

  // 10. Audit Logs, Settings & Developer Tools (#091 - #100)
  { id: 91, tab: 'audit', title: 'Admin Audit Log Viewer', description: 'Telusuri setiap aksi admin berdasarkan fitur, aktor, dan target.' },
  { id: 92, tab: 'audit', title: 'Export Audit Logs to CSV / JSON', description: 'Unduh jejak audit admin untuk keperluan kepatuhan.' },
  { id: 93, tab: 'audit', title: 'Prune Old Audit Logs (>30 Days)', description: 'Bersihkan log audit lama agar penyimpanan tetap ramping.' },
  { id: 94, tab: 'audit', title: 'Change Admin Console Password', description: 'Perbarui password akses panel admin saat runtime.' },
  { id: 95, tab: 'audit', title: 'Global Feature Flags Toggles', description: 'Aktif/matikan modul Arena, Roulette, Exchange, Shop, & Promo.' },
  { id: 96, tab: 'audit', title: 'API Latency, Uptime & Error Monitor', description: 'Pantau total request, error rate, dan latensi rata-rata API.' },
  { id: 97, tab: 'audit', title: 'Client Error & Diagnostic Logs', description: 'Lihat log error dan diagnostik yang dikirim dari sisi client.' },
  { id: 98, tab: 'audit', title: 'Reset All Configs to Factory Defaults', description: 'Kembalikan seluruh konfigurasi ekonomi & game ke nilai awal.' },
  { id: 99, tab: 'audit', title: 'Interactive 100-Feature Directory', description: 'Daftar lengkap 100 fitur dengan pencarian & navigasi cepat.' },
  { id: 100, tab: 'audit', title: 'Compact Density & Ctrl+K Command Bar', description: 'Mode tampilan padat/lega & shortcut keyboard pencarian instan.' },
];
