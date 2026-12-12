import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createDatabase, type AppDatabase } from '../../src/db/database.js';
import type { UserRole } from '../../src/types/index.js';

export interface TestDbContext {
  db: AppDatabase;
  dbPath: string;
  cleanup: () => void;
}

/**
 * Creates an isolated file-backed SQLite database for integration testing.
 * Uses a real temporary SQLite file on disk (not :memory:) to match production behavior.
 */
export function createTestDb(prefix = 'events-test'): TestDbContext {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), `${prefix}-`));
  const dbPath = path.join(tempDir, 'test.db');
  const db = createDatabase(dbPath);

  return {
    db,
    dbPath,
    cleanup: () => {
      db.close();
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  };
}

export function createTestAuthToken(
  ctx: TestDbContext,
  options: { name: string; email: string; role: UserRole }
): { token: string; userId: number } {
  const passwordHash = bcrypt.hashSync('Password123!', 4);
  const now = new Date().toISOString();
  const result = ctx.db
    .prepare(
      'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'
    )
    .run(options.name, options.email.toLowerCase(), passwordHash, options.role, now);

  const userId = Number(result.lastInsertRowid);
  const token = jwt.sign(
    { userId, email: options.email.toLowerCase(), role: options.role },
    process.env.JWT_SECRET!,
    { expiresIn: '1h' }
  );
  return { token, userId };
}

export function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

export function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}
