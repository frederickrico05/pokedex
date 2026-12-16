<div align="center">

<img src="public/icon-192.png" width="96" alt="">

# Pokédex GO

**A Pokémon GO companion that turns raid schedules into a plan: what you can field today, what you're missing, and what to grind next.**

[![Live site](https://img.shields.io/badge/Live_site-pokedex.fredrico.dev-e3350d?style=for-the-badge)](https://pokedex.fredrico.dev)
[![Download APK](https://img.shields.io/badge/Android-Download_APK-3fa9f5?style=for-the-badge&logo=android&logoColor=white)](https://github.com/frederickrico05/pokedex/releases/latest/download/pokedex-go.apk)

[![Test and deploy](https://github.com/frederickrico05/pokedex/actions/workflows/deploy.yml/badge.svg)](https://github.com/frederickrico05/pokedex/actions/workflows/deploy.yml)
![React](https://img.shields.io/badge/React_19-20232a?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_4-0f172a?logo=tailwindcss)
![Supabase](https://img.shields.io/badge/Supabase-1c1c1c?logo=supabase)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-f38020?logo=cloudflare&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-119eff?logo=capacitor&logoColor=white)

<img src="docs/landing.png" alt="Pokédex GO landing page" width="820">

</div>

## Screens

| Pokédex | Details | Raids | Raid plan | PvP |
|:---:|:---:|:---:|:---:|:---:|
| <img src="docs/pokedex.png" width="170" alt="Pokédex grid"> | <img src="docs/detail.png" width="170" alt="Pokémon details"> | <img src="docs/raids.png" width="170" alt="Raid schedule"> | <img src="docs/teams.png" width="170" alt="Raid plan"> | <img src="docs/pvp.png" width="170" alt="PvP rankings"> |

## What it does

| | |
|---|---|
| 📕 **Pokédex** | 1025 species with Pokémon GO stats, best moveset, evolution chain and type weaknesses |
| ⚔️ **Raids** | Current and upcoming bosses by date, raid hours, raid days and events |
| 🎯 **Raid plan** | Your best team per boss, what's still pending, and a ranked grind list |
| 📋 **Roadmap** | Paste your goals as Markdown, tick them off, and see which raids match your list |
| 🏆 **PvP** | Great, Ultra and Master League rankings |
| ✅ **Tracker** | Caught and shiny progress by generation, CSV import, opt-in leaderboard |
| 🔔 **Reminders** | Web push on the website, on-device notifications on Android |
| 🔥 **Type chart** | Pokémon GO's multipliers, attacking and defending |

## How it fits together

```mermaid
flowchart LR
  subgraph Clients
    W[Web app / PWA]
    A["Android app<br/>(Capacitor)"]
  end
  subgraph Cloudflare
    CF[Worker + static assets]
    KV[("KV: push subscriptions")]
    CRON(("Cron, every 30 min"))
  end
  SB[("Supabase<br/>Auth + Postgres with RLS")]
  FEED["LeekDuck feed<br/>via ScrapedDuck"]
  SNAP["PvPoke + PokeMiners<br/>build-time snapshot"]

  W --> CF
  W --> SB
  A --> SB
  W --> FEED
  A --> FEED
  CRON --> CF
  CF --> KV
  CF -. web push .-> W
  SNAP -. bundled .-> W
  SNAP -. bundled .-> A
```

## Engineering highlights

- **Counter engine.** Every released form and moveset is scored as charge-cycle DPS × bulk^¼ with Pokémon GO move data, then built into a legal team: one per species, one Mega at most. It's a guide, not a battle simulator: it ignores dodging and weather.
- **Accounts.** Email with a 6-digit code, password reset, Cloudflare Turnstile, and Row Level Security on every user table.
- **Web push without a push library.** Payload-less pushes signed with VAPID through WebCrypto, matched to each subscriber's time zone. The endpoint accepts only real browser push services, from signed-in users.
- **Fast with 1025 cards.** Memoized cards, `content-visibility`, lazy-loaded routes and game data.
- **Local first.** Catches save on the device immediately and sync to the account.
- **Automated releases.** Tests and build on every push; a `v*` tag builds the APK and publishes a GitHub release.

## Run it

```sh
npm install
cp .env.example .env   # your Supabase URL, publishable key and Turnstile site key
npm run dev
npm test
```

<details>
<summary><b>Backend setup</b></summary>

1. In the Supabase SQL editor, run `supabase/schema.sql`, `imports.sql`, `leaderboard.sql` and `roadmaps.sql`.
2. Paste the files in `supabase/templates/` into the matching email templates.
3. For web push, create a VAPID key pair: the public key goes in `wrangler.jsonc` and `.env.production`, the private key in the `VAPID_PRIVATE_JWK` Worker secret.
4. `npm run deploy` publishes to Cloudflare. To deploy from CI instead, add the `CLOUDFLARE_API_TOKEN` repository secret.

Refresh the game data with `npm run data` and `npm run data:go`.

</details>

## Credits

Game data from [PvPoke](https://github.com/pvpoke/pvpoke) (MIT) and [PokeMiners](https://github.com/PokeMiners/game_masters), raids and events from [LeekDuck](https://leekduck.com) via [ScrapedDuck](https://github.com/bigfoott/ScrapedDuck), species and artwork from [PokéAPI](https://pokeapi.co). UI micro-interactions include [React Bits](https://reactbits.dev).

A free, non-commercial fan project. Not affiliated with Nintendo, The Pokémon Company, Niantic or Scopely. Pokémon names and artwork belong to their owners.
