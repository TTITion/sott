import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import {
  closeDb,
  createUser,
  getToolLayout,
  resetDbForTests,
  saveToolLayout,
} from '@/lib/server/db';
import { DEFAULT_TOOL_LAYOUT, sanitizeToolLayout, TOOL_IDS } from '@/lib/tools';

beforeEach(() => {
  process.env.RAINZEN_DB_PATH = ':memory:';
  resetDbForTests();
});

afterAll(() => {
  closeDb();
  delete process.env.RAINZEN_DB_PATH;
});

describe('sanitizeToolLayout', () => {
  it('accepts the default order and an empty layout', () => {
    const layout = sanitizeToolLayout([...DEFAULT_TOOL_LAYOUT]);
    expect(layout).toEqual([...TOOL_IDS]);
    expect(sanitizeToolLayout([])).toEqual([]);
  });

  it('rejects duplicates, unknown ids, non-arrays and oversized lists', () => {
    expect(sanitizeToolLayout(['radio', 'radio'])).toBeNull();
    expect(sanitizeToolLayout(['flow'])).toBeNull();
    expect(sanitizeToolLayout('radio')).toBeNull();
    expect(sanitizeToolLayout([...TOOL_IDS, 'radio'])).toBeNull();
  });
});

describe('tool layout storage', () => {
  it('returns null until a layout is saved and then round-trips updates', () => {
    const user = createUser('LayoutUser', 'hash');
    expect(getToolLayout(user.id)).toBeNull();

    saveToolLayout(user.id, ['radio', 'breathing']);
    expect(getToolLayout(user.id)).toEqual(['radio', 'breathing']);

    saveToolLayout(user.id, ['notepad']);
    expect(getToolLayout(user.id)).toEqual(['notepad']);
  });
});
