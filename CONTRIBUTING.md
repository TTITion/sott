# Contributing

Thanks for helping improve Sott (Tuned To Quiet, formerly RainZen).

## Before you start

- Use Node.js 22.12+ (Node 24 recommended) and pnpm 10.18 (`corepack enable` or `npm i -g pnpm@10.18.0`).
- Run `pnpm install`, then `pnpm dev`.
- Read the [upstream tracking section](README.md#上游跟踪) in `README.md` if your change also affects how we track upstream Moodist.

## Checks required before opening a pull request

```bash
pnpm exec biome check .   # formatting + lint (use `pnpm check:fix` to auto-fix)
pnpm typecheck            # astro check
pnpm test                 # Vitest unit tests
pnpm build                # production build (prerender + server + PWA)
```

For changes to authentication, the database, or mix endpoints, also run the API smoke test against a local build:

```bash
DATA_DIR=./data-local SITE_URL=http://127.0.0.1:4321 HOST=127.0.0.1 PORT=4321 node server.mjs > server.log 2>&1 &
SMOKE_BASE_URL=http://127.0.0.1:4321 pnpm smoke:api
```

## Adding or changing copy

- Add new English strings to `src/i18n/en.ts` and the Chinese translation to `src/i18n/zh-CN.ts`. Both dictionaries must have identical keys and placeholders; `pnpm test` enforces this.
- Use `const { t } = useT();` in React components and `t(locale, key)` in Astro files.
- Sound names live under `sounds.<sound-id>`; keep `src/data/sound-ids.ts` in sync with `src/data/sounds/*.tsx` when adding sounds.

## Visual identity

- Follow the Sott brand palette defined in `src/styles/variables/color.css` (dark Obsidian: `#080B10`, `#0F151E`, `#38BDF8`, `#F5B041`, `#F1F5F9`; light Alabaster: `#F3F5F8`, `#FFFFFF`, `#0369A1`/`#0284C7`, `#D97706`, `#0F172A`).
- Brand source images live in `brand/transparent-icon-pack/` (icons/LOGOS) and `assets/hero-art/` (hero masters). After changing them, run `pnpm brand:assets` (icons, PWA assets, OG image, README banner) and `pnpm hero:art` (responsive hero WebP exports).
- Default to the night theme; check new UI in both dark and light themes, on desktop and mobile.

## Mix format compatibility

- Never break reading of existing local presets or legacy `?share={"sound-id":0.5}` links.
- Any change to `MixSnapshotV1` validation must be reflected in `src/lib/mix.ts`, `tests/mix.test.ts`, and the migration script if old data is affected.

## Commits and license

- Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) for commit messages.
- By contributing, you agree that your contributions are licensed under the project's [MIT License](LICENSE). Third-party audio assets keep their own licenses; do not add assets you cannot redistribute.
