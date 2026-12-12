import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDatabase, type AppDatabase } from '../../src/db/database.js';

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
