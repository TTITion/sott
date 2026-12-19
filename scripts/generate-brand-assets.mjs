import { copyFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

const root = process.cwd();
const packDir = path.join(root, 'brand/transparent-icon-pack');
const heroSource = path.join(root, 'assets/hero-rainzen-master.webp');

const heroWidths = [960, 1440, 1920];

await mkdir(path.join(root, 'public/brand'), { recursive: true });
await mkdir(path.join(root, 'public/images'), { recursive: true });
await mkdir(path.join(root, 'public/assets/pwa'), { recursive: true });
await mkdir(path.join(root, 'assets'), { recursive: true });

/**
 * Transparent icon pack (source of truth: brand/transparent-icon-pack).
 * Browser tab icons (ICO/PNG) and PWA icons always use the dark-theme mark
 * (white inner strokes) regardless of theme; only the topbar LOGO swaps
 * between the dark and light SVG lockups.
 */
const iconCopies = [
  ['favicon.ico', 'public/favicon.ico'],
  ['favicon-16x16.png', 'public/favicon-16x16.png'],
  ['favicon-32x32.png', 'public/favicon-32x32.png'],
  ['favicon-48x48.png', 'public/favicon-48x48.png'],
  ['favicon-64x64.png', 'public/favicon-64x64.png'],
  ['icon-128x128.png', 'public/brand/icon-128.png'],
  ['icon-192x192.png', 'public/brand/icon-192.png'],
  ['icon-256x256.png', 'public/brand/icon-256.png'],
  ['icon-512x512.png', 'public/brand/icon-512.png'],
  ['rainzen_logo_dark.svg', 'public/brand/rainzen-logo-dark.svg'],
  ['rainzen_logo_light.svg', 'public/brand/rainzen-logo-light.svg'],
  ['rainzen_logo_dark_1024.png', 'public/brand/rainzen-logo-dark-1024.png'],
  ['rainzen_logo_light_1024.png', 'public/brand/rainzen-logo-light-1024.png'],
  ['icon-128x128.png', 'public/assets/pwa/128.png'],
  ['icon-192x192.png', 'public/assets/pwa/192.png'],
  ['icon-256x256.png', 'public/assets/pwa/256.png'],
  ['icon-512x512.png', 'public/assets/pwa/512.png'],
];

for (const [from, to] of iconCopies) {
  await copyFile(path.join(packDir, from), path.join(root, to));
}

// Apple touch icons are opaque; place the transparent logo on the night canvas.
const touchIcon = await sharp(path.join(packDir, 'icon-512x512.png'))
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
    background: { r: 8, g: 11, b: 16, alpha: 1 },
  },
})
  .composite([{ input: touchIcon, left: 16, top: 16 }])
  .png({ compressionLevel: 9 })
  .toFile(path.join(root, 'public/apple-touch-icon.png'));

// Hero art master is already 16:9 and text-free (see assets/hero-rainzen-master.webp).
for (const width of heroWidths) {
  await sharp(heroSource)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 80, effort: 6 })
    .toFile(path.join(root, `public/images/hero-rainzen-${width}.webp`));
}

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
