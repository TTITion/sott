import { readFileSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig, fontProviders } from 'astro/config';

import react from '@astrojs/react';
import node from '@astrojs/node';
import { AstroPWAIntegration } from '@vite-pwa/astro';

/**
 * The CSS minifier keeps only the last of two equivalent prefixed/unprefixed
 * declarations in the same rule, so `-webkit-backdrop-filter` is stripped.
 * Re-add the WebKit-prefixed declaration to the emitted CSS for older Safari /
 * iOS WebKit / in-app browsers while keeping the standard property intact.
 */
function webkitBackdropFilter() {
  return {
    name: 'rainzen-webkit-backdrop-filter',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const entries = await readdir(root, {
          recursive: true,
          withFileTypes: true,
        });
        let patched = 0;

        for (const entry of entries) {
          if (!entry.isFile() || !entry.name.endsWith('.css')) continue;
          const file = join(entry.parentPath, entry.name);
          const css = await readFile(file, 'utf8');
          if (!/(?<!-webkit-)backdrop-filter\s*:/.test(css)) continue;

          const next = css.replace(
            /(?<!-webkit-)backdrop-filter\s*:\s*([^;}]+)/g,
            (match, value) => `-webkit-backdrop-filter:${value};${match}`,
          );
          if (next !== css) {
            await writeFile(file, next);
            patched += 1;
          }
        }

        logger.info(
          `added -webkit-backdrop-filter to ${patched} stylesheet(s)`,
        );
      },
    },
  };
}

const require = createRequire(import.meta.url);
const iconsLibDir = dirname(require.resolve('react-icons/lib/esm/index.js'));

function readIconRuntime() {
  const stripReactImport = source =>
    source.replace(/^import React from ["']react["'];?\s*/m, '');
  const context = stripReactImport(
    readFileSync(join(iconsLibDir, 'iconContext.js'), 'utf8'),
  );
  const base = stripReactImport(
    readFileSync(join(iconsLibDir, 'iconBase.js'), 'utf8'),
  ).replace(
    /^import \{ IconContext, DefaultContext \} from ["']\.\/iconContext["'];?\s*/m,
    '',
  );
  return `import React from 'react';\n${context}\n${base}\n`;
}

/**
 * react-icons v4 entry files (`react-icons/<pack>`) point at ESM bundles whose
 * `import { GenIcon } from '../lib'` uses an extensionless directory import:
 * Node rejects it during SSR, and the CJS fallback prevents tree-shaking (one
 * 22 MB chunk for every icon pack). Serving each pack as a virtual ESM module
 * with the tiny runtime inlined fixes both: it works in dev and build SSR and
 * only the icons actually referenced are bundled.
 */
function reactIconsEsm() {
  const runtime = readIconRuntime();
  const PREFIX = '\0rainzen-icons:';

  return {
    name: 'rainzen-react-icons-esm',
    enforce: 'pre',
    resolveId(source) {
      const pack = /^react-icons\/([a-z0-9]+)$/.exec(source);
      return pack ? `${PREFIX}${pack[1]}` : null;
    },
    load(id) {
      if (!id.startsWith(PREFIX)) return null;
      const pack = id.slice(PREFIX.length);
      const file = require.resolve(`react-icons/${pack}/index.esm.js`);
      const code = readFileSync(file, 'utf8').replace(
        /import\s*\{\s*GenIcon\s*\}\s*from\s*["']\.\.\/lib["'];?/,
        '',
      );
      return runtime + code;
    },
  };
}

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  security: {
    // Behind a TLS reverse proxy Astro's built-in origin check compares the
    // Origin header against a localhost fallback URL (SITE_URL is not part of
    // Astro's allowedDomains config, which must be known at build time) and
    // therefore rejects same-origin body-less requests such as logout or mix
    // deletion. Every mutating API route runs assertSameOrigin() from
    // src/lib/server/http.ts instead, which checks SITE_URL or the forwarded
    // host from a trusted proxy (TRUST_PROXY).
    checkOrigin: false,
  },
  devToolbar: { enabled: false },
  vite: {
    plugins: [reactIconsEsm()],
  },
  fonts: [
    {
      cssVariable: '--font-inter',
      name: 'Inter',
      provider: fontProviders.google(),
      styles: ['normal'],
      subsets: ['latin'],
      weights: [400, 500],
    },
    {
      cssVariable: '--font-inter-tight',
      name: 'Inter Tight',
      provider: fontProviders.google(),
      styles: ['normal'],
      subsets: ['latin'],
      weights: [500, 600, 700],
    },
    {
      cssVariable: '--font-jetbrains-mono',
      name: 'JetBrains Mono',
      provider: fontProviders.google(),
      styles: ['normal'],
      subsets: ['latin'],
      weights: [400, 500],
    },
    {
      cssVariable: '--font-oxanium',
      name: 'Oxanium',
      provider: fontProviders.google(),
      styles: ['normal'],
      subsets: ['latin'],
      weights: [500, 600],
    },
  ],
  integrations: [
    react(),
    webkitBackdropFilter(),
    AstroPWAIntegration({
      manifest: {
        background_color: '#080b10',
        description:
          'Sott — Tuned To Quiet. Natural soundscapes for sleep, meditation and calm.',
        lang: 'zh-CN',
        // Keep `standalone` only; never add `display_override: ['fullscreen',
        // ...]`. Chromium then launches the installed PWA in immersive
        // fullscreen, which hides the status-bar icons, paints the status /
        // navigation bar and the display-cutout area solid black, and ignores
        // `theme_color` (Chromium drops the brand color in fullscreen). In
        // standalone the status bar stays visible and follows the per-page
        // `theme-color` meta (see THEME_COLORS in src/lib/theme.ts).
        display: 'standalone',
        // PWA 默认使用暗色系列图标（白色内芯），与暗色默认主题及启动底色一致。
        icons: [
          ...[128, 192, 256, 512].map(size => ({
            sizes: `${size}x${size}`,
            src: `/assets/pwa/${size}.png`,
            type: 'image/png',
          })),
        ],
        name: 'Sott · Tuned To Quiet',
        orientation: 'any',
        scope: '/',
        short_name: 'Sott',
        start_url: '/',
        // Topbar top color (see THEME_COLORS in src/lib/theme.ts); the
        // per-page theme-color meta overrides it at runtime for light theme.
        theme_color: '#0b1017',
      },
      maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      registerType: 'prompt',
      generateSW: {
        // Precache the app shell only. The ~104 MB audio library is fetched on
        // demand and cached at runtime as individual sounds get played.
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,ico,webmanifest,json}'],
        globIgnores: [
          '**/server/**',
          '**/manifest.webmanifest',
          '**/sounds/**',
          '**/og.jpg',
        ],
        navigateFallback: null,
        runtimeCaching: [
          {
            urlPattern: /\/sounds\/.*\.(?:mp3|wav)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'rainzen-audio-v1',
              expiration: {
                maxEntries: 120,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: { statuses: [0, 200] },
              rangeRequests: true,
            },
          },
          {
            urlPattern: /\/images\/hero\/.*\.webp$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'sott-hero-art-v1',
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
});
