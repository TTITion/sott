import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

const root = process.cwd();
const iconSource = path.join(root, 'brand/rainzen-icon.jpg');
const heroSource = path.join(root, 'brand/rainzen-hero.jpg');

const pwaSizes = [72, 128, 144, 152, 192, 256, 512];
const heroWidths = [960, 1440, 1920];

await mkdir(path.join(root, 'public/brand'), { recursive: true });
await mkdir(path.join(root, 'public/images'), { recursive: true });
await mkdir(path.join(root, 'public/assets/pwa'), { recursive: true });
await mkdir(path.join(root, 'assets'), { recursive: true });

/**
 * The supplied icon has a white margin and system-rounded corners.
 * Crop inside the navy rounded square so every generated icon is full-bleed.
 */
const iconMetadata = await sharp(iconSource).metadata();
const iconSide = iconMetadata.width ?? 2048;
const inset = Math.round(iconSide * (160 / 2048));
const iconCrop = {
  left: inset,
  top: inset,
  width: iconSide - inset * 2,
  height: iconSide - inset * 2,
};

async function iconAt(size, target) {
  await sharp(iconSource)
    .extract(iconCrop)
    .resize(size, size, { fit: 'cover' })
    .png({ compressionLevel: 9, palette: true })
    .toFile(target);
}

await iconAt(1024, path.join(root, 'public/brand/icon-1024.png'));
await iconAt(512, path.join(root, 'public/brand/icon-512.png'));
await iconAt(192, path.join(root, 'public/brand/icon-192.png'));
await iconAt(64, path.join(root, 'public/brand/icon-64.png'));
await iconAt(32, path.join(root, 'public/brand/favicon-32.png'));
await iconAt(180, path.join(root, 'public/apple-touch-icon.png'));

for (const size of pwaSizes) {
  await iconAt(size, path.join(root, `public/assets/pwa/${size}.png`));
}

const heroMetadata = await sharp(heroSource).metadata();

for (const width of heroWidths) {
  const height = Math.round(
    (width / (heroMetadata.width ?? 1)) * (heroMetadata.height ?? 1),
  );
  await sharp(heroSource)
    .resize(width, height, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80, effort: 5 })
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
    'public/brand/favicon-32.png',
    'public/og.jpg',
  ].map(async file => {
    const metadata = await sharp(path.join(root, file)).metadata();
    const buffer = await readFile(path.join(root, file));
    return `${file} — ${Math.round(buffer.length / 1024)} KB, ${metadata.width}×${metadata.height}`;
  }),
);

console.log(['RainZen brand assets generated:', ...brandFiles].join('\n  '));
