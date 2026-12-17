#!/usr/bin/env node
/**
 * Resets a local account password and revokes its sessions.
 * Usage: STILLGROVE_NEW_PASSWORD='...' node scripts/reset-password.mjs <username>
 */
import path from 'node:path';
import bcrypt from 'bcryptjs';
import Database from 'better-sqlite3';

const username = process.argv[2]?.trim();
const password = process.env.STILLGROVE_NEW_PASSWORD;

if (!username) {
  console.error(
    'Usage: STILLGROVE_NEW_PASSWORD=... node scripts/reset-password.mjs <username>',
  );
  process.exit(1);
}

if (typeof password !== 'string') {
  console.error('Set STILLGROVE_NEW_PASSWORD to the new password.');
  process.exit(1);
}

const passwordBytes = Buffer.byteLength(password, 'utf8');
if (passwordBytes < 8 || passwordBytes > 72) {
  console.error('Password must be between 8 and 72 bytes.');
  process.exit(1);
}

const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const dbPath =
  process.env.STILLGROVE_DB_PATH || path.join(dataDir, 'moodist.db');

const db = new Database(dbPath, { fileMustExist: true });
db.pragma('foreign_keys = ON');

try {
  const user = db
    .prepare('SELECT id, username FROM users WHERE username = ?')
    .get(username);

  if (!user) {
    console.error(`User not found: ${username}`);
    process.exitCode = 1;
  } else {
    const configured = Number.parseInt(process.env.BCRYPT_COST || '', 10);
    const cost =
      Number.isFinite(configured) && configured >= 4 && configured <= 15
        ? configured
        : 12;
    const hash = bcrypt.hashSync(password, cost);

    db.transaction(() => {
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
        hash,
        user.id,
      );
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
    })();

    console.log(
      `Password updated for ${user.username}; existing sessions were revoked.`,
    );
  }
} finally {
  db.close();
}
