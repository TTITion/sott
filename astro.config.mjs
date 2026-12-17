import { defineConfig, fontProviders } from 'astro/config';

import react from '@astrojs/react';
import node from '@astrojs/node';
import { AstroPWAIntegration } from '@vite-pwa/astro';

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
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
      weights: [600, 700],
    },
    {
      cssVariable: '--font-fraunces',
      name: 'Fraunces',
      provider: fontProviders.google(),
      styles: ['normal'],
      subsets: ['latin'],
      weights: [400, 500, 600],
    },
  ],
  integrations: [
    react(),
    AstroPWAIntegration({
      manifest: {
        background_color: '#0f2a23',
        description: 'Ambient sounds for focus and calm.',
        display: 'standalone',
        icons: [
          ...[72, 128, 144, 152, 192, 256, 512].map(size => ({
            sizes: `${size}x${size}`,
            src: `/assets/pwa/${size}.png`,
            type: 'image/png',
          })),
        ],
        name: 'Stillgrove',
        orientation: 'any',
        scope: '/',
        short_name: 'Stillgrove',
        start_url: '/',
        theme_color: '#1c4a3e',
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
