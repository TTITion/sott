import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

import { getDatabasePath, getMaxMixesPerUser } from './config';
import { AppError } from './http';

export interface PublicUser {
  id: number;
  username: string;
}

export interface LoginUser extends PublicUser {
  passwordHash: string;
}

export interface MixRecord {
  createdAt: string;
  id: string;
  name: string;
  snapshot: string;
  updatedAt: string;
  userId: number;
}

type Db = Database.Database;

let dbInstance: Db | null = null;

const MIGRATIONS: Array<{ up: (db: Db) => void; version: number }> = [
  {
    up: db => {
      db.exec(`
        CREATE TABLE users (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
          password_hash TEXT NOT NULL,
          created_at    TEXT NOT NULL
        );

        CREATE TABLE sessions (
          token_hash TEXT PRIMARY KEY,
          user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          expires_at INTEGER NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE INDEX sessions_user_idx ON sessions(user_id);
        CREATE INDEX sessions_expires_idx ON sessions(expires_at);

        CREATE TABLE mixes (
          id         TEXT PRIMARY KEY,
          user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          name       TEXT NOT NULL,
          snapshot   TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE INDEX mixes_user_updated_idx ON mixes(user_id, updated_at DESC);

        CREATE TABLE auth_attempts (
          key        TEXT NOT NULL,
          created_at INTEGER NOT NULL
        );
        CREATE INDEX auth_attempts_key_time_idx ON auth_attempts(key, created_at);
      `);
    },
    version: 1,
  },
  {
    up: db => {
      db.exec(`
        CREATE TABLE tool_layouts (
          user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          layout     TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
    },
    version: 2,
  },
  {
    up: db => {
      db.exec(`
        CREATE TABLE user_settings (
          user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          settings   TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
    },
    version: 3,
  },
];

function runMigrations(db: Db): void {
  const current = Number(db.pragma('user_version', { simple: true }));

  for (const migration of MIGRATIONS) {
    if (migration.version <= current) continue;

    const apply = db.transaction(() => {
      migration.up(db);
      db.pragma(`user_version = ${migration.version}`);
    });
    apply();
  }
}

function openDatabase(filename: string): Db {
  if (filename !== ':memory:' && !filename.startsWith('file:')) {
    fs.mkdirSync(path.dirname(filename), { recursive: true });
  }

  const db = new Database(filename);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  db.pragma('synchronous = NORMAL');
  runMigrations(db);
  return db;
}

export function getDb(): Db {
  if (!dbInstance) {
    dbInstance = openDatabase(getDatabasePath());
  }
  return dbInstance;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export function resetDbForTests(): void {
  closeDb();
}

interface UserRow {
  created_at: string;
  id: number;
  password_hash?: string;
  username: string;
}

export function createUser(username: string, passwordHash: string): PublicUser {
  const db = getDb();
  const now = new Date().toISOString();

  try {
    const result = db
      .prepare(
        'INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)',
      )
      .run(username, passwordHash, now);
    return { id: Number(result.lastInsertRowid), username };
  } catch (error) {
    if (
      error instanceof Error &&
      'code' in error &&
      (error as { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE'
    ) {
      throw new AppError('USERNAME_TAKEN', 409, { cause: error });
    }
    throw error;
  }
}

export function getUserForLogin(username: string): LoginUser | null {
  const row = getDb()
    .prepare('SELECT id, username, password_hash FROM users WHERE username = ?')
    .get(username) as UserRow | undefined;

  if (!row) return null;
  return {
    id: row.id,
    passwordHash: row.password_hash || '',
    username: row.username,
  };
}

export function getUserById(id: number): PublicUser | null {
  const row = getDb()
    .prepare('SELECT id, username FROM users WHERE id = ?')
    .get(id) as UserRow | undefined;
  if (!row) return null;
  return { id: row.id, username: row.username };
}

export function updatePasswordHash(userId: number, passwordHash: string): void {
  getDb()
    .prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    .run(passwordHash, userId);
}

export function createSession(
  tokenHash: string,
  userId: number,
  expiresAt: number,
): void {
  const now = new Date().toISOString();
  getDb()
    .prepare(
      'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
    )
    .run(tokenHash, userId, expiresAt, now);
}

export function getSessionUser(
  tokenHash: string,
  now: number = Date.now(),
): PublicUser | null {
  const row = getDb()
    .prepare(
      `SELECT u.id AS id, u.username AS username
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .get(tokenHash, now) as PublicUser | undefined;

  return row ? { id: row.id, username: row.username } : null;
}

export function deleteSession(tokenHash: string): void {
  getDb().prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function pruneSessions(now: number = Date.now()): void {
  getDb().prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
}

interface MixRow {
  created_at: string;
  id: string;
  name: string;
  snapshot: string;
  updated_at: string;
  user_id: number;
}

function toMixRecord(row: MixRow): MixRecord {
  return {
    createdAt: row.created_at,
    id: row.id,
    name: row.name,
    snapshot: row.snapshot,
    updatedAt: row.updated_at,
    userId: row.user_id,
  };
}

export function listMixes(userId: number): Array<MixRecord> {
  const rows = getDb()
    .prepare(
      'SELECT id, user_id, name, snapshot, created_at, updated_at FROM mixes WHERE user_id = ? ORDER BY updated_at DESC, created_at DESC, rowid DESC',
    )
    .all(userId) as Array<MixRow>;
  return rows.map(toMixRecord);
}

export function countMixes(userId: number): number {
  const row = getDb()
    .prepare('SELECT COUNT(*) AS count FROM mixes WHERE user_id = ?')
    .get(userId) as { count: number };
  return row.count;
}

export function getMix(userId: number, id: string): MixRecord | null {
  const row = getDb()
    .prepare(
      'SELECT id, user_id, name, snapshot, created_at, updated_at FROM mixes WHERE id = ? AND user_id = ?',
    )
    .get(id, userId) as MixRow | undefined;
  return row ? toMixRecord(row) : null;
}

export function createMix(params: {
  id: string;
  name: string;
  snapshot: string;
  userId: number;
}): MixRecord {
  const db = getDb();
  const limit = getMaxMixesPerUser();
  const now = new Date().toISOString();

  const insert = db.transaction(() => {
    const count = countMixes(params.userId);
    if (count >= limit) {
      throw new AppError('MIX_LIMIT_REACHED', 409);
    }

    db.prepare(
      'INSERT INTO mixes (id, user_id, name, snapshot, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(params.id, params.userId, params.name, params.snapshot, now, now);

    return getMix(params.userId, params.id) as MixRecord;
  });

  return insert();
}

export function updateMix(params: {
  id: string;
  name?: string;
  snapshot?: string;
  userId: number;
}): MixRecord {
  const db = getDb();
  const now = new Date().toISOString();

  const update = db.transaction(() => {
    const existing = getMix(params.userId, params.id);
    if (!existing) throw new AppError('MIX_NOT_FOUND', 404);

    db.prepare(
      'UPDATE mixes SET name = ?, snapshot = ?, updated_at = ? WHERE id = ? AND user_id = ?',
    ).run(
      params.name ?? existing.name,
      params.snapshot ?? existing.snapshot,
      now,
      params.id,
      params.userId,
    );

    return getMix(params.userId, params.id) as MixRecord;
  });

  return update();
}

export function deleteMix(userId: number, id: string): boolean {
  const result = getDb()
    .prepare('DELETE FROM mixes WHERE id = ? AND user_id = ?')
    .run(id, userId);
  return result.changes > 0;
}

export function countRecentAttempts(key: string, since: number): number {
  const row = getDb()
    .prepare(
      'SELECT COUNT(*) AS count FROM auth_attempts WHERE key = ? AND created_at >= ?',
    )
    .get(key, since) as { count: number };
  return row.count;
}

export function recordAttempt(key: string, now: number = Date.now()): number {
  const db = getDb();
  const result = db
    .prepare('INSERT INTO auth_attempts (key, created_at) VALUES (?, ?)')
    .run(key, now);

  // Opportunistic cleanup to keep the table small.
  if (Math.random() < 0.05) {
    db.prepare('DELETE FROM auth_attempts WHERE created_at < ?').run(
      now - 24 * 60 * 60 * 1000,
    );
  }

  return Number(result.lastInsertRowid);
}

export function deleteAttempt(attemptId: number): void {
  getDb().prepare('DELETE FROM auth_attempts WHERE rowid = ?').run(attemptId);
}

export function clearAttempts(key: string): void {
  getDb().prepare('DELETE FROM auth_attempts WHERE key = ?').run(key);
}

interface ToolLayoutRow {
  layout: string;
}

/** Returns the persisted tools layout for a user, or null when none exists. */
export function getToolLayout(userId: number): Array<string> | null {
  const row = getDb()
    .prepare('SELECT layout FROM tool_layouts WHERE user_id = ?')
    .get(userId) as ToolLayoutRow | undefined;

  if (!row) return null;

  try {
    const parsed: unknown = JSON.parse(row.layout);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((entry): entry is string => typeof entry === 'string');
  } catch {
    return null;
  }
}

/** Creates or replaces the tools layout for a user. */
export function saveToolLayout(
  userId: number,
  layout: Array<string>,
): Array<string> {
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO tool_layouts (user_id, layout, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         layout = excluded.layout,
         updated_at = excluded.updated_at`,
    )
    .run(userId, JSON.stringify(layout), now);
  return layout;
}

interface UserSettingsRow {
  settings: string;
}

/** Returns the raw JSON settings document stored for a user, or null. */
export function getUserSettings(userId: number): string | null {
  const row = getDb()
    .prepare('SELECT settings FROM user_settings WHERE user_id = ?')
    .get(userId) as UserSettingsRow | undefined;
  return row ? row.settings : null;
}

/** Creates or replaces the synced settings document for a user. */
export function saveUserSettings(userId: number, settingsJson: string): string {
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO user_settings (user_id, settings, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         settings = excluded.settings,
         updated_at = excluded.updated_at`,
    )
    .run(userId, settingsJson, now);
  return settingsJson;
}
