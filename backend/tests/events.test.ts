import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { createTestDb, type TestDbContext } from './helpers/testDb.js';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

function createAuthToken(
  ctx: TestDbContext,
  options: { name: string; email: string; role: 'user' | 'admin' }
): { token: string; userId: number } {
  const passwordHash = bcrypt.hashSync('Password123!', 4);
  const now = new Date().toISOString();
  const result = ctx.db
    .prepare(
      'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'
    )
    .run(options.name, options.email, passwordHash, options.role, now);

  const userId = Number(result.lastInsertRowid);
  const token = jwt.sign(
    { userId, email: options.email, role: options.role },
    process.env.JWT_SECRET!,
    { expiresIn: '1h' }
  );
  return { token, userId };
}

describe('Events API (/api/events)', () => {
  let ctx: TestDbContext;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-jwt-secret-key';
    ctx = createTestDb('events');
    app = createApp(ctx.db);
    adminToken = createAuthToken(ctx, {
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'admin'
    }).token;
    userToken = createAuthToken(ctx, {
      name: 'Regular User',
      email: 'user@example.com',
      role: 'user'
    }).token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated requests to GET /api/events with 401', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('rejects non-admin user on POST /api/events with 403 Forbidden', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CONF-2026',
          name: 'Tech Summit',
          venue: 'Convention Center',
          category: 'conference',
          dateTime: futureIso(10),
          ticketPrice: 120,
          seatsAvailable: 100
        });

      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/events (Admin)', () => {
    it('creates a new event and returns 201', async () => {
      const dateTime = futureIso(15);
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'ROCK-001',
          name: 'Midnight Rock Live',
          venue: 'Madison Arena',
          category: 'concert',
          dateTime,
          ticketPrice: 85.5,
          seatsAvailable: 250
        });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        eventCode: 'ROCK-001',
        name: 'Midnight Rock Live',
        venue: 'Madison Arena',
        category: 'concert',
        dateTime,
        ticketPrice: 85.5,
        seatsAvailable: 250
      });
      expect(res.body).toHaveProperty('id');
    });

    it('rejects duplicate eventCode with 409 Conflict', async () => {
      const payload = {
        eventCode: 'UNIQ-100',
        name: 'First Event',
        venue: 'Hall A',
        category: 'conference',
        dateTime: futureIso(5),
        ticketPrice: 50,
        seatsAvailable: 40
      };

      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);
      expect(first.status).toBe(201);

      const second = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Duplicate Code Event' });

      expect(second.status).toBe(409);
      expect(second.body.error).toMatch(/event code/i);
    });

    it('rejects negative ticketPrice or negative seatsAvailable with 400', async () => {
      const badPrice = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-1',
          name: 'Bad Event',
          venue: 'Hall',
          category: 'sports',
          dateTime: futureIso(5),
          ticketPrice: -10,
          seatsAvailable: 20
        });
      expect(badPrice.status).toBe(400);

      const badSeats = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-2',
          name: 'Bad Seats Event',
          venue: 'Hall',
          category: 'sports',
          dateTime: futureIso(5),
          ticketPrice: 20,
          seatsAvailable: -5
        });
      expect(badSeats.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events sorted chronologically', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-1',
          name: 'Old Concert',
          venue: 'Old Hall',
          category: 'concert',
          dateTime: pastIso(2),
          ticketPrice: 40,
          seatsAvailable: 10
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-2',
          name: 'Later Conference',
          venue: 'Tech Park',
          category: 'conference',
          dateTime: futureIso(20),
          ticketPrice: 150,
          seatsAvailable: 80
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-1',
          name: 'Soon Theatre',
          venue: 'City Stage',
          category: 'theatre',
          dateTime: futureIso(3),
          ticketPrice: 60,
          seatsAvailable: 50
        });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(2);
      expect(res.body[0].eventCode).toBe('FUT-1');
      expect(res.body[1].eventCode).toBe('FUT-2');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const events = [
        {
          eventCode: 'CONC-1',
          name: 'Symphony Under Stars',
          venue: 'Grand Amphitheatre',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 75,
          seatsAvailable: 100
        },
        {
          eventCode: 'CONF-1',
          name: 'AI Builders Conf',
          venue: 'Metro Hub',
          category: 'conference',
          dateTime: futureIso(12),
          ticketPrice: 200,
          seatsAvailable: 300
        },
        {
          eventCode: 'SPRT-1',
          name: 'Championship Finals',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureIso(25),
          ticketPrice: 120,
          seatsAvailable: 500
        }
      ];

      for (const evt of events) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('filters by name, venue, and category', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=Symphony')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body).toHaveLength(1);
      expect(byName.body[0].eventCode).toBe('CONC-1');

      const byVenue = await request(app)
        .get('/api/events/search?venue=Metro')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body).toHaveLength(1);
      expect(byVenue.body[0].eventCode).toBe('CONF-1');

      const byCat = await request(app)
        .get('/api/events/search?category=sports')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCat.status).toBe(200);
      expect(byCat.body).toHaveLength(1);
      expect(byCat.body[0].eventCode).toBe('SPRT-1');
    });

    it('filters by price range and date range', async () => {
      const byPrice = await request(app)
        .get('/api/events/search?minPrice=100&maxPrice=210')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CONF-1',
        'SPRT-1'
      ]);

      const start = futureIso(10);
      const end = futureIso(15);
      const byDate = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.status).toBe(200);
      expect(byDate.body).toHaveLength(1);
      expect(byDate.body[0].eventCode).toBe('CONF-1');
    });
  });

  describe('PUT /api/events/:id (Admin)', () => {
    it('updates an event while allowing the same eventCode, and rejects colliding eventCode', async () => {
      const e1 = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-A',
          name: 'Event A',
          venue: 'Venue A',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 50,
          seatsAvailable: 100
        });

      const e2 = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-B',
          name: 'Event B',
          venue: 'Venue B',
          category: 'theatre',
          dateTime: futureIso(6),
          ticketPrice: 70,
          seatsAvailable: 80
        });

      const validUpdate = await request(app)
        .put(`/api/events/${e1.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-A',
          name: 'Event A Updated',
          ticketPrice: 65
        });

      expect(validUpdate.status).toBe(200);
      expect(validUpdate.body.name).toBe('Event A Updated');
      expect(validUpdate.body.ticketPrice).toBe(65);

      const conflictUpdate = await request(app)
        .put(`/api/events/${e1.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: e2.body.eventCode });

      expect(conflictUpdate.status).toBe(409);
    });

    it('forbids non-admin updates with 403 and returns 404 for missing event', async () => {
      const nonAdminRes = await request(app)
        .put('/api/events/999')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(nonAdminRes.status).toBe(403);

      const notFoundRes = await request(app)
        .put('/api/events/999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Missing' });
      expect(notFoundRes.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id (Admin)', () => {
    it('deletes an event for admin and forbids non-admin', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-1',
          name: 'Disposable Event',
          venue: 'Pop-up Hall',
          category: 'other',
          dateTime: futureIso(8),
          ticketPrice: 25,
          seatsAvailable: 30
        });

      const forbidden = await request(app)
        .delete(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(forbidden.status).toBe(403);

      const deleted = await request(app)
        .delete(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleted.status).toBe(200);

      const listAfter = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listAfter.body).toHaveLength(0);
    });
  });
});
