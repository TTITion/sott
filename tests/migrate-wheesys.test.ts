import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { afterEach, describe, expect, it } from 'vitest';

import {
  closeDb,
  getToolLayout,
  getUserForLogin,
  resetDbForTests,
  saveToolLayout,
} from '@/lib/server/db';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const scriptPath = path.join(root, 'scripts/migrate-wheesys-db.mjs');
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rainzen-migrate-'));
  tempDirs.push(dir);
  return dir;
}

function createLegacySource(file: string): void {
  const db = new Database(file);
  db.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      password TEXT NOT NULL,
      created_at TEXT
    );
    CREATE TABLE saved_music (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT,
      sounds TEXT,
      volume TEXT,
      created_at TEXT,
      updated_at TEXT
    );
  `);
  db.prepare(
    'INSERT INTO users (id, username, password, created_at) VALUES (?, ?, ?, ?)',
  ).run(1, 'legacy_user', 'legacy-hash', '2026-01-02T03:04:05.000Z');
  db.prepare(
    `INSERT INTO saved_music (id, user_id, name, sounds, volume, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    7,
    1,
    'Legacy mix',
    JSON.stringify(['light-rain', 'wind']),
    JSON.stringify({ 'light-rain': 0.5, wind: 0.35 }),
    '2026-01-02T03:04:05.000Z',
    '2026-01-03T03:04:05.000Z',
  );
  db.close();
}

function runMigration(source: string, target: string): void {
  execFileSync(
    process.execPath,
    [scriptPath, '--source', source, '--target', target],
    { cwd: root, encoding: 'utf8' },
  );
}

function readColumns(file: string, table: string): string[] {
  const db = new Database(file, { readonly: true });
  const columns = (
    db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>
  ).map(column => column.name);
  db.close();
  return columns;
}

function readUserVersion(file: string): number {
  const db = new Database(file, { readonly: true });
  const version = Number(db.pragma('user_version', { simple: true }));
  db.close();
  return version;
}

afterEach(() => {
  closeDb();
  delete process.env.RAINZEN_DB_PATH;
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { force: true, recursive: true });
  }
});

describe('migrate-wheesys-db.mjs', () => {
  it('records schema version 1 on a fresh target so the app can run migration v2', () => {
    const dir = makeTempDir();
    const source = path.join(dir, 'legacy.db');
    const target = path.join(dir, 'rainzen.db');
    createLegacySource(source);

    runMigration(source, target);

    // The script creates the v1 tables by hand and must record it.
    expect(readUserVersion(target)).toBe(1);
    expect(readColumns(target, 'users')).toContain('password_hash');
    expect(readColumns(target, 'mixes')).toContain('snapshot');

    // First app start on that database must succeed and apply migration v2.
    process.env.RAINZEN_DB_PATH = target;
    resetDbForTests();
    expect(getUserForLogin('legacy_user')?.id).toBe(1);
    expect(getToolLayout(1)).toBeNull();
    saveToolLayout(1, ['radio', 'breathing']);
    expect(getToolLayout(1)).toEqual(['radio', 'breathing']);
    expect(readColumns(target, 'tool_layouts')).toContain('layout');
    expect(readColumns(target, 'user_settings')).toContain('settings');
    expect(readUserVersion(target)).toBe(3);
    closeDb();
    delete process.env.RAINZEN_DB_PATH;
  });

  it('does not downgrade an existing upgraded database when re-run', () => {
    const dir = makeTempDir();
    const source = path.join(dir, 'legacy.db');
    const target = path.join(dir, 'rainzen.db');
    createLegacySource(source);
    runMigration(source, target);

    process.env.RAINZEN_DB_PATH = target;
    resetDbForTests();
    saveToolLayout(1, ['notepad']);
    expect(readUserVersion(target)).toBe(3);
    closeDb();
    delete process.env.RAINZEN_DB_PATH;

    // Idempotent re-run against a database already upgraded by the app.
    runMigration(source, target);

    expect(readUserVersion(target)).toBe(3);
    expect(readColumns(target, 'tool_layouts')).toContain('layout');
    process.env.RAINZEN_DB_PATH = target;
    resetDbForTests();
    expect(getToolLayout(1)).toEqual(['notepad']);
    closeDb();
    delete process.env.RAINZEN_DB_PATH;
  });
});
