<div align="center">
  <img src="public/assets/icons/icon-192.png" alt="Slime Defense" width="84" height="84" />
  <h1>Slime Defense</h1>
  <p>
    <strong>16-Bit Pixel-Art Tower Defense &amp; Base Web3 Game</strong>
  </p>
  <p>
    <a href="https://slimedefense.com">Live App</a> ·
    <a href="https://slimedefense.com/terms">Terms</a> ·
    <a href="https://slimedefense.com/privacy">Privacy</a> ·
    <a href="https://slimedefense.com/contact">Contact</a> ·
    <a href="https://x.com/SlimeDefense">X (@SlimeDefense)</a>
  </p>
</div>

---

## Overview

**Slime Defense** is a real-time, 16-bit pixel-art tower defense game built with React, TypeScript, HTML5 Canvas, Express, and Supabase, settled on **Base Mainnet**. Players summon, merge (1★–5★), and command elemental Guardian Slimes to defend the Bastion in Infinity Mode, spin the Lucky Slime Gacha, complete daily quests, climb the global leaderboard, and exchange earned **Crystal** for **USDC (Base)**.

---

## Key Features

- **Infinity Bastion Defense**
  - Real-time canvas battle engine with 20 elemental Guardian Slimes (`Fire`, `Ice`, `Lightning`, `Nature`, `Earth`, `Arcane`) and 6 active element skills (`burn`, `freeze`, `chain_lightning`, `poison`, `shatter`, `arcane_nova`).
  - Merge 3 matching slimes up to **5★**, deploy slimes to **Gold Mines**, and tune battle speed (`×1` free, `×2` with **SlimePass**).
  - Server-authoritative battle start, anti-cheat run validation, and Crystal reward crediting.
- **Web3 Authentication & Payments (Base Mainnet)**
  - Passwordless EVM wallet sign-in via cryptographic `personal_sign` challenge + HMAC-signed `SESSION_SECRET` tokens with persistent sessions across page refreshes.
  - Supports both **Injected Wallets** (MetaMask, Rabby, Trust, OKX, Coinbase) and **WalletConnect** (`@walletconnect/ethereum-provider`) for mobile Chrome/Safari browsers.
  - On-chain **Base ETH** verification for **SlimePass** (`$0.30`) and **Gem Packs** (`$1–$25`).
- **Economy, Gacha & Withdrawals**
  - **Crystal → USDC (Base):** `5,000 Crystal = 1 USDC`, `5%` fee, `$1.00` minimum withdrawal, queued status tracked in Supabase `withdrawal_requests`.
  - **Slime Gacha:** `55 Gems/spin` (plus 1 Free Daily Spin) with published odds (`Common 55%`, `Rare 29%`, `Epic 12%`, `Legendary 4%`) and duplicate shard upgrades.
  - **Daily Quests:** 4 daily missions rewarding up to **50 Gems/day**.
  - **Global Leaderboard:** Real-player rankings by Best Round, Total Kills, and Runs, with admin visibility controls.
- **Admin Console (`/admin`)**
  - Wallet/password-authenticated operations dashboard for player management, Mail reward delivery (manual claim), withdrawal queue review, anti-cheat flagging, live event multipliers, and Supabase health checks.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Tailwind CSS v4, Vite |
| **Game Engine** | Custom HTML5 Canvas 2D Engine (`src/game/battleEngine.ts`) |
| **Backend API** | Express 5, Node.js, Vercel Serverless (`api/index.mjs`) |
| **Database** | Supabase (PostgreSQL + RLS) with local JSON fallback (`data/slime-db.json`) |
| **Web3** | `ethers` v6, `@walletconnect/ethereum-provider`, Base Mainnet (`8453`) |

---

## Project Structure

```text
slime-defense/
├── api/                    # Bundled Vercel serverless entry (api/index.mjs)
├── public/
│   ├── assets/icons/       # App icons & favicons
│   └── audio/              # Lobby, Gacha BGM & SFX WAV assets
├── src/
│   ├── components/         # Lobby, BattleScreen, Shop/Exchange, LegalPages, AdminPanel
│   ├── game/               # Battle engine, economy rules, catalog, audio, wallet client
│   └── server/             # Express routes, wallet auth, Supabase DB service, security
├── supabase/migrations/    # PostgreSQL schema & RLS policies (001_initial_schema.sql)
├── server.ts               # Local Express + Vite dev server
└── vercel.json             # Vercel build & SPA/API rewrites
```

---

## Getting Started (Local Development)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

| Variable | Required | Description |
| :--- | :---: | :--- |
| `SUPABASE_URL` | Yes (prod) | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (prod) | Supabase service role key (server-side only) |
| `SUPABASE_ANON_KEY` | Optional | Supabase public anon key |
| `SESSION_SECRET` | Yes | Long random secret for signing wallet & admin session tokens |
| `ADMIN_PASSWORD` | Yes | Password for `/admin` console login |
| `ADMIN_WALLETS` | Optional | Comma-separated admin EVM wallet addresses |
| `TREASURY_WALLET_ADDRESS` | Optional | Base Mainnet treasury address receiving ETH payments |
| `BASE_RPC_URL` | Optional | Base Mainnet RPC URL for on-chain payment verification |
| `VITE_WALLETCONNECT_PROJECT_ID` | Optional | Reown / WalletConnect Cloud Project ID (enables mobile browser QR/deep-link login) |

### 3. Run Locally

```bash
npm run dev
```

The app and API server run at `http://localhost:3000`.

---

## Scripts & Verification

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Express + Vite dev server (`tsx server.ts`) |
| `npm run lint` | Type-check the codebase (`tsc --noEmit`) |
| `npm run build` | Build frontend (`vite build`) and bundle serverless API (`api/index.mjs`) |
| `npx tsx --test src/game/economy.test.ts src/server/database.test.ts` | Run economy, auth, and database unit tests |

---

## Deployment (Vercel + Supabase)

1. Run the SQL migration in `supabase/migrations/001_initial_schema.sql` inside your Supabase SQL Editor.
2. Connect the repository to **Vercel** (uses `vercel.json` for `/api/*` and SPA routes `/`, `/admin`, `/terms`, `/privacy`, `/contact`).
3. Add all environment variables in **Vercel → Settings → Environment Variables** (set `VITE_WALLETCONNECT_PROJECT_ID` as **Config**).
4. Deploy!

---

## Support & Legal

- **Website:** [slimedefense.com](https://slimedefense.com)
- **Support Email:** [support@slimedefense.com](mailto:support@slimedefense.com)
- **Terms of Service:** `/terms`
- **Privacy Policy:** `/privacy`
- **Contact:** `/contact`
