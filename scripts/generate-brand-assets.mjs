import { copyFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

const root = process.cwd();
const packDir = path.join(root, 'brand/transparent-icon-pack');
// New default hero artwork (manga skin) — also the source for OG/banner.
// Responsive hero art is exported separately by scripts/generate-hero-art.mjs.
const heroSource = path.join(root, 'assets/hero-art/manga-default.webp');

await mkdir(path.join(root, 'public/brand'), { recursive: true });
await mkdir(path.join(root, 'public/images'), { recursive: true });
await mkdir(path.join(root, 'public/assets/pwa'), { recursive: true });
await mkdir(path.join(root, 'assets'), { recursive: true });

/**
 * Transparent icon pack (source of truth: brand/transparent-icon-pack).
 * Browser tab icons (ICO/PNG), the media-session artwork and the topbar dark
 * logo use the dark-theme mark (white inner strokes); the topbar LOGO swaps
 * between the dark and light SVG lockups with the active theme.
 */
const iconCopies = [
  ['favicon.ico', 'public/favicon.ico'],
  ['favicon-16x16.png', 'public/favicon-16x16.png'],
  ['favicon-32x32.png', 'public/favicon-32x32.png'],
  ['favicon-48x48.png', 'public/favicon-48x48.png'],
  ['icon-512x512.png', 'public/brand/icon-512.png'],
  ['rainzen_logo_dark.svg', 'public/brand/rainzen-logo-dark.svg'],
  ['rainzen_logo_light.svg', 'public/brand/rainzen-logo-light.svg'],
];

for (const [from, to] of iconCopies) {
  await copyFile(path.join(packDir, from), path.join(root, to));
}

/**
 * PWA icons use the light-theme mark (navy inner strokes) even though the web
 * app still defaults to the dark theme: the browser / launcher composites the
 * transparent manifest icon onto a light tile, where the dark-theme mark's
 * white inner strokes would disappear. The pack ships light PNGs at 192 and
 * 512; 128 and 256 are downscaled from the 512 master.
 */
const pwaLightSource = path.join(packDir, 'icon-512x512-light.png');

await copyFile(
  path.join(packDir, 'icon-192x192-light.png'),
  path.join(root, 'public/assets/pwa/192.png'),
);
await copyFile(pwaLightSource, path.join(root, 'public/assets/pwa/512.png'));

for (const size of [128, 256]) {
  await sharp(pwaLightSource)
    .resize(size, size, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png({ compressionLevel: 9 })
    .toFile(path.join(root, `public/assets/pwa/${size}.png`));
}

// Apple touch icons are opaque; place the light-theme mark on the light page
// canvas (#f3f5f8) so the iOS home-screen PWA icon matches the launcher icon.
const touchIcon = await sharp(pwaLightSource)
  .resize(148, 148, {
    fit: 'contain',
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png()
  .toBuffer();

await sharp({
  create: {
    width: 180,
    height: 180,
    channels: 4,
    background: { r: 243, g: 245, b: 248, alpha: 1 },
  },
})
  .composite([{ input: touchIcon, left: 16, top: 16 }])
  .png({ compressionLevel: 9 })
  .toFile(path.join(root, 'public/apple-touch-icon.png'));

// Social preview and banner are cropped from the default hero master (16:9).
await sharp(heroSource)
  .resize(1200, 630, { fit: 'cover', position: 'centre' })
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(path.join(root, 'public/og.jpg'));

await sharp(heroSource)
  .resize(1200, 675, { fit: 'cover', position: 'centre' })
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(path.join(root, 'assets/banner.jpg'));

const brandFiles = await Promise.all(
  [
    'public/brand/icon-512.png',
    'public/favicon-32x32.png',
    'public/apple-touch-icon.png',
    'public/og.jpg',
  ].map(async file => {
    const metadata = await sharp(path.join(root, file)).metadata();
    const buffer = await readFile(path.join(root, file));
    return `${file} — ${Math.round(buffer.length / 1024)} KB, ${metadata.width}×${metadata.height}`;
  }),
);

console.log(['RainZen brand assets generated:', ...brandFiles].join('\n  '));
