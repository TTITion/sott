import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const logo = await readFile(path.join(root, 'public/logo.svg'));
const bannerSvg = await readFile(path.join(root, 'assets/banner.svg'));

const iconSizes = [72, 128, 144, 152, 192, 256, 512];
const pwaDir = path.join(root, 'public/assets/pwa');
await mkdir(pwaDir, { recursive: true });

for (const size of iconSizes) {
  await sharp(logo, { density: 384 })
    .resize(size, size)
    .png()
    .toFile(path.join(pwaDir, `${size}.png`));
}

await sharp(logo, { density: 384 })
  .resize(512, 512)
  .png()
  .toFile(path.join(root, 'public/logo-dark.png'));
await sharp(logo, { density: 384 })
  .resize(512, 512)
  .png()
  .toFile(path.join(root, 'public/logo-light.png'));
await sharp(logo, { density: 384 })
  .resize(180, 180)
  .png()
  .toFile(path.join(root, 'public/apple-touch-icon.png'));
await sharp(bannerSvg, { density: 144 })
  .resize(1200, 420)
  .png()
  .toFile(path.join(root, 'assets/banner.png'));
await sharp(bannerSvg, { density: 192 })
  .resize(1200, 630, { fit: 'contain', background: '#0F2A23' })
  .png()
  .toFile(path.join(root, 'public/og.png'));

console.log('Brand assets generated.');
