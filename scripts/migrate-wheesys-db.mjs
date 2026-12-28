#!/usr/bin/env node
/**
 * Imports accounts and saved mixes from a wheesys/moodist SQLite database.
 *
 * Usage:
 *   node scripts/migrate-wheesys-db.mjs --source ./old/users.db [--target ./data/rainzen.db] [--dry-run] [--skip-test-users]
 *
 * Notes:
 * - Speed, rate and random-effect settings are not part of RainZen's mix
 *   format and are intentionally dropped. Volumes are normalised from either
 *   0..1 or 0..100 storage conventions.
 * - Existing target usernames are reused (their password is not changed).
 * - Migrations are idempotent: every imported mix is recorded in
 *   `wheesys_migrations` by its original id.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function arg(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index !== -1 ? process.argv[index + 1] : undefined;
}

const hasFlag = name => process.argv.includes(`--${name}`);
const sourcePath = arg('source');
const dryRun = hasFlag('dry-run');
const skipTestUsers = hasFlag('skip-test-users');
const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const targetPath =
  arg('target') ||
  process.env.RAINZEN_DB_PATH ||
  path.join(dataDir, 'rainzen.db');

if (!sourcePath) {
  console.error(
    'Usage: node scripts/migrate-wheesys-db.mjs --source <users.db> [--target <rainzen.db>] [--dry-run] [--skip-test-users]',
  );
  process.exit(1);
}

if (!fs.existsSync(sourcePath)) {
  console.error(`Source database not found: ${sourcePath}`);
  process.exit(1);
}

const soundIdsSource = fs.readFileSync(
  path.join(root, 'src/data/sound-ids.ts'),
  'utf8',
);
const soundIdsBlock = /SOUND_IDS = \[([\s\S]*?)\] as const;/.exec(
  soundIdsSource,
);
const SOUND_IDS = new Set(
  [...(soundIdsBlock?.[1] || '').matchAll(/'([^']+)'/g)].map(match => match[1]),
);
if (SOUND_IDS.size === 0) {
  console.error('Could not read src/data/sound-ids.ts');
  process.exit(1);
}

const USERNAME_RE = /^[\p{L}\p{N}_-]+$/u;
const TEST_USER_RE = /^(test|jwttest|jwtsuccess|testuser)/i;

function normalizeUsername(raw) {
  if (typeof raw !== 'string') return null;
  const value = raw.normalize('NFC').trim();
  const length = Array.from(value).length;
  if (length < 3 || length > 32 || !USERNAME_RE.test(value)) return null;
  return value;
}

function normalizeMixName(raw) {
  const value = typeof raw === 'string' ? raw.normalize('NFC').trim() : '';
  const trimmed = Array.from(value).slice(0, 60).join('');
  return trimmed || null;
}

function parseJson(value, fallback) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function normalizeVolume(value) {
  let numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return 0.5;
  if (numeric > 1) numeric /= 100;
  numeric = Math.min(1, Math.max(0, numeric));
  return Math.round(numeric * 1000) / 1000;
}

const schemaSql = `
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS sessions_expires_idx ON sessions(expires_at);
  CREATE TABLE IF NOT EXISTS mixes (
    id         TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    snapshot   TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS mixes_user_updated_idx ON mixes(user_id, updated_at DESC);
  CREATE TABLE IF NOT EXISTS auth_attempts (
    key        TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS auth_attempts_key_time_idx ON auth_attempts(key, created_at);
  CREATE TABLE IF NOT EXISTS wheesys_migrations (
    source_mix_id  TEXT PRIMARY KEY,
    target_mix_id  TEXT NOT NULL,
    migrated_at    TEXT NOT NULL
  );
`;

const source = new Database(sourcePath, {
  readonly: true,
  fileMustExist: true,
});
const sourceTables = new Set(
  source
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all()
    .map(row => row.name),
);

if (!sourceTables.has('users') || !sourceTables.has('saved_music')) {
  console.error(
    'Source database does not contain users and saved_music tables.',
  );
  source.close();
  process.exit(1);
}

let target = null;

if (dryRun) {
  if (fs.existsSync(targetPath)) {
    target = new Database(targetPath, { readonly: true, fileMustExist: true });
  }
} else {
  fs.mkdirSync(path.dirname(path.resolve(targetPath)), { recursive: true });
  target = new Database(targetPath);
  target.pragma('journal_mode = WAL');
  target.pragma('foreign_keys = ON');
  target.pragma('busy_timeout = 5000');
  target.exec(schemaSql);

  // schemaSql above is the v1 schema created by hand. Record it so the app's
  // migration runner continues with v2 (tool_layouts) on first start instead
  // of re-running v1 and failing on already existing tables. Existing newer
  // databases (user_version >= 2) are left untouched.
  const currentVersion = Number(
    target.pragma('user_version', { simple: true }),
  );
  if (!Number.isFinite(currentVersion) || currentVersion < 1) {
    target.pragma('user_version = 1');
  }
}

const targetTables = new Set(
  target
    ? target
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all()
        .map(row => row.name)
    : [],
);

const existingUserByName = new Map();
if (targetTables.has('users')) {
  for (const row of target.prepare('SELECT id, username FROM users').all()) {
    existingUserByName.set(row.username.toLowerCase(), row.id);
  }
}

const migratedMixIds = new Set();
if (targetTables.has('wheesys_migrations')) {
  for (const row of target
    .prepare('SELECT source_mix_id FROM wheesys_migrations')
    .all()) {
    migratedMixIds.add(row.source_mix_id);
  }
}

const existingMixCounts = new Map();
if (targetTables.has('mixes')) {
  for (const row of target
    .prepare('SELECT user_id, COUNT(*) AS count FROM mixes GROUP BY user_id')
    .all()) {
    existingMixCounts.set(row.user_id, row.count);
  }
}

const maxMixes = Math.max(
  1,
  Number.parseInt(process.env.MAX_MIXES_PER_USER || '100', 10) || 100,
);

const report = {
  dryRun,
  mixesMigrated: 0,
  mixesSkippedAlreadyImported: 0,
  mixesSkippedInvalid: 0,
  mixesSkippedLimit: 0,
  mixesSkippedUser: 0,
  notes: [],
  source: path.resolve(sourcePath),
  target: path.resolve(targetPath),
  usersExisting: 0,
  usersMigrated: 0,
  usersSkipped: 0,
};

const userIdMap = new Map();

const migrateUsers = source
  .prepare(
    'SELECT id, username, password AS password_hash, created_at FROM users ORDER BY id',
  )
  .all();

for (const oldUser of migrateUsers) {
  if (skipTestUsers && TEST_USER_RE.test(String(oldUser.username || ''))) {
    report.usersSkipped += 1;
    report.notes.push(`Skipped test user: ${oldUser.username}`);
    continue;
  }

  const username = normalizeUsername(oldUser.username);
  if (!username) {
    report.usersSkipped += 1;
    report.notes.push(
      `Skipped user with invalid username: ${oldUser.username}`,
    );
    continue;
  }

  if (typeof oldUser.password_hash !== 'string' || !oldUser.password_hash) {
    report.usersSkipped += 1;
    report.notes.push(
      `Skipped user without password hash: ${oldUser.username}`,
    );
    continue;
  }

  if (!/^\$2[aby]\$\d{2}\$/.test(String(oldUser.password_hash))) {
    report.notes.push(
      `Warning: user ${oldUser.username} has non-bcrypt password hash format`,
    );
  }

  const existingId = existingUserByName.get(username.toLowerCase());
  if (existingId) {
    userIdMap.set(oldUser.id, existingId);
    report.usersExisting += 1;
    continue;
  }

  if (dryRun) {
    const fakeId = -(report.usersMigrated + 1);
    userIdMap.set(oldUser.id, fakeId);
    existingUserByName.set(username.toLowerCase(), fakeId);
    existingMixCounts.set(fakeId, 0);
    report.usersMigrated += 1;
    continue;
  }

  const result = target
    .prepare(
      'INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)',
    )
    .run(
      username,
      oldUser.password_hash,
      oldUser.created_at || new Date().toISOString(),
    );
  const newId = Number(result.lastInsertRowid);
  userIdMap.set(oldUser.id, newId);
  existingUserByName.set(username.toLowerCase(), newId);
  existingMixCounts.set(newId, 0);
  report.usersMigrated += 1;
}

const migrateMixes = source
  .prepare(
    'SELECT id, user_id, name, sounds, volume, created_at, updated_at FROM saved_music ORDER BY id',
  )
  .all();

const insertMix = target
  ? target.prepare(
      'INSERT INTO mixes (id, user_id, name, snapshot, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
  : null;
const insertMap = target
  ? target.prepare(
      'INSERT INTO wheesys_migrations (source_mix_id, target_mix_id, migrated_at) VALUES (?, ?, ?)',
    )
  : null;

for (const oldMix of migrateMixes) {
  const newUserId = userIdMap.get(oldMix.user_id);
  if (!newUserId) {
    report.mixesSkippedUser += 1;
    continue;
  }

  const sourceKey = String(oldMix.id);
  if (migratedMixIds.has(sourceKey)) {
    report.mixesSkippedAlreadyImported += 1;
    continue;
  }

  const parsedSounds = parseJson(oldMix.sounds, []);
  const names = Array.isArray(parsedSounds) ? parsedSounds : [];
  const volumes = parseJson(oldMix.volume, {});
  const volumeMap = volumes && typeof volumes === 'object' ? volumes : {};

  const sounds = {};
  for (const rawId of names) {
    const id = typeof rawId === 'string' ? rawId.trim() : '';
    if (!SOUND_IDS.has(id)) continue;
    sounds[id] = { volume: normalizeVolume(volumeMap[id] ?? 0.5) };
  }

  if (Object.keys(sounds).length === 0) {
    report.mixesSkippedInvalid += 1;
    report.notes.push(`Skipped mix ${sourceKey}: no valid sounds`);
    continue;
  }

  const name = normalizeMixName(oldMix.name);
  if (!name) {
    report.mixesSkippedInvalid += 1;
    report.notes.push(`Skipped mix ${sourceKey}: invalid name`);
    continue;
  }

  const currentCount = existingMixCounts.get(newUserId) || 0;
  if (currentCount >= maxMixes) {
    report.mixesSkippedLimit += 1;
    report.notes.push(`Skipped mix ${sourceKey}: user reached mix limit`);
    continue;
  }

  const now = new Date().toISOString();
  const mixId = crypto.randomUUID();
  const snapshot = JSON.stringify({ sounds, version: 1 });

  if (!dryRun) {
    const run = target.transaction(() => {
      insertMix.run(
        mixId,
        newUserId,
        name,
        snapshot,
        oldMix.created_at || now,
        oldMix.updated_at || oldMix.created_at || now,
      );
      insertMap.run(sourceKey, mixId, now);
    });
    run();
  }

  existingMixCounts.set(newUserId, currentCount + 1);
  migratedMixIds.add(sourceKey);
  report.mixesMigrated += 1;
}

source.close();
target?.close();

console.log(JSON.stringify(report, null, 2));
if (dryRun) {
  console.log('\nDry run only. No changes were written.');
}
