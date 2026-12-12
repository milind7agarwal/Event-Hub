import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { createTestDb, type TestDbContext } from './helpers/testDb.js';

describe('Auth API (/api/auth)', () => {
  let ctx: TestDbContext;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-jwt-secret-key';
    ctx = createTestDb('auth');
    app = createApp(ctx.db);
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns 201 with user info and JWT token', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Johnson',
          email: 'alice@example.com',
          password: 'Password123!'
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user'
      });
      expect(res.body.user).toHaveProperty('id');
      expect(res.body.user).not.toHaveProperty('passwordHash');
      expect(res.body.user).not.toHaveProperty('password');

      const decoded = jwt.verify(res.body.token, 'test-jwt-secret-key') as jwt.JwtPayload;
      expect(decoded.userId).toBe(res.body.user.id);
      expect(decoded.email).toBe('alice@example.com');
      expect(decoded.role).toBe('user');
    });

    it('stores a hashed password in the database rather than plaintext', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Bob Smith',
          email: 'bob@example.com',
          password: 'SuperSecretPassword'
        });

      const row = ctx.db
        .prepare('SELECT password_hash FROM users WHERE email = ?')
        .get('bob@example.com') as { password_hash: string } | undefined;

      expect(row).toBeDefined();
      expect(row!.password_hash).not.toBe('SuperSecretPassword');
      expect(row!.password_hash.startsWith('$2')).toBe(true);
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice',
          email: 'dup@example.com',
          password: 'Password123!'
        });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Clone',
          email: 'dup@example.com',
          password: 'Password123!'
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already exists|already registered/i);
    });

    it('rejects invalid payload (missing name, invalid email, short password) with 400', async () => {
      const badEmail = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', email: 'not-an-email', password: 'Password123' });
      expect(badEmail.status).toBe(400);

      const shortPwd = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', email: 'valid@example.com', password: '123' });
      expect(shortPwd.status).toBe(400);

      const emptyName = await request(app)
        .post('/api/auth/register')
        .send({ name: '', email: 'valid@example.com', password: 'Password123' });
      expect(emptyName.status).toBe(400);
    });

    it('ignores arbitrary role escalation and creates a standard user', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Sneaky User',
          email: 'sneaky@example.com',
          password: 'Password123!',
          role: 'admin'
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Jane Doe',
          email: 'jane@example.com',
          password: 'SecurePassword1'
        });
    });

    it('logs in with valid credentials and returns 200 with JWT token', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'jane@example.com',
          password: 'SecurePassword1'
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).toMatchObject({
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'user'
      });
      expect(res.body.user).not.toHaveProperty('passwordHash');
    });

    it('rejects wrong password with 401 Unauthorized', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'jane@example.com',
          password: 'WrongPassword!'
        });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('rejects unknown email with 401 Unauthorized', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nobody@example.com',
          password: 'SecurePassword1'
        });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('rejects malformed login payload with 400 Bad Request', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'bad-email',
          password: ''
        });

      expect(res.status).toBe(400);
    });
  });
});
