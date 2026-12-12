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

describe('API Edge Cases & Validation', () => {
  let ctx: TestDbContext;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-jwt-secret-key';
    ctx = createTestDb('edge');
    app = createApp(ctx.db);
    adminToken = createTestAuthToken(ctx, {
      name: 'Admin',
      email: 'admin@example.com',
      role: 'admin'
    }).token;
    userToken = createTestAuthToken(ctx, {
      name: 'User',
      email: 'user@example.com',
      role: 'user'
    }).token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('responds to GET /api/health with status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('rejects invalid or malformed JWT tokens with 401', async () => {
    const res = await request(app)
      .get('/api/events')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(res.status).toBe(401);

    const emptyBearer = await request(app)
      .get('/api/events')
      .set('Authorization', 'Bearer ');
    expect(emptyBearer.status).toBe(401);
  });

  it('validates route IDs and search query parameters', async () => {
    const badEventId = await request(app)
      .delete('/api/events/not-a-number')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badEventId.status).toBe(400);

    const badBookingId = await request(app)
      .post('/api/bookings/abc/cancel')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badBookingId.status).toBe(400);

    const badSearchPrice = await request(app)
      .get('/api/events/search?minPrice=abc')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badSearchPrice.status).toBe(400);

    const badSearchDate = await request(app)
      .get('/api/events/search?startDate=invalid-date')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badSearchDate.status).toBe(400);
  });

  it('supports q parameter search and admin includePast=true', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PAST-99',
        name: 'Archived Gala',
        venue: 'Old Opera House',
        category: 'theatre',
        dateTime: pastIso(5),
        ticketPrice: 90,
        seatsAvailable: 10
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'UP-99',
        name: 'Future Gala',
        venue: 'Grand Hall',
        category: 'theatre',
        dateTime: futureIso(5),
        ticketPrice: 90,
        seatsAvailable: 10
      });

    const qSearch = await request(app)
      .get('/api/events/search?q=Grand')
      .set('Authorization', `Bearer ${userToken}`);
    expect(qSearch.status).toBe(200);
    expect(qSearch.body).toHaveLength(1);
    expect(qSearch.body[0].eventCode).toBe('UP-99');

    const userIncludePast = await request(app)
      .get('/api/events?includePast=true')
      .set('Authorization', `Bearer ${userToken}`);
    expect(userIncludePast.body).toHaveLength(1);

    const adminIncludePast = await request(app)
      .get('/api/events?includePast=true')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminIncludePast.body).toHaveLength(2);
  });

  it('returns 404 when deleting, adding seats, or cancelling missing resources', async () => {
    const delMissing = await request(app)
      .delete('/api/events/999')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delMissing.status).toBe(404);

    const addSeatsMissing = await request(app)
      .post('/api/events/999/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(addSeatsMissing.status).toBe(404);

    const cancelMissing = await request(app)
      .post('/api/bookings/999/cancel')
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelMissing.status).toBe(404);
  });
});
