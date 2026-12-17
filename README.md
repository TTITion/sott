<p align="center">
  <img src="assets/banner.jpg" alt="RainZen 听雨 — Natural Rain Sounds for Deep Sleep" width="900" />
</p>

<p align="center">
  <strong>English</strong> | <a href="README.zh-CN.md">简体中文</a>
</p>

# RainZen 听雨

RainZen (听雨) is a self-hosted rain sound sanctuary and ambient mixer built around a simple promise: **listen to the rain, return to stillness**. It pairs 84 curated nature and ambient sounds with a calm night-blue visual identity, full English and Simplified Chinese support, and an optional account-backed cloud library for your mixes. It is an independent fork built on [Moodist](https://github.com/remvze/moodist) by Maze; the RainZen brand, illustration and visual guidelines are original brand assets included in `brand/`.

## Visual identity

The RainZen visual system follows the brand guidelines in `brand/rainzen-brand-guidelines.pdf`:

| Token | HEX | Role |
|---|---|---|
| Night Ink | `#0A1220` | Main background |
| Dusk Blue | `#16243A` | Cards, panels, surfaces |
| Zen Teal | `#407D8C` | Ripples, secondary accents |
| Zen Gold | `#EAA63F` | Primary actions, crescent, highlights |
| Moon White | `#FFF5E6` | Primary text and light edges |

Dark night mode is the default theme. A warm rice-paper light theme is still available from the theme menu. The hero illustration, app icon, PWA icons, Open Graph image and responsive WebP variants are generated from the source artwork in `brand/` with `pnpm brand:assets`.

## Features

- **84 curated ambient sounds** across 8 categories, layerable into your own soundscapes, plus four RainZen starter scenes: Bamboo drizzle, Courtyard water basin, Rain on the eaves, and Rain on the night breeze.
- **Complete bilingual UI** — English (`/`) and Simplified Chinese (`/zh`), including every modal, tooltip, error message, and sound name.
- **Local-first presets** stored in your browser, with automatic migration from the original Moodist preset format.
- **Optional cloud mixes** — register an account to save, rename, play, and delete mixes in a small SQLite database on your own server, then pick them up on any device. Guest mode needs no account.
- **Shareable mixes** via URL, compatible with legacy Moodist `?share=` links.
- **Focus tools** — Pomodoro, Flowmodoro, countdown timer, sleep timer, breathing exercise, todo list, and notepad.
- **Generators & players** — binaural beats, isochronic tones, music radio (Radio Browser), and Lofi YouTube player.
- **PWA** with offline caching for the app and sound library, plus dark/light/system themes.
- **Single-container self-hosting** — one Node process serves prerendered pages and the runtime API; data lives in a mounted SQLite volume.

## Quick start (local development)

Requirements: **Node.js ≥ 22.12** (Node 24 recommended) and **pnpm 10.18**.

```bash
pnpm install
pnpm dev
```

Open http://localhost:4321. The database is created automatically at `data/rainzen.db`.

Production build:

```bash
pnpm build
HOST=0.0.0.0 PORT=8080 SITE_URL=http://localhost:8080 node dist/server/entry.mjs
```

## Self-hosting with Docker

1. Copy the environment template and adjust it:

   ```bash
   cp .env.example .env
   # Set SITE_URL to the address your users will open, e.g. https://rainzen.example.com
   ```

2. Build and start:

   ```bash
   docker compose up -d --build
   ```

3. Open `SITE_URL` (default http://localhost:8080). Check health with:

   ```bash
   curl http://localhost:8080/api/health
   ```

`SITE_URL` is used at build time for canonical/hreflang/Open Graph URLs, so rebuild the image after changing it. SQLite data is stored in the named volume `rainzen-data` at `/app/data` and survives container restarts and rebuilds.

### Prebuilt image (GitHub Container Registry)

Releases are driven by version tags. The current version is **0.1.2**:

```bash
docker pull ghcr.io/ttition/rainzen:0.1.2
docker run -d --name rainzen -p 8080:8080 \
  -e SITE_URL=http://localhost:8080 \
  -v rainzen-data:/app/data \
  ghcr.io/ttition/rainzen:0.1.2
```

Each release is a multi-architecture image for **`linux/amd64` and `linux/arm64`** (Docker automatically pulls the matching architecture, including 64-bit ARM servers, 64-bit Raspberry Pi, and Apple Silicon Docker Desktop). Pushing a tag such as `v0.1.2` runs CI on both architectures, builds and smoke-tests the image, pushes it as `ghcr.io/ttition/rainzen:<version>` (the leading `v` is dropped; `latest` is also updated), and creates a GitHub Release with generated notes and [source archives](https://github.com/TTITion/RainZen/releases). See the [container package](https://github.com/TTITion/RainZen/pkgs/container/rainzen) for published tags.

To cut a new release, bump `version` in `package.json`, commit, then tag and push:

```bash
git tag -a v0.1.3 -m "RainZen 0.1.3"
git push origin v0.1.3
```

The image bakes `SITE_URL` at build time from the repository variable of the same name (default `http://localhost:8080`); before tagging a release for a real domain, set the variable under **Settings → Secrets and variables → Actions → Variables** (or re-run the workflow for that tag).

### Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `SITE_URL` | `http://localhost:4321` (dev) / `http://localhost:8080` (Docker) | Public URL. Also enables `Secure` cookies when it starts with `https://`. |
| `PUBLIC_REPO_URL` | Upstream Moodist URL | Repository link used by "Source Code" / "View source" links. Set it to your RainZen repository. Build-time variable. |
| `DATA_DIR` | `./data` | Directory containing `rainzen.db` (Docker: `/app/data`). |
| `RAINZEN_DB_PATH` | `$DATA_DIR/rainzen.db` | Explicit database path override (used by scripts). |
| `HOST` / `PORT` | `0.0.0.0` / `8080` (Docker) | Node standalone bind address. |
| `ALLOW_REGISTRATION` | `true` | Set to `false` to close public registration after creating your accounts. |
| `SESSION_TTL_DAYS` | `30` | Login session lifetime (1–365 days). |
| `TRUST_PROXY` | `true` | Trust `X-Forwarded-For`/`X-Forwarded-Proto` (set `false` when directly exposed without a reverse proxy). |
| `COOKIE_SECURE` | derived from `SITE_URL` | Force `Secure` cookies on or off. |
| `BCRYPT_COST` | `12` | Password hashing cost (4–15). |
| `MAX_MIXES_PER_USER` | `100` | Cloud mix limit per account. |
| `RATE_LIMIT_LOGIN_MAX`, `RATE_LIMIT_LOGIN_USER_MAX`, `RATE_LIMIT_REGISTER_MAX` | `30`, `10`, `10` | Failed login / registration attempts per 10 minute (login) or 1 hour (registration) window. |

For HTTPS, terminate TLS at a reverse proxy (Caddy, Nginx, Traefik) and forward to the container port, keeping `SITE_URL=https://…` and `TRUST_PROXY=true`.

## Accounts, privacy and data

- **Guest mode**: selecting sounds, favorites, local presets, theme, notes, and todos stay in your browser's local storage. No account is required and no data is sent to the server.
- **Optional account**: only a username, a bcrypt password hash, saved mixes (`{version: 1, sounds: {…}}`), and session records are stored in your self-hosted SQLite database. No email address is collected and there is no password-recovery flow.
- Sessions use a random token in an `HttpOnly`, `SameSite=Lax` cookie (`rainzen_session`); the database stores only its SHA-256 hash. Logging out revokes the session.
- External connections happen only when you use them: music radio (Radio Browser API and station streams/favicons) and the Lofi YouTube player. Fonts are bundled at build time.

### Backups and restore

```bash
# Run from a checkout, or inside the container if the volume is mounted
pnpm backup --db /path/to/rainzen.db --out backups/rainzen-backup.db
```

Restore by stopping the service, replacing `rainzen.db` with the backup (remove stale `rainzen.db-wal` and `rainzen.db-shm` files first), and starting it again.

### Admin scripts

```bash
# Reset a password and revoke that user's sessions (password is read from env, never printed)
RAINZEN_DB_PATH=./data/rainzen.db RAINZEN_NEW_PASSWORD='a-new-password' pnpm reset:password <username>

# Import accounts and mixes from a wheesys/moodist SQLite database
pnpm migrate:wheesys --source /path/to/wheesys/data/users.db --target ./data/rainzen.db --dry-run
pnpm migrate:wheesys --source /path/to/wheesys/data/users.db --target ./data/rainzen.db
```

The migration script keeps existing password hashes (they are rehashed on the next login), normalises legacy volumes stored as `0–1` or `0–100`, drops unknown sound IDs, and is idempotent. Speed, pitch/rate, and random-effect settings from wheesys are not part of RainZen's mix format and are not migrated. Use `--skip-test-users` to skip usernames starting with `test`, `testuser`, or `jwt`.

## Mix format and API

A mix is stored as a versioned snapshot shared by local presets, share links, and cloud mixes:

```ts
type MixSnapshotV1 = {
  version: 1;
  sounds: Record<string, { volume: number; oscillate?: boolean }>; // volume: 0–1
};
```

Share links remain backward compatible: volume-only mixes are encoded as the legacy `{"sound-id": 0.5}` map; mixes using **Swell** (`oscillate`) use the versioned snapshot. Old `moodist-presets` local storage (v0/v1) is migrated to v2 snapshots automatically.

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Liveness check for the database. |
| `POST` | `/api/auth/register` | `{username, password}` → 201 + session cookie. |
| `POST` | `/api/auth/login` | `{username, password}` → 200 + session cookie. |
| `POST` | `/api/auth/logout` | Revoke the current session. |
| `GET` | `/api/auth/me` | Current user, or 401. |
| `GET` / `POST` | `/api/mixes` | List or create cloud mixes. |
| `GET` / `PATCH` / `DELETE` | `/api/mixes/:id` | Read, rename/replace, or delete a mix you own. |

API errors are language-neutral codes (for example `INVALID_CREDENTIALS`, `INVALID_SNAPSHOT`, `MIX_LIMIT_REACHED`) that the UI translates. State-changing requests require `Content-Type: application/json` and a same-origin `Origin` when present.

## Running online (GitHub and beyond)

- **GitHub repository + Actions**: GitHub is a good home for the code and CI. Pushes and pull requests run formatting, type checks, unit tests, the production build and the API smoke test (see `.github/workflows/ci.yml`). Version tags (`v*`) additionally trigger `.github/workflows/docker-publish.yml`, which builds, smoke-tests and publishes multi-architecture (`linux/amd64`, `linux/arm64`) images as `ghcr.io/<owner>/<repo>:<version>` and creates a GitHub Release with source archives (set the repository variable `SITE_URL` to your public URL first).
- **Full app (with accounts and cloud mixes)**: this needs a long-lived Node process and a persistent disk for `rainzen.db`. Deploy the included `Dockerfile` or the published GHCR image to any container host that supports volumes (a small VPS, Render, Railway, Fly.io, etc.). Set `SITE_URL`, mount a volume at `/app/data`, and keep only one replica unless you move SQLite to a networked database.
- **GitHub Pages**: Pages only serves static files. It can host a read-only/static showcase, but account login and cloud mix APIs will not work there. Use a container deployment for the complete RainZen experience.

## Development scripts

| Command | Purpose |
|---|---|
| `pnpm dev` | Astro dev server. |
| `pnpm build` | Prerender English/Chinese pages and build the Node server bundle + PWA. |
| `pnpm typecheck` | `astro check` (Astro + TypeScript). |
| `pnpm test` | Vitest unit tests (mix format, migrations, validation, database, i18n parity). |
| `pnpm check` | Biome lint/format check. |
| `pnpm smoke:api` | End-to-end API smoke test against `SMOKE_BASE_URL` (default `http://127.0.0.1:8080`). |
| `pnpm brand:assets` | Regenerate app icons, PWA icons, responsive hero WebP images, OG image and banner from `brand/rainzen-icon.jpg` and `brand/rainzen-hero.jpg`. |

Run the API smoke test against a running instance:

```bash
SMOKE_BASE_URL=http://127.0.0.1:8080 pnpm smoke:api
```

## Project structure

- `brand/` — RainZen source icon, hero illustration and brand visual guidelines PDF.
- `src/i18n/` — typed English and Simplified Chinese dictionaries (`en.ts`, `zh-CN.ts`).
- `src/lib/mix.ts`, `src/lib/preset-migration.ts` — unified mix snapshot, share-link compatibility, legacy preset migration.
- `src/lib/server/` — SQLite schema/queries, sessions, password hashing, rate limiting, HTTP helpers.
- `src/pages/api/` — runtime auth and mix endpoints; `src/pages/index.astro` and `src/pages/zh.astro` are prerendered.
- `src/components/hero.astro`, `src/components/about.astro`, `src/components/source.astro` — RainZen landing page sections.
- `src/components/account/`, `src/components/cloud/`, `src/components/modals/presets/` — account and cloud mix UI.
- `scripts/` — backup, password reset, wheesys migration, API smoke test, brand asset generation.

## Credits and license

RainZen (听雨) is an independent fork of [remvze/moodist](https://github.com/remvze/moodist) (MIT, Copyright (c) 2023 MAZE), with Chinese translations and the cloud-mix concept informed by [wheesys/moodist](https://github.com/wheesys/moodist). The RainZen brand name, icon, hero illustration and brand guidelines were provided by the project owner. See [NOTICE.md](NOTICE.md).

Code is licensed under the **MIT License** — see [LICENSE](LICENSE).

Some sounds are sourced from third-party providers under different licenses and are **not** covered by the MIT license alone:

- **Pixabay Content License**: https://pixabay.com/service/license-summary/
- **CC0 1.0 Universal**: https://creativecommons.org/publicdomain/zero/1.0/
