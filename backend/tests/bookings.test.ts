import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import {
  createTestAuthToken,
  createTestDb,
  futureIso,
  pastIso,
  type TestDbContext
} from './helpers/testDb.js';

describe('Bookings & Seat Management API', () => {
  let ctx: TestDbContext;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let aliceToken: string;
  let bobToken: string;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-jwt-secret-key';
    ctx = createTestDb('bookings');
    app = createApp(ctx.db);
    adminToken = createTestAuthToken(ctx, {
      name: 'Admin',
      email: 'admin@example.com',
      role: 'admin'
    }).token;
    aliceToken = createTestAuthToken(ctx, {
      name: 'Alice',
      email: 'alice@example.com',
      role: 'user'
    }).token;
    bobToken = createTestAuthToken(ctx, {
      name: 'Bob',
      email: 'bob@example.com',
      role: 'user'
    }).token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  async function seedEvent(overrides: Partial<Record<string, unknown>> = {}) {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SHOW-001',
        name: 'Jazz Night',
        venue: 'Blue Note Club',
        category: 'concert',
        dateTime: futureIso(7),
        ticketPrice: 45,
        seatsAvailable: 10,
        ...overrides
      });
    return res.body;
  }

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice at booking time, and decrements seatsAvailable', async () => {
      const event = await seedEvent({ ticketPrice: 50, seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body).toMatchObject({
        eventId: event.id,
        tickets: 3,
        totalPrice: 150,
        status: 'confirmed'
      });
      expect(bookRes.body).toHaveProperty('bookedAt');

      // Check seats decreased
      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(listRes.body[0].seatsAvailable).toBe(7);

      // Admin updates event price later; existing booking totalPrice must stay 150
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 99 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(myBookings.body[0].totalPrice).toBe(150);
    });

    it('rejects non-integer, zero, or negative ticket counts without changing seats', async () => {
      const event = await seedEvent({ seatsAvailable: 10 });

      for (const badTickets of [0, -2, 1.5, 'two']) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send({ tickets: badTickets });
        expect(res.status).toBe(400);
      }

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(listRes.body[0].seatsAvailable).toBe(10);
    });

    it('rejects booking when requested tickets exceed seatsAvailable without changing seats', async () => {
      const event = await seedEvent({ seatsAvailable: 4 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 5 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/not enough seats|seats available/i);

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(listRes.body[0].seatsAvailable).toBe(4);
    });

    it('rejects booking a past event with 400', async () => {
      const pastEvent = await seedEvent({
        eventCode: 'PAST-EVT',
        dateTime: pastIso(1),
        seatsAvailable: 20
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|already started/i);
    });

    it('returns 404 when booking a non-existent event', async () => {
      const res = await request(app)
        .post('/api/events/9999/book')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats (Admin)', () => {
    it('adds seats to an event for admin and rejects non-admin or invalid seat counts', async () => {
      const event = await seedEvent({ seatsAvailable: 10 });

      const forbidden = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ seats: 50 });
      expect(forbidden.status).toBe(403);

      const badSeats = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badSeats.status).toBe(400);

      const ok = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(ok.status).toBe(200);
      expect(ok.body.seatsAvailable).toBe(60);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      const event = await seedEvent({ name: 'Design Conf', seatsAvailable: 20 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 3 });

      const aliceBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(aliceBookings.status).toBe(200);
      expect(aliceBookings.body).toHaveLength(1);
      expect(aliceBookings.body[0]).toMatchObject({
        tickets: 2,
        status: 'confirmed',
        eventName: 'Design Conf',
        eventCode: 'SHOW-001'
      });
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a booking, restores seatsAvailable, and rejects double cancellation', async () => {
      const event = await seedEvent({ seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe('cancelled');

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventsRes.body[0].seatsAvailable).toBe(10);

      const doubleCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(doubleCancel.status).toBe(400);
      expect(doubleCancel.body.error).toMatch(/already cancelled/i);
    });

    it('prevents another user from cancelling someone else booking with 403', async () => {
      const event = await seedEvent({ seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      const bobCancel = await request(app)
        .post(`/api/bookings/${bookRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${bobToken}`);

      expect(bobCancel.status).toBe(403);
    });

    it('rejects cancelling a booking once the event has started', async () => {
      const event = await seedEvent({
        eventCode: 'SOON-EVT',
        dateTime: futureIso(2),
        seatsAvailable: 10
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      // Simulate event time having passed
      ctx.db
        .prepare('UPDATE events SET date_time = ? WHERE id = ?')
        .run(pastIso(1), event.id);

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|passed/i);
    });
  });
});
