import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

/**
 * Exports the two hero artwork skins (manga / clay) from the 16 masters in
 * `assets/hero-art/` into responsive 960w / 1440w WebP files under
 * `public/images/hero/<style>/<key>-<width>.webp`.
 *
 * Master naming: `<style>-<key>.webp` where style is `manga` | `clay` and key
 * is one of default, custom, rainy-study, city-rain, night-train, temple-rain,
 * creek-camp, forest-dawn.
 */
const root = process.cwd();
const masterDir = path.join(root, 'assets/hero-art');
const outDir = path.join(root, 'public/images/hero');
const widths = [960, 1440];

const files = (await readdir(masterDir)).filter(file => file.endsWith('.webp'));
if (files.length === 0) {
  console.error('No hero art masters found in assets/hero-art/');
  process.exit(1);
}

let exported = 0;
for (const file of files.sort()) {
  const style = file.startsWith('clay-') ? 'clay' : 'manga';
  const key = file.replace(/^(manga|clay)-/, '').replace(/\.webp$/, '');
  await mkdir(path.join(outDir, style), { recursive: true });

  for (const width of widths) {
    const target = path.join(outDir, style, `${key}-${width}.webp`);
    await sharp(path.join(masterDir, file))
      .resize({ width, withoutEnlargement: true })
      .webp({ effort: 6, quality: 80 })
      .toFile(target);
    exported += 1;
  }
}

console.log(
  `RainZen hero art exported: ${exported} files from ${files.length} masters.`,
);
