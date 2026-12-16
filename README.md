# Pokédex GO

A fan-made Pokémon GO companion, as a website and an Android app: **[pokedex.fredrico.dev](https://pokedex.fredrico.dev)**

| Pokédex | Detail | Raids | Teams | PvP |
|---|---|---|---|---|
| ![Pokédex grid](docs/pokedex.png) | ![Pokémon detail](docs/detail.png) | ![Raid schedule](docs/raids.png) | ![Team builder](docs/teams.png) | ![PvP rankings](docs/pvp.png) |

## Features

- All 1025 species, searchable by name, type and generation
- Pokémon GO stats, best moveset, evolution chain and type weaknesses
- Current and upcoming raids with dates, plus calendar reminders
- Raid team builder: recommended counters, your own team, and Pokémon worth raiding for
- Great, Ultra and Master League rankings
- A private goals roadmap: paste Markdown, tick it off, and see which raids match your list
- Interactive type chart
- Catch and shiny tracker with progress by generation, and an opt-in leaderboard
- Raid notifications: web push on the website, on-device reminders in the Android app
- Optional CSV import of your own Pokémon (IVs and CP)
- Email sign-up with a 6-digit code, password reset and Cloudflare Turnstile
- Installable web app with offline pages, and an Android APK

## Stack

React, TypeScript, Vite, Tailwind CSS, Motion, React Bits, TanStack Query, Supabase (Auth, Postgres, Row Level Security), Cloudflare Workers, Capacitor.

## Run it

```sh
npm install
cp .env.example .env   # your Supabase URL, publishable key and Turnstile site key
npm run dev
npm test
```

Database setup: run `supabase/schema.sql`, `supabase/imports.sql`, `supabase/leaderboard.sql` and `supabase/roadmaps.sql` in the Supabase SQL editor, and paste the files in `supabase/templates/` into the matching email templates.

Web push needs a VAPID key pair: the public key in `wrangler.jsonc` and `.env.production`, the private key as the `VAPID_PRIVATE_JWK` Worker secret. Subscriptions are kept in Workers KV.

Refresh the game data with `npm run data` and `npm run data:go`.

## Releases

- **Web:** a push to `main` runs the tests and build. It also deploys if the `CLOUDFLARE_API_TOKEN` repository secret is set; otherwise run `npm run deploy`.
- **Android:** push a `v*` tag, and GitHub Actions attaches the APK to a release.

## How the counters are estimated

For each moveset: damage per second over one charge cycle, times bulk to the power of ¼, using level-40 perfect IVs and Pokémon GO move data. It ignores dodging, weather and relobbies, so treat it as a guide.

## Data and credits

[PvPoke](https://github.com/pvpoke/pvpoke) (MIT), [PokeMiners](https://github.com/PokeMiners/game_masters), [LeekDuck](https://leekduck.com) via [ScrapedDuck](https://github.com/bigfoott/ScrapedDuck), and [PokéAPI](https://pokeapi.co).

A free, non-commercial fan project. Not affiliated with Nintendo, The Pokémon Company, Niantic or Scopely. Pokémon names and artwork belong to their owners.
