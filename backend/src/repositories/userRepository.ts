import type { AppDatabase } from '../db/database.js';
import type { User, UserRole } from '../types/index.js';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export interface IUserRepository {
  findByEmail(email: string): User | undefined;
  findById(id: number): User | undefined;
  create(input: CreateUserInput): User;
}

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

function mapRowToUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at
  };
}

/**
 * SQLite-backed repository for user persistence.
 */
export class SqliteUserRepository implements IUserRepository {
  constructor(private readonly db: AppDatabase) {}

  findByEmail(email: string): User | undefined {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?')
      .get(email.toLowerCase()) as UserRow | undefined;

    return row ? mapRowToUser(row) : undefined;
  }

  findById(id: number): User | undefined {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?')
      .get(id) as UserRow | undefined;

    return row ? mapRowToUser(row) : undefined;
  }

  create(input: CreateUserInput): User {
    const createdAt = new Date().toISOString();
    const normalizedEmail = input.email.toLowerCase();

    const result = this.db
      .prepare(
        'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'
      )
      .run(input.name, normalizedEmail, input.passwordHash, input.role, createdAt);

    return {
      id: Number(result.lastInsertRowid),
      name: input.name,
      email: normalizedEmail,
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt
    };
  }
}
