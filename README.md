<p align="center">
  <img src="assets/banner.jpg" alt="RainZen 听雨 — Natural Rain Sounds for Deep Sleep" width="900" />
</p>

<p align="center">
  <strong>English</strong> | <a href="README.zh-CN.md">简体中文</a>
</p>

# RainZen 听雨

Upstream projects: [remvze/moodist](https://github.com/remvze/moodist) (base project) · [wheesys/moodist](https://github.com/wheesys/moodist) (reference fork).

RainZen (听雨) is a self-hosted rain sound sanctuary and ambient mixer built around a simple promise: **clouds drift, rain falls, stillness settles in**. It pairs 84 curated nature and ambient sounds with a calm night-blue visual identity (since v0.2.0: dual-theme frosted glass UI, edgeless hero artwork, live FFT spectrum), full English and Simplified Chinese support, and an optional account-backed cloud library for your mixes. It is an independent fork built on [Moodist](https://github.com/remvze/moodist) by Maze; the RainZen brand, illustration and visual guidelines are original brand assets included in `brand/`.

> **Developers: see [docs/PROJECT.md](docs/PROJECT.md)** for the v0.2.0 architecture, design tokens, scene media/copy linkage, testing and release workflow (Chinese).

## Visual identity

The RainZen visual system follows the brand guidelines in `brand/rainzen-brand-guidelines.pdf`:

| Token | HEX | Role |
|---|---|---|
| Night Ink | `#0A1220` | Main background |
| Dusk Blue | `#16243A` | Cards, panels, surfaces |
| Zen Teal | `#407D8C` | Ripples, secondary accents |
| Zen Gold | `#EAA63F` | Primary actions, crescent, highlights |
| Moon White | `#FFF5E6` | Primary text and light edges |

Dark night mode (Obsidian) is the default theme; the Alabaster light theme is available from the theme switch. The edgeless hero artwork, app icon, PWA icons, Open Graph image and responsive WebP variants are generated with `pnpm brand:assets`: icons come from `brand/rainzen-icon.jpg` and hero art from the text-free master `assets/hero-rainzen-master.webp`.

## Features

- **84 curated ambient sounds** across 8 categories to browse in the Library and layer freely in the Mixer, plus 6 multi-element presets (Rainy Night Study, City Rain, Night Train, Temple Rain, Creek Campfire, Forest Dawn) and 8 adjustable classic scenes (4 nature, 4 everyday places).
- **Complete bilingual UI** — Simplified Chinese (`/`, the default) and English (`/en`, with `/zh` kept as a Chinese alias). Root `/` follows the browser language to `/en` when English is preferred, including every modal, tooltip, error message, and sound name.
- **Local-first presets** stored in your browser, with automatic migration from the original Moodist preset format.
- **Optional cloud mixes** — register an account to save, rename, play, and delete mixes in a small SQLite database on your own server, then pick them up on any device. Guest mode needs no account.
- **Shareable mixes** via URL, compatible with legacy Moodist `?share=` links.
- **Mixer side widgets** — breathing guide, sleep timer, flow timer, notepad and todo list (drag to reorder, swap, reset; the duplicate Pomodoro was removed). Countdown / Flowmodoro / notepad / todo / breathing modals remain in the menu.
- **Scene-linked hero media & copy (foundation)** — artwork, ambient wash, title and intro are resolved through the `scene-images.ts` / `scene-content.ts` registries and cross-fade when the preset or scene changes; per-scene assets will be added later.
- **Generators & players** — binaural beats, isochronic tones, music radio (Radio Browser), and Lofi YouTube player.
- **PWA** with offline caching for the app and sound library, plus dark/light/system themes.
- **Single-container self-hosting** — one Node process serves prerendered pages and the runtime API; data lives in a mounted SQLite volume.
- **Structured container logs** — JSON lines for HTTP access (IP, method, path, status, duration), registration/login/logout and cloud mix changes; timestamps default to `Asia/Shanghai` and can be changed with `TZ`.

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
HOST=0.0.0.0 PORT=8080 SITE_URL=http://localhost:8080 node ./server.mjs
```

The production entrypoint `server.mjs` serves the built app and writes structured JSON logs to stdout/stderr (see [Container logs](#container-logs)).

## Self-hosting with Docker

Two compose files are provided:

- [`docker-compose.example.yml`](docker-compose.example.yml) — recommended user deployment. It pulls the prebuilt multi-architecture image from GitHub Container Registry and stores SQLite in the `rainzen-data` volume.
- [`docker-compose.yml`](docker-compose.yml) — builds the image from this checkout using `Dockerfile`; use it when you want to modify the code or bake a different `SITE_URL` yourself.

### Deploy the prebuilt image

```bash
docker compose -f docker-compose.example.yml up -d
curl http://localhost:8080/api/health
```

Then open `http://localhost:8080` (or your configured `SITE_URL`). Configuration can be supplied through a `.env` file next to the compose file or exported environment variables. `RAINZEN_VERSION` (default `0.1.6`, overrides the image tag) and `RAINZEN_PORT` (default `8080`, host port mapped to container port `8080`) are host-side compose substitutions; every runtime variable in the table below can also be set in `.env`. Stop the service with `docker compose -f docker-compose.example.yml down` (add `-v` only if you also want to delete the SQLite volume).

### Prebuilt image (GitHub Container Registry)

Releases are driven by version tags. The current version is **0.1.6**:

```bash
docker pull ghcr.io/ttition/rainzen:0.1.6
docker run -d --name rainzen -p 8080:8080 \
  -e SITE_URL=http://localhost:8080 \
  -v rainzen-data:/app/data \
  ghcr.io/ttition/rainzen:0.1.6
```

Each release is a multi-architecture image for **`linux/amd64` and `linux/arm64`** (Docker automatically pulls the matching architecture, including 64-bit ARM servers, 64-bit Raspberry Pi, and Apple Silicon Docker Desktop). Pushing a tag such as `v0.1.6` runs CI on both architectures, builds and smoke-tests the image, pushes it as `ghcr.io/ttition/rainzen:<version>` (the leading `v` is dropped; `latest` is also updated), and creates a GitHub Release with generated notes and [source archives](https://github.com/TTITion/RainZen/releases). See the [container package](https://github.com/TTITion/RainZen/pkgs/container/rainzen) for published tags.

To cut a new release, bump `version` in `package.json`, commit, then tag and push:

```bash
git tag -a v0.1.6 -m "RainZen 0.1.6"
git push origin v0.1.6
```

### Build from source with Docker Compose

```bash
cp .env.example .env
# Set SITE_URL to the address your users open, e.g. https://rainzen.example.com
docker compose up -d --build
curl http://localhost:8080/api/health
```

`SITE_URL` and `PUBLIC_REPO_URL` are build args for the local build, so rebuild the image after changing them. SQLite data is stored in a named volume at `/app/data` and survives container restarts and rebuilds.

### Docker image parameters

**Container basics**

| Parameter | Default | Description |
|---|---|---|
| Image | `ghcr.io/ttition/rainzen:<version>` | Multi-architecture release tags such as `0.1.6` and `latest`, built for `linux/amd64` and `linux/arm64`. |
| Exposed port | `8080` (`PORT`) | Internal HTTP port; publish it with `-p 8080:8080` or `RAINZEN_PORT`. |
| Data volume | `/app/data` (`DATA_DIR`) | Holds `rainzen.db` plus SQLite WAL/SHM files. Persist this path and run a single replica because SQLite is local to one container. |
| Runtime user | `rainzen` (uid `1001`, gid `1001`) | The container runs as non-root; a bind-mounted host directory must be writable by uid `1001`. |
| Healthcheck | `GET /api/health` every 30s | Built-in check with a 20s start period, 5s timeout and 3 retries; `/api/health` verifies database connectivity. |
| Runtime | Node 24 Alpine + production-only dependencies | Entrypoint `node ./server.mjs` (structured JSON logs + Node standalone server); `NODE_ENV=production` is set in the image. |

**Build-time arguments** (used only when building with `Dockerfile`; already baked into GHCR images):

| Argument | Default | Description |
|---|---|---|
| `SITE_URL` | `http://localhost:8080` | Base URL embedded in prerendered HTML for canonical, hreflang and Open Graph tags. Rebuild or publish a new tag to change it. The official publish workflow reads the repository variable `SITE_URL` and falls back to `http://localhost:8080` when unset. |
| `PUBLIC_REPO_URL` | empty → upstream Moodist | Target of "View source" links, baked into static pages. Official GHCR releases set it to `https://github.com/TTITion/RainZen`. |

**Runtime environment variables**

| Variable | Default | Description |
|---|---|---|
| `SITE_URL` | unset in image; example compose: `http://localhost:8080` | Public URL used at runtime to enable automatic `Secure` cookies when it starts with `https://`, and as the expected-origin fallback for same-origin checks. It does not rewrite prerendered canonical/OG URLs (see the build argument above). |
| `TZ` | `Asia/Shanghai` | IANA timezone for container time and all structured log timestamps, such as `UTC`, `Europe/Berlin` or `America/New_York`. Invalid values fall back to `Asia/Shanghai` with a `server.timezone.invalid` warning. Set it in `.env` (`TZ=Europe/Berlin`) or as `TZ` under `environment` in Compose. |
| `LOG_LEVEL` | `info` | Minimum structured log level: `debug`, `info`, `warn` or `error`. `debug` also logs `/api/health` checks; warnings and errors are written to stderr. |
| `DATA_DIR` | `/app/data` | Directory containing the SQLite database. If changed, mount the persistent volume at the new path. |
| `RAINZEN_DB_PATH` | `$DATA_DIR/rainzen.db` | Explicit database file path override; also honoured by the admin scripts. Keep it inside the mounted volume if changed. |
| `HOST` | `0.0.0.0` | Bind address inside the container. Keep `0.0.0.0` so published ports work. |
| `PORT` | `8080` | Internal listen port; update the port mapping if changed (the healthcheck follows `PORT` automatically). |
| `ALLOW_REGISTRATION` | `true` | Enables `POST /api/auth/register`. Set to `false` (`0`, `no`, `off` also accepted) after creating accounts to close public registration; existing accounts can still log in. |
| `SESSION_TTL_DAYS` | `30` | Login session lifetime in days, clamped to 1–365. |
| `TRUST_PROXY` | `true` | Trust `X-Forwarded-For`, `X-Real-IP` and `X-Forwarded-Proto` from a reverse proxy for client IP detection, rate limiting, logs and forwarded-origin handling. Keep `true` behind a reverse proxy you control that overwrites these headers; set `false` when directly exposed (forwarded headers are then ignored and the direct socket address is used for IP logs and rate limits). |
| `COOKIE_SECURE` | derived from `SITE_URL` | Forces the session cookie `Secure` flag (`true`/`false`). Leave unset for automatic behaviour (enabled when `SITE_URL` starts with `https://`); avoid setting an empty value. |
| `BCRYPT_COST` | `12` | bcrypt cost factor from 4 to 15; invalid or out-of-range values fall back to 12 (4 under tests). Higher values slow registration/login but strengthen password hashes. |
| `MAX_MIXES_PER_USER` | `100` | Maximum number of saved cloud mixes per account, clamped to 1–1000. |
| `RATE_LIMIT_LOGIN_MAX` | `30` | Maximum failed login attempts per client IP in a rolling 10-minute window. |
| `RATE_LIMIT_LOGIN_USER_MAX` | `10` | Maximum failed login attempts per username (case-insensitive) in a rolling 10-minute window. |
| `RATE_LIMIT_REGISTER_MAX` | `10` | Maximum registration attempts per client IP per hour. |

Set a `RATE_LIMIT_*` variable to `0` (or a negative value) to disable that specific check. Admin scripts additionally read `RAINZEN_DB_PATH` and, for `reset-password`, `RAINZEN_NEW_PASSWORD`; they are never needed by the running server. `SMOKE_BASE_URL` is only used by the local smoke-test script.

For HTTPS, terminate TLS at a reverse proxy (Caddy, Nginx, Traefik) that overwrites forwarding headers, forward to container port `8080`, and keep `SITE_URL=https://…` plus `TRUST_PROXY=true`. To use a custom domain with the prebuilt image, set the repository variable `SITE_URL` before publishing a tag (or build yourself with `docker build --build-arg SITE_URL=https://…`); passing runtime `SITE_URL` alone only updates runtime cookie/origin behaviour, not the prerendered canonical/OG URLs.

### Container logs

The production server writes one JSON object per line to stdout/stderr, so logs work with `docker logs`, `docker compose logs`, and log collectors:

```bash
docker compose -f docker-compose.example.yml logs -f rainzen
# or
docker logs -f rainzen
```

Example lines:

```json
{"time":"2026-12-17T11:32:30.123+08:00","level":"info","event":"server.start","host":"0.0.0.0","port":8080,"timeZone":"Asia/Shanghai","logLevel":"info","trustProxy":true}
{"time":"2026-12-17T11:32:35.456+08:00","level":"info","event":"http.request","method":"GET","path":"/zh","status":200,"durationMs":5,"ip":"203.0.113.10","userAgent":"Mozilla/5.0 ..."}
{"time":"2026-12-17T11:32:40.789+08:00","level":"info","event":"auth.login.success","ip":"203.0.113.10","userId":1,"username":"alice"}
{"time":"2026-12-17T11:32:44.012+08:00","level":"warn","event":"auth.login.failure","ip":"203.0.113.10","reason":"INVALID_CREDENTIALS","username":"alice"}
```

| Event | Level | Key fields |
|---|---|---|
| `server.start`, `server.stop` | info | `host`, `port`, `timeZone`, `logLevel`, `trustProxy`; stop includes `signal` |
| `http.request` | info (health checks: debug) | `method`, `path`, `status`, `durationMs`, `ip`, `userAgent`; static assets are skipped and `aborted` is added if the client disconnects early |
| `http.error`, `api.error` | error | `error`; HTTP errors also include `method`, `path`, `ip` |
| `auth.register.success` | info | `userId`, `username`, `ip` |
| `auth.register.failure` | warn | `ip`, `username` (when supplied), `reason` |
| `auth.login.success` | info | `userId`, `username`, `ip` |
| `auth.login.failure` | warn | `ip`, `username` (when supplied), `reason` |
| `auth.logout`, `auth.logout.failure` | info / warn | `ip`, `userId`, `username` / `ip`, `reason` |
| `mix.create`, `mix.update`, `mix.delete` | info | `userId`, `mixId`, `ip` plus `name`, `soundCount`, `nameChanged`, `snapshotChanged` |
| `mix.unreadable`, `auth.session.*` | error | `error` and the related account or mix identifier |

- Query strings, request bodies, passwords and session tokens are never logged. IP addresses come from the direct socket or, when `TRUST_PROXY=true`, from the first `X-Forwarded-For` / `X-Real-IP` header supplied by your proxy.
- Timestamps default to `Asia/Shanghai`; change `TZ` to any IANA timezone (for example `TZ=Europe/Berlin` or `TZ=UTC`) in `.env` or Compose and restart. Invalid names fall back to `Asia/Shanghai`.
- `LOG_LEVEL=debug` adds `/api/health` access logs, which are hidden at the default `info` level so container healthchecks do not flood the log.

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

Run these from a checkout with pnpm, or inside the runtime container with `node` (the slim image has no pnpm; `DATA_DIR=/app/data` is already set there):

```bash
# Reset a password and revoke that user's sessions (password is read from env, never printed)
RAINZEN_DB_PATH=./data/rainzen.db RAINZEN_NEW_PASSWORD='a-new-password' pnpm reset:password <username>

# Import accounts and mixes from a wheesys/moodist SQLite database
pnpm migrate:wheesys --source /path/to/wheesys/data/users.db --target ./data/rainzen.db --dry-run
pnpm migrate:wheesys --source /path/to/wheesys/data/users.db --target ./data/rainzen.db
```

Inside a container started from `docker-compose.example.yml`, for example:

```bash
docker compose -f docker-compose.example.yml exec rainzen node scripts/backup-db.mjs --out /app/data/backups/rainzen-backup.db
docker compose -f docker-compose.example.yml exec -e RAINZEN_NEW_PASSWORD='a-new-password' rainzen node scripts/reset-password.mjs <username>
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
| `pnpm build` | Prerender Chinese (default) and English pages and build the Node server bundle + PWA. |
| `pnpm start:prod` | Run the built production server with structured JSON logs (after `pnpm build`). |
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
- `src/pages/api/` — runtime auth and mix endpoints; `src/pages/index.astro` (Chinese default), `src/pages/en.astro` (English) and `src/pages/zh.astro` (Chinese alias) are prerendered.
- `src/components/hero.astro`, `src/components/about.astro`, `src/components/source.astro` — RainZen landing page sections.
- `src/components/account/`, `src/components/cloud/`, `src/components/modals/presets/` — account and cloud mix UI.
- `scripts/` — backup, password reset, wheesys migration, API smoke test, brand asset generation.

## Credits and license

RainZen (听雨) is an independent fork of [remvze/moodist](https://github.com/remvze/moodist) (MIT, Copyright (c) 2023 MAZE), with Chinese translations and the cloud-mix concept informed by [wheesys/moodist](https://github.com/wheesys/moodist). The RainZen brand name, icon, hero illustration and brand guidelines were provided by the project owner. See [NOTICE.md](NOTICE.md).

Code is licensed under the **MIT License** — see [LICENSE](LICENSE).

Some sounds are sourced from third-party providers under different licenses and are **not** covered by the MIT license alone:

- **Pixabay Content License**: https://pixabay.com/service/license-summary/
- **CC0 1.0 Universal**: https://creativecommons.org/publicdomain/zero/1.0/
