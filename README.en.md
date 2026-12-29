<p align="center">
  <img src="assets/banner.jpg" alt="Sott — Tuned To Quiet" width="900" />
</p>

<p align="center">
  <a href="README.md">简体中文</a>（默认） | <strong>English</strong>
</p>

# Sott · Tuned To Quiet

> Formerly **RainZen (听雨)**. The repository has been renamed to **`TTITion/sott`** (public). Image names, environment variables, volume names, database/log files, cookies, localStorage keys and internal identifiers are now unified under **`sott`**.

Upstream projects: [remvze/moodist](https://github.com/remvze/moodist) (base project) · [wheesys/moodist](https://github.com/wheesys/moodist) (reference fork).

**Sott** (*Tuned To Quiet*) is a self-hosted ambient soundscape sanctuary and mixer built around a simple promise: **clouds drift, rain falls, stillness settles in**. It pairs 84 curated nature and ambient sounds with a calm dual-theme glass visual identity (four tabs — Overview / Mixer / Library / Tools — with full-bleed hero artwork and a live FFT spectrum), full Simplified Chinese and English support, and optional account-backed cloud presets, settings sync, and tool layouts. It is an independent fork built on [Moodist](https://github.com/remvze/moodist) by Maze; the Sott brand, illustration and transparent icon pack are original brand assets included in `brand/`.

> **Developers: see [docs/PROJECT.md](docs/PROJECT.md)** for the current architecture, design tokens, scene media/copy linkage, tools-layout API, security headers, testing and release workflow (Chinese).

## Visual identity

- **Name & tagline**: **Sott** (`ST`) comes from the Italian musical direction *sotto voce* ("quietly, lowering the voice"), a quiet metaphor for turning down the noise of digital life. The Chinese name **素听** ("pure listening") drops ornate traditional phrasing to match the minimal interface, and **Tuned To Quiet** frames ambient soundscapes as careful tuning.
- **Mark & lockup**: The icon is a **symmetric diamond of 5 vertical rounded bars** with no skeuomorphic gloss or complex gradients so it stays crisp from `16×16` favicons to large artwork. Opposing splits on the flanking bars suggest falling rain and acoustic rhythm; the split centre bar holds a warm amber focal dot that echoes the centre dot inside the Hero play capsule. The topbar renders the **B1 lockup** (`48px` inline dual-theme SVG + `8px` gap + stacked `Oxanium` wordmark **`Sott`** / **`Tuned To Quiet`** with an amber **`o`**).
- **Motion & typography**: The spectrum stays completely still when idle and reacts to live Web Audio FFT energy with natural spring-gravity return while playing. Floating bars and capsules use `backdrop-filter` frosted glass with subtle ambient glow (in-page cards use lightweight translucent glass without blur). `Oxanium` is self-hosted for the wordmark, `Inter` / system CJK sans for UI copy, and `JetBrains Mono` for tabular numerals.

Core brand palette (Obsidian dark / Alabaster light):

| Role | Obsidian Dark | Alabaster Light | Usage |
|---|---|---|---|
| Background | `#080B10` | `#F3F5F8` | Main page background |
| Surface | `#0F151E` | `#FFFFFF` | Cards, topbar and capsules |
| Brand Cyan (`--brand-cyan` / `--color-accent`) | `#38BDF8` | `#0369A1` (mark `#0284C7`) | Rain bars, active states and accents |
| Core Structure (`--brand-core`) | `#F1F5F9` | `#0F172A` | Centre bar and primary headings |
| Focal Amber (`--brand-amber` / `--color-amber`) | `#F5B041` | `#D97706` | Focal dot, letter `o`, primary/save semantics |

Obsidian dark mode is the default theme; Alabaster light and system modes remain available. Transparent icons live in `brand/transparent-icon-pack/`: the browser tab icon (ICO/PNG/SVG), **PWA manifest icons (`/assets/pwa/*.png`)**, and **Apple Touch icon (`#080b10` dark canvas, 180px)** all default to the **dark-theme mark** (white inner strokes). `pnpm brand:assets` syncs icons into `public/` and regenerates the OG image and banner; `pnpm hero:art` exports `public/images/hero/<skin>/<key>-{960,1440}.webp` from the sixteen masters in `assets/hero-art/`. The UI also provides an artwork style switch (manga / 3D clay diorama, default `manga`) and keeps the browser/PWA `theme-color` aligned with the topbar.

## Features

- **84 curated ambient sounds** across 8 categories to browse in the Library and layer freely in the Mixer, plus 6 multi-element presets (Rainy Night Study, City Rain, Night Train, Temple Rain, Creek Campfire, Forest Dawn) and 8 adjustable classic scenes (4 nature, 4 everyday places).
- **Complete bilingual UI** — Simplified Chinese (`/`, the default) and English (`/en`, with `/zh` kept as a Chinese alias). Root `/` follows the browser language to `/en` when English is preferred, including every modal, tooltip, error message, and sound name.
- **Local-first presets** stored in your browser, with automatic migration from the original Moodist preset format.
- **Optional cloud mixes** — register an account to save, rename, play, and delete mixes in a small SQLite database on your own server, then pick them up on any device. Guest mode needs no account.
- **Shareable mixes** via URL, compatible with legacy Moodist `?share=` links.
- **Hero play capsule & live spectrum** — a card-glass play capsule (inset 21-dot raindrop spectrum slot, fixed-width label column and round play/pause key) built from the same surface, tile and control tokens as the scene/tool cards. The capsule and slot keep one identical size in idle and playing states with all 21 dots always drawn; while playing, dots hop on real FFT energy under spring-gravity and settle back to the centre line when paused, staying static and frame-free when idle or under reduced motion. The mixer keeps only tracks; every tool card now lives in the Tools tab.
- **Tools tab** — a fourth top tab collects nine calm tools as cards (sleep timer, countdown, notepad, todo, 4-7-8 breathing guide with a tap-to-toggle circle and per-second countdown, binaural beats, isochronic tones, Lofi player, music radio) in one ungrouped three-column grid; any card can be dragged anywhere (on touch screens the drag handle is enlarged and holding near a viewport edge auto-scrolls the list), removed and re-added freely; guests persist locally and signed-in accounts sync through `GET/PUT /api/tools-layout`. Tool actions, the radio play key, sliders and checkboxes use the shared glass + sky-accent language (no gold), with solid accent while running. The main menu is trimmed to language/theme, presets/shuffle/share, and settings/shortcuts/about.
- **Overview “My presets”** — switch between Quick scenes and My presets next to the scenes; guests see local presets, signed-in users also see cloud presets. Save-preset buttons sit next to mixer Add track / Clear and Restore scene.
- **Scene-linked hero media & copy** — artwork, ambient wash, title and intro are resolved through the `scene-images.ts` / `scene-content.ts` registries and cross-fade when the preset or scene changes. The empty mix, classic scenes and an untouched default preset use the default artwork with “Clouds drift, rain falls, stillness settles in”; the six quick scenes each have their own artwork and short title; custom mixes and saved schemes use the custom artwork with “Mix Your Way, Listen at Ease”. Sixteen masters (manga / clay × eight themes) are exported at 960w and 1440w and only the active skin is fetched first.
- **PWA** — installable with an app-shell precache (~1.40 MB, 78 entries); the ~104 MB sound library and hero WebP artwork are fetched on demand and cached at runtime. Dark/light/system themes, with the theme color synced to the address bar and installed-app status bar.
- **Single-container self-hosting** — one Node process serves prerendered pages and the runtime API; data lives in a mounted SQLite volume.
- **Readable logs with automatic rotation** — HTTP access (IP, method, path, status, duration), registration/login/logout and cloud mix changes are written as human-readable single lines (`LOG_FORMAT=pretty`; set `json` for log collectors). In Docker they are also stored in the mounted `sott-logs` volume at `/app/logs/sott.log` and rotated by `LOG_MAX_SIZE` (per-file rotation size) and `LOG_MAX_TOTAL_SIZE` (total size cap, oldest archives removed first); timestamps default to `Asia/Shanghai` and can be changed with `TZ`.

## Quick start (local development)

Requirements: **Node.js ≥ 22.12** (Node 24 recommended) and **pnpm 10.18**.

```bash
pnpm install
pnpm dev
```

Open http://localhost:4321. The database is created automatically at `data/sott.db`.

Production build:

```bash
pnpm build
HOST=0.0.0.0 PORT=8080 SITE_URL=http://localhost:8080 node ./server.mjs
```

The production entrypoint `server.mjs` serves the built app and writes readable logs to stdout/stderr; when `LOG_DIR` is set it also writes size-rotated log files, and `LOG_FORMAT=json` switches to JSON lines (see [Container logs](#container-logs)).

## Self-hosting with Docker

Two compose files are provided:

- [`docker-compose.example.yml`](docker-compose.example.yml) — recommended user deployment. It pulls the prebuilt multi-architecture image from GitHub Container Registry and stores SQLite and logs in the `sott-data` and `sott-logs` volumes.
- [`docker-compose.yml`](docker-compose.yml) — builds the image from this checkout using `Dockerfile`; use it when you want to modify the code or bake a different `SITE_URL` yourself.

### Deploy the prebuilt image

```bash
docker compose -f docker-compose.example.yml up -d
curl http://localhost:8080/api/health
```

Then open `http://localhost:8080` (or your configured `SITE_URL`). Configuration can be supplied through a `.env` file next to the compose file or exported environment variables. `SOTT_VERSION` (default `0.4.0`, overrides the image tag) and `SOTT_PORT` (default `8080`, host port mapped to container port `8080`) are host-side compose substitutions; every runtime variable in the table below can also be set in `.env`. Stop the service with `docker compose -f docker-compose.example.yml down` (add `-v` only if you also want to delete the SQLite and log volumes).

### Prebuilt image (GitHub Container Registry)

Releases are driven by version tags. The current version is **0.4.0**:

```bash
docker pull ghcr.io/ttition/sott:0.4.0
docker run -d --name sott -p 8080:8080 \
  -e SITE_URL=http://localhost:8080 \
  -v sott-data:/app/data \
  -v sott-logs:/app/logs \
  ghcr.io/ttition/sott:0.4.0
```

Each release is a multi-architecture image for **`linux/amd64` and `linux/arm64`** (Docker automatically pulls the matching architecture, including 64-bit ARM servers, 64-bit Raspberry Pi, and Apple Silicon Docker Desktop). Pushing a tag such as `v0.4.0` runs CI on both architectures, builds and smoke-tests the image, pushes it as `ghcr.io/ttition/sott:<version>` (the leading `v` is dropped; `latest` is also updated), and creates a GitHub Release with generated notes and [source archives](https://github.com/TTITion/sott/releases). See the [container package](https://github.com/TTITion/sott/pkgs/container/sott) for published tags.

To cut a new release, bump `version` in `package.json`, commit, then tag and push:

```bash
git tag -a v0.4.0 -m "Sott 0.4.0"
git push origin v0.4.0
```

### Build from source with Docker Compose

```bash
cp .env.example .env
# Set SITE_URL to the address your users open, e.g. https://sott.example.com
docker compose up -d --build
curl http://localhost:8080/api/health
```

`SITE_URL` and `PUBLIC_REPO_URL` are build args for the local build, so rebuild the image after changing them. SQLite data is stored in the `sott-data` volume at `/app/data` and log files in the `sott-logs` volume at `/app/logs`; both survive container restarts and rebuilds.

### Docker image parameters

**Container basics**

| Parameter | Default | Description |
|---|---|---|
| Image | `ghcr.io/ttition/sott:<version>` | Multi-architecture release tags such as `0.4.0` and `latest`, built for `linux/amd64` and `linux/arm64`. |
| Exposed port | `8080` (`PORT`) | Internal HTTP port; publish it with `-p 8080:8080` or `SOTT_PORT`. |
| Data volume | `/app/data` (`DATA_DIR`) | Holds `sott.db` plus SQLite WAL/SHM files. Persist this path and run a single replica because SQLite is local to one container. |
| Log volume | `/app/logs` (`LOG_DIR`) | Holds the active `sott.log` and rotated archives `sott-<UTC timestamp>.log`; the example compose file mounts the `sott-logs` volume and rotation follows `LOG_MAX_SIZE` / `LOG_MAX_TOTAL_SIZE`. |
| Runtime user | `sott` (uid `1001`, gid `1001`) | The container runs as non-root; a bind-mounted host directory must be writable by uid `1001`. |
| Healthcheck | `GET /api/health` every 30s | Built-in check with a 20s start period, 5s timeout and 3 retries; `/api/health` verifies database connectivity. |
| Runtime | Node 24 Alpine + production-only dependencies | Entrypoint `node ./server.mjs` (readable or JSON logs + rotated file logging + Node standalone server); `NODE_ENV=production` is set in the image. |

**Build-time arguments** (used only when building with `Dockerfile`; already baked into GHCR images):

| Argument | Default | Description |
|---|---|---|
| `SITE_URL` | `http://localhost:8080` | Base URL embedded in prerendered HTML for canonical, hreflang and Open Graph tags. Rebuild or publish a new tag to change it. The official publish workflow reads the repository variable `SITE_URL` and falls back to `http://localhost:8080` when unset. |
| `PUBLIC_REPO_URL` | empty → upstream Moodist | Target of "View source" links, baked into static pages. Official GHCR releases set it to `https://github.com/TTITion/sott`. |

**Runtime environment variables**

| Variable | Default | Description |
|---|---|---|
| `SITE_URL` | unset in image; example compose: `http://localhost:8080` | Public URL used at runtime: when it starts with `https://` it enables `Secure` cookies and HSTS, and it is the expected origin for same-origin checks (preferred over forwarded headers). Set it to your public `https://` URL when serving through an HTTPS reverse proxy. It does not rewrite prerendered canonical/OG URLs (see the build argument above). |
| `TZ` | `Asia/Shanghai` | IANA timezone for container time and all log timestamps, such as `UTC`, `Europe/Berlin` or `America/New_York`. Invalid values fall back to `Asia/Shanghai` with a `server.timezone.invalid` warning. Set it in `.env` (`TZ=Europe/Berlin`) or as `TZ` under `environment` in Compose. |
| `LOG_LEVEL` | `info` | Minimum log level: `debug`, `info`, `warn` or `error`. `debug` also logs `/api/health` checks; warnings and errors go to stderr on the terminal. |
| `LOG_FORMAT` | `pretty` | Log format: `pretty` writes human-readable single lines (`time [TAG] LEVEL message`, colored when stdout is a terminal or `LOG_COLOR=always`); `json` writes one JSON object per line for log collectors. |
| `LOG_COLOR` | `always` in Docker/compose; `auto` otherwise | ANSI colors for `pretty`: `auto` (only TTYs without `NO_COLOR`), `always` (also when piped, so `docker logs -f` renders colors) or `never`. Files written to `LOG_DIR` never contain ANSI codes. |
| `LOG_DIR` | `/app/logs` in the image and compose; unset = no files | Directory for rotated log files. Compose mounts the `sott-logs` volume at `/app/logs`; leave empty to log to stdout/stderr only. If the directory is not writable the server falls back to stdout/stderr only. |
| `LOG_MAX_SIZE` | `10m` | Per-file rotation size: once the next line would push `sott.log` past this size it is renamed to `sott-<UTC timestamp>.log` and a fresh file is started. Accepts byte counts or `512k`, `10m`, `1g` (1k = 1024 bytes). |
| `LOG_MAX_TOTAL_SIZE` | `50m` | Total size cap for every log file in `LOG_DIR` (active file plus rotated archives); the oldest archives are deleted first. Values below `LOG_MAX_SIZE` are treated as `LOG_MAX_SIZE`. |
| `DATA_DIR` | `/app/data` | Directory containing the SQLite database. If changed, mount the persistent volume at the new path. |
| `SOTT_DB_PATH` | `$DATA_DIR/sott.db` | Explicit database file path override; also honoured by the admin scripts. Keep it inside the mounted volume if changed. |
| `HOST` | `0.0.0.0` | Bind address inside the container. Keep `0.0.0.0` so published ports work. |
| `PORT` | `8080` | Internal listen port; update the port mapping if changed (the healthcheck follows `PORT` automatically). |
| `ALLOW_REGISTRATION` | `true` | Enables `POST /api/auth/register`. Set to `false` (`0`, `no`, `off` also accepted) after creating accounts to close public registration; existing accounts can still log in. |
| `SESSION_TTL_DAYS` | `30` | Login session lifetime in days, clamped to 1–365. |
| `TRUST_PROXY` | `false` | Trust `X-Forwarded-For`, `X-Real-IP`, `X-Forwarded-Host` and `X-Forwarded-Proto` from a reverse proxy for client IP detection, rate limiting, logs, same-origin checks and HSTS detection. Defaults to `false`: on directly exposed instances all forwarded headers are ignored and the direct socket address is used for IP logs and rate limits. Set to `true` only behind a reverse proxy you control that sets or overwrites these headers; when enabled, the client IP is the **last** `X-Forwarded-For` entry (the one appended by your proxy, falling back to `X-Real-IP`) and earlier client-supplied entries are never trusted. |
| `COOKIE_SECURE` | derived from `SITE_URL` | Forces the session cookie `Secure` flag (`true`/`false`). Leave unset for automatic behaviour (enabled when `SITE_URL` starts with `https://`); avoid setting an empty value. |
| `BCRYPT_COST` | `12` | bcrypt cost factor from 4 to 15; invalid or out-of-range values fall back to 12 (4 under tests). Higher values slow registration/login but strengthen password hashes. |
| `MAX_MIXES_PER_USER` | `100` | Maximum number of saved cloud mixes per account, clamped to 1–1000. |
| `RATE_LIMIT_LOGIN_MAX` | `30` | Maximum failed login attempts per client IP in a rolling 10-minute window. |
| `RATE_LIMIT_LOGIN_USER_MAX` | `10` | Maximum failed login attempts per username (case-insensitive) in a rolling 10-minute window. |
| `RATE_LIMIT_REGISTER_MAX` | `10` | Maximum registration attempts per client IP per hour. |

Set a `RATE_LIMIT_*` variable to `0` (or a negative value) to disable that specific check. Admin scripts additionally read `SOTT_DB_PATH` and, for `reset-password`, `SOTT_NEW_PASSWORD`; they are never needed by the running server. `SMOKE_BASE_URL` is only used by the local smoke-test script.

For HTTPS, terminate TLS at a reverse proxy (Caddy, Nginx, Traefik), forward to container port `8080`, and set `SITE_URL=https://…` plus `TRUST_PROXY=true`. The proxy must set or overwrite `X-Forwarded-For` (for example Nginx `$proxy_add_x_forwarded_for`, which appends the real client address; Caddy does this by default), `X-Forwarded-Host` and `X-Forwarded-Proto: https`. The app reads the last `X-Forwarded-For` entry as the client IP for rate limiting and logs. HTTPS deployments (`SITE_URL=https://…`, `COOKIE_SECURE=true` or a trusted proxy sending `X-Forwarded-Proto: https`) receive `Strict-Transport-Security: max-age=15552000` and `Secure` session cookies; plain HTTP deployments do not send HSTS. Every response carries `Permissions-Policy: camera=(), microphone=(), geolocation=()`. To use a custom domain with the prebuilt image, set the repository variable `SITE_URL` before publishing a tag (or build yourself with `docker build --build-arg SITE_URL=https://…`); passing runtime `SITE_URL` alone only updates runtime cookie/HSTS/origin behaviour, not the prerendered canonical/OG URLs.

### Container logs

By default logs are written as **human-readable single lines** to stdout/stderr (so `docker logs` and `docker compose logs` are easy to read) and, in the Docker image and compose files, also to `/app/logs/sott.log` inside the mounted `sott-logs` volume:

```bash
docker compose -f docker-compose.example.yml logs -f sott
# or read the persisted file directly (older content moves to /app/logs/sott-<UTC timestamp>.log)
docker compose -f docker-compose.example.yml exec sott tail -f /app/logs/sott.log
```

Example lines:

```text
2026-12-20 09:52:47.120 [SERVER  ] INFO   listening on http://0.0.0.0:8080 · timezone Asia/Shanghai · level info · trust proxy off · logFormat=pretty logFile=/app/logs/sott.log
2026-12-20 09:52:49.398 [HTTP    ] INFO   GET /zh 200 · 4ms · 203.0.113.10 · Chrome 159 / Windows
2026-12-20 09:52:52.789 [AUTH    ] INFO   auth.login.success · ip=203.0.113.10 userId=1 username=alice
2026-12-20 09:52:54.012 [AUTH    ] WARN   auth.login.failure · ip=203.0.113.10 reason=INVALID_CREDENTIALS username=alice
2026-12-20 09:52:59.345 [API     ] ERROR  api.error · error="Error: boom"
```

- Each line reads `date time [TAG] LEVEL message`: `[TAG]` is the event category (`[HTTP    ]`, `[SERVER  ]`, `[AUTH    ]`, `[MIX     ]`, `[TOOLS   ]`, `[SETTINGS]`, `[API     ]`); levels are `INFO`, `WARN`, `ERROR` or `DEBUG` (warnings/errors go to stderr). Access logs show `METHOD path status · duration · client IP · browser major / OS` — the User-Agent is condensed for console readability (e.g. `Edge 159 / Android`, `curl 8`) while `LOG_FORMAT=json` and the JSON fields keep the raw value. Other events are `event · key=value` pairs (values containing spaces are quoted). Colors (green 2xx/3xx, yellow 4xx/WARN, red 5xx/ERROR, colored tags) are enabled on TTYs, or always with `LOG_COLOR=always` (the Docker image default, so `docker logs -f` stays colored); the log file always gets the same lines without ANSI codes.
- **Rotation and size limits**: the active file in `LOG_DIR` is `sott.log`; when the next line would push it past `LOG_MAX_SIZE` (default `10m`, rotation size) it is renamed to `sott-<UTC timestamp>.log` and a fresh `sott.log` is opened. The active file plus all archives never exceed `LOG_MAX_TOTAL_SIZE` (default `50m`, total size cap); the oldest archives are deleted first. Both can be set in `.env` or compose `environment` (for example `LOG_MAX_SIZE=5m`, `LOG_MAX_TOTAL_SIZE=30m`) and accept `512k`, `10m`, `1g` or plain byte counts (1k = 1024 bytes). A `LOG_MAX_TOTAL_SIZE` below `LOG_MAX_SIZE` is treated as `LOG_MAX_SIZE` (active file only).
- **JSON mode**: set `LOG_FORMAT=json` for log collectors; stdout/stderr and the log file switch to one JSON object per line (fields as listed in the table below), for example:
  ```json
  {"time":"2026-12-17T11:32:35.456+08:00","level":"info","event":"http.request","method":"GET","path":"/zh","status":200,"durationMs":5,"ip":"203.0.113.10","userAgent":"Mozilla/5.0 ..."}
  ```
  Outside Docker, log files are written only when `LOG_DIR` is set; leave `LOG_DIR` unset or empty for stdout/stderr only. If the directory is not writable or a write fails, the server keeps running, prints one notice to stderr and continues on stdout/stderr only.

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

- Query strings, request bodies, passwords and session tokens are never logged. IP addresses come from the direct socket or, when `TRUST_PROXY=true`, from the last `X-Forwarded-For` entry appended by your proxy (falling back to `X-Real-IP`).
- Timestamps default to `Asia/Shanghai`; change `TZ` to any IANA timezone (for example `TZ=Europe/Berlin` or `TZ=UTC`) in `.env` or Compose and restart. Invalid names fall back to `Asia/Shanghai`.
- `LOG_LEVEL=debug` adds `/api/health` access logs, which are hidden at the default `info` level so container healthchecks do not flood the log.

## Accounts, privacy and data

- **Guest mode**: selecting sounds, favorites, local presets, theme, notes, and todos stay in your browser's local storage. No account is required and no data is sent to the server.
- **Optional account**: only a username, a bcrypt password hash, saved mixes (`{version: 1, sounds: {…}}`), and session records are stored in your self-hosted SQLite database. No email address is collected and there is no password-recovery flow.
- Sessions use a random token in an `HttpOnly`, `SameSite=Lax` cookie (`sott_session`); HTTPS deployments (`SITE_URL=https://…` or `COOKIE_SECURE=true`) add `Secure` and send `Strict-Transport-Security`. The database stores only the token's SHA-256 hash. Logging out revokes the session.
- External connections happen only when you use them: music radio (Radio Browser API and station streams/favicons) and the Lofi YouTube player. Fonts are bundled at build time.

### Backups and restore

```bash
# Run from a checkout, or inside the container if the volume is mounted
pnpm backup --db /path/to/sott.db --out backups/sott-backup.db
```

Restore by stopping the service, replacing `sott.db` with the backup (remove stale `sott.db-wal` and `sott.db-shm` files first), and starting it again.

### Admin scripts

Run these from a checkout with pnpm, or inside the runtime container with `node` (the slim image has no pnpm; `DATA_DIR=/app/data` is already set there):

```bash
# Reset a password and revoke that user's sessions (password is read from env, never printed)
SOTT_DB_PATH=./data/sott.db SOTT_NEW_PASSWORD='a-new-password' pnpm reset:password <username>

# Import accounts and mixes from a wheesys/moodist SQLite database
pnpm migrate:wheesys --source /path/to/wheesys/data/users.db --target ./data/sott.db --dry-run
pnpm migrate:wheesys --source /path/to/wheesys/data/users.db --target ./data/sott.db
```

Inside a container started from `docker-compose.example.yml`, for example:

```bash
docker compose -f docker-compose.example.yml exec sott node scripts/backup-db.mjs --out /app/data/backups/sott-backup.db
docker compose -f docker-compose.example.yml exec -e SOTT_NEW_PASSWORD='a-new-password' sott node scripts/reset-password.mjs <username>
```

The migration script keeps existing password hashes (they are rehashed on the next login), normalises legacy volumes stored as `0–1` or `0–100`, drops unknown sound IDs, and is idempotent. Fresh target databases are stamped with `user_version = 1` so the first server start applies migration v2 (tool-layout table) and v3 (cloud settings table); databases already at a newer version are left untouched. Speed, pitch/rate, and random-effect settings from wheesys are not part of Sott's mix format and are not migrated. Use `--skip-test-users` to skip usernames starting with `test`, `testuser`, or `jwt`.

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
| `GET` / `PUT` | `/api/tools-layout` | Read or save the account's tool-card layout (`{ layout: string[] }`, ordered list of the nine tool IDs; an empty array is allowed). |
| `GET` / `PUT` | `/api/settings` | Read or save the account's synced settings (`{ settings: { globalVolume, alarmVolume, artStyle, language, theme } }`; `GET` returns `settings: null` until saved, `PUT` requires login and a same-origin request). |

API errors are language-neutral codes (for example `INVALID_CREDENTIALS`, `INVALID_SNAPSHOT`, `MIX_LIMIT_REACHED`) that the UI translates. State-changing requests require `Content-Type: application/json` and, when an `Origin` header is present, a same-origin match (the expected origin is `SITE_URL`, or the forwarded `X-Forwarded-Host`/`X-Forwarded-Proto` when `SITE_URL` is unset and `TRUST_PROXY=true`). JSON bodies are capped at 64 KB; oversized payloads — including chunked uploads without `Content-Length` — return `413 PAYLOAD_TOO_LARGE`.

## Running online (GitHub and beyond)

- **GitHub repository + Actions**: GitHub is a good home for the code and CI. Pushes and pull requests run formatting, type checks, unit tests, the production build and the API smoke test (see `.github/workflows/ci.yml`). Version tags (`v*`) additionally trigger `.github/workflows/docker-publish.yml`, which builds, smoke-tests and publishes multi-architecture (`linux/amd64`, `linux/arm64`) images as `ghcr.io/<owner>/<repo>:<version>` and creates a GitHub Release with source archives (set the repository variable `SITE_URL` to your public URL first).
- **Full app (with accounts and cloud mixes)**: this needs a long-lived Node process and a persistent disk for `sott.db`. Deploy the included `Dockerfile` or the published GHCR image to any container host that supports volumes (a small VPS, Render, Railway, Fly.io, etc.). Set `SITE_URL`, mount a volume at `/app/data`, and keep only one replica unless you move SQLite to a networked database.
- **GitHub Pages**: Pages only serves static files. It can host a read-only/static showcase, but account login and cloud mix APIs will not work there. Use a container deployment for the complete Sott experience.

## Development scripts

| Command | Purpose |
|---|---|
| `pnpm dev` | Astro dev server. |
| `pnpm build` | Prerender Chinese (default) and English pages and build the Node server bundle + PWA. |
| `pnpm start:prod` | Run the built production server with readable logs and a rotated log file when `LOG_DIR` is set (after `pnpm build`). |
| `pnpm typecheck` | `astro check` (Astro + TypeScript). |
| `pnpm test` | Vitest unit tests (mix format, migrations, validation, database, rate limiting, HTTP security, i18n parity). |
| `pnpm check` | Biome lint/format check. |
| `pnpm smoke:api` | End-to-end API smoke test against `SMOKE_BASE_URL` (default `http://127.0.0.1:8080`). |
| `pnpm brand:assets` | Sync the transparent icon pack (`brand/transparent-icon-pack/`) into `public/`, build the Apple Touch icon, and regenerate the OG image and README banner from `assets/hero-art/manga-default.webp`. |
| `pnpm hero:art` | Export the 16:9 hero masters (`assets/hero-art/`) into responsive WebP files under `public/images/hero/<skin>/`. |

Run the API smoke test against a running instance:

```bash
SMOKE_BASE_URL=http://127.0.0.1:8080 pnpm smoke:api
```

## Project structure

- `brand/transparent-icon-pack/` — transparent icon source pack (light/dark ICO, PNG and SVG logos); `assets/hero-art/` — sixteen 16:9 hero masters (manga / clay × eight themes).
- `src/i18n/` — typed English and Simplified Chinese dictionaries (`en.ts`, `zh-CN.ts`).
- `src/lib/mix.ts`, `src/lib/preset-migration.ts`, `src/lib/settings-sync.ts` — unified mix snapshot, share-link compatibility, legacy preset migration and synced-settings validation.
- `src/lib/server/` — SQLite schema/migrations (v1–v3), sessions, password hashing, rate limiting, HTTP helpers and logging.
- `src/pages/api/` — auth, mix, tools-layout and settings endpoints; `src/pages/index.astro` (Chinese default), `src/pages/en.astro` (English) and `src/pages/zh.astro` (Chinese alias) are prerendered.
- `src/components/` — `topbar/`, `hero/`, `scenes/`, `mixer/`, `library/`, `tools/`, `player/`, `account/`, `cloud/`, `toolbar/`, `modals/` and other UI; `src/styles/` holds the dual-theme tokens and base styles.
- `tests/` — Vitest unit tests (13 files covering mixes, migration, auth/rate limits, HTTP security, settings sync, logging, hardening boundaries and i18n parity); `docs/PROJECT.md` — full development and deployment notes (Chinese).
- `scripts/` — backup, password reset, wheesys migration, API smoke test, brand and responsive hero asset generation.

## Upstream tracking

- Base project: `remvze/moodist` v3.1.1, commit `11c0be2200116a3635880d600fd6953899cc51a3` (2026-09-27)
- Reference-only fork: `wheesys/moodist`, commit `a9c38cf529fcd8af88ee180663788cd3d089a578` (2025-11-19); not tracked as a branch
- Sott-specific (formerly RainZen) work (brand identity, bilingual UI, accounts, cloud mixes, deployment) is applied as normal commits on top of the v3.1.1 baseline. The Sott visual identity replaces the upstream demo imagery and earlier brand assets.

### Staying in sync

```bash
git remote add upstream https://github.com/remvze/moodist.git   # once
git fetch upstream
git log --oneline ..upstream/main                               # review new upstream work
git merge upstream/main                                         # or rebase a feature branch
```

Upstream changes that touch UI copy will usually conflict with our i18n extraction. Resolve by keeping the `t('…')` calls and adding the new English keys to both `src/i18n/en.ts` and `src/i18n/zh-CN.ts`; `pnpm test` fails when the dictionaries drift apart. New sound IDs must be added to `src/data/sound-ids.ts` and to both dictionaries (a unit test checks the catalogs stay aligned).

## Credits and license

### Upstream and attribution

Sott (formerly RainZen / 听雨) is an independent fork of [remvze/moodist](https://github.com/remvze/moodist) v3.1.1 (commit `11c0be2200116a3635880d600fd6953899cc51a3`, MIT License, Copyright (c) 2023 MAZE). The Chinese copy and the cloud-mix concept were informed by [wheesys/moodist](https://github.com/wheesys/moodist) (commit `a9c38cf529fcd8af88ee180663788cd3d089a578`, also MIT); no source files, database contents or credentials from that fork are included in this repository — its translation strings and data conventions were used as reference and the cloud feature was reimplemented.

The bilingual UI implementation, unified mix snapshot format, authentication and persistence backend, deployment files and scripts in this repository are original contributions by Sott contributors.

### Brand assets

The Sott (Tuned To Quiet, formerly RainZen) name, B1 lockup, app icon and hero illustrations (source masters in `assets/hero-art/`, icon pack in `brand/transparent-icon-pack/`) were provided by the project owner and are not part of upstream Moodist. The brand uses the Obsidian dark / Alabaster light palette: obsidian night, dusk blue, sky cyan, warm amber and moon white. Upstream Moodist demo images and Stillgrove brand graphics were removed when the new visual identity was applied.

### Third-party assets and licenses

- Sound files under `public/sounds/` originate from the upstream Moodist project and remain subject to their own licenses, including the **Pixabay Content License** (https://pixabay.com/service/license-summary/) and **CC0 1.0 Universal** (https://creativecommons.org/publicdomain/zero/1.0/). The MIT License does not override those terms.
- Frontend and backend dependencies are distributed under their respective licenses as listed in `pnpm-lock.yaml`.

Code is licensed under the **MIT License** — see [LICENSE](LICENSE).

Sott is not affiliated with or endorsed by the Moodist maintainers.
