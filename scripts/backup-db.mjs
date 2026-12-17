#!/usr/bin/env node
/**
 * Creates a consistent SQLite backup using better-sqlite3's online backup API.
 * Usage: node scripts/backup-db.mjs [--db <path>] [--out <file>]
 */
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

function arg(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index !== -1 ? process.argv[index + 1] : undefined;
}

const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const source =
  arg('db') ||
  process.env.STILLGROVE_DB_PATH ||
  path.join(dataDir, 'moodist.db');
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const destination =
  arg('out') || path.join(process.cwd(), 'backups', `moodist-${stamp}.db`);

if (!fs.existsSync(source)) {
  console.error(`Database not found: ${source}`);
  process.exit(1);
}

fs.mkdirSync(path.dirname(path.resolve(destination)), { recursive: true });

const db = new Database(source, { readonly: true, fileMustExist: true });
try {
  await db.backup(destination);
  console.log(`Backup written to ${path.resolve(destination)}`);
} finally {
  db.close();
}
