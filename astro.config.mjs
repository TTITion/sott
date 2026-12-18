import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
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

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  devToolbar: { enabled: false },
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
  ],
  integrations: [
    react(),
    webkitBackdropFilter(),
    AstroPWAIntegration({
      manifest: {
        background_color: '#080b10',
        description: 'Natural rain sounds for sleep, meditation and calm.',
        lang: 'zh-CN',
        display: 'standalone',
        icons: [
          ...[72, 128, 144, 152, 192, 256, 512].map(size => ({
            sizes: `${size}x${size}`,
            src: `/assets/pwa/${size}.png`,
            type: 'image/png',
          })),
        ],
        name: 'RainZen · 听雨',
        orientation: 'any',
        scope: '/',
        short_name: 'RainZen',
        start_url: '/',
        theme_color: '#080b10',
      },
      maximumFileSizeToCacheInBytes: Number.MAX_SAFE_INTEGER,
      registerType: 'prompt',
      generateSW: {
        globPatterns: ['**/*'],
        globIgnores: ['**/server/**', '**/manifest.webmanifest'],
        navigateFallback: null,
      },
    }),
  ],
});
