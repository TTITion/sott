import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { SOUND_IDS } from '@/data/sound-ids';
import { DEFAULT_LOCALE, localeFromPath, localePath, messages } from '@/i18n';

type Flat = Record<string, string>;

function flatten(value: unknown, prefix = '', out: Flat = {}): Flat {
  if (typeof value === 'string') {
    out[prefix] = value;
    return out;
  }

  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      flatten(child, prefix ? `${prefix}.${key}` : key, out);
    }
  }

  return out;
}

function placeholders(template: string): Array<string> {
  return [...template.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
}

function lookup(source: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((current, part) => {
    if (current && typeof current === 'object') {
      return (current as Record<string, unknown>)[part];
    }
    return undefined;
  }, source);
}

function walk(dir: string, out: Array<string> = []): Array<string> {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(tsx?|astro)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const en = flatten(messages.en);
const zh = flatten(messages['zh-CN']);

describe('i18n dictionaries', () => {
  it('has identical key sets in English and Chinese', () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
  });

  it('has no empty translations', () => {
    for (const [key, value] of [...Object.entries(en), ...Object.entries(zh)]) {
      expect(value.trim(), key).not.toBe('');
    }
  });

  it('keeps interpolation placeholders in sync', () => {
    for (const key of Object.keys(en)) {
      expect(placeholders(zh[key] ?? ''), key).toEqual(placeholders(en[key]));
    }
  });

  it('translates every sound and category', () => {
    for (const id of SOUND_IDS) {
      expect(typeof en[`sounds.${id}`], `en ${id}`).toBe('string');
      expect(typeof zh[`sounds.${id}`], `zh ${id}`).toBe('string');
    }

    for (const category of [
      'nature',
      'rain',
      'animals',
      'urban',
      'places',
      'transport',
      'things',
      'noise',
    ]) {
      expect(typeof en[`categories.${category}`], category).toBe('string');
      expect(typeof zh[`categories.${category}`], category).toBe('string');
    }
  });

  it('keeps SOUND_IDS in sync with the sound catalog', async () => {
    const { sounds } = await import('@/data/sounds');
    const catalogIds = sounds.categories.flatMap(category =>
      category.sounds.map(sound => sound.id),
    );
    expect([...SOUND_IDS].sort()).toEqual([...catalogIds].sort());
    expect(SOUND_IDS.length).toBe(84);
  });

  it('only uses translation keys that exist', () => {
    const sourceDir = path.resolve(process.cwd(), 'src');
    const usedKeys = new Set<string>();

    for (const file of walk(sourceDir)) {
      const source = fs.readFileSync(file, 'utf8');
      for (const match of source.matchAll(/\bt\(\s*'([^']+)'/g)) {
        usedKeys.add(match[1]);
      }
    }

    expect(usedKeys.size).toBeGreaterThan(50);
    for (const key of usedKeys) {
      expect(lookup(messages.en, key), key).toBeTypeOf('string');
      expect(lookup(messages['zh-CN'], key), key).toBeTypeOf('string');
    }
  });
});

describe('locale routing', () => {
  it('defaults to Simplified Chinese and maps locale paths', () => {
    expect(DEFAULT_LOCALE).toBe('zh-CN');
    expect(localePath('zh-CN')).toBe('/');
    expect(localePath('en')).toBe('/en');
    expect(localePath('en', '/')).toBe('/en');
    expect(localePath('zh-CN', '/en')).toBe('/');
    expect(localePath('en', '/zh')).toBe('/en');
    expect(localeFromPath('/')).toBe('zh-CN');
    expect(localeFromPath('/en')).toBe('en');
    expect(localeFromPath('/zh')).toBe('zh-CN');
  });
});
