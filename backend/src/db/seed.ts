import bcrypt from 'bcryptjs';
import { createDatabase, type AppDatabase } from './database.js';
import path from 'node:path';

/**
 * Seeds default demo accounts (admin and standard user) and sample upcoming events
 * when the database has no existing users.
 */
export function seedDatabase(db: AppDatabase): void {
  const userCountRow = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (userCountRow.count > 0) {
    return;
  }

  const now = new Date().toISOString();
  const adminPasswordHash = bcrypt.hashSync('Admin@123', 10);
  const userPasswordHash = bcrypt.hashSync('User@123', 10);

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  insertUser.run('EventHub Admin', 'admin@eventhub.com', adminPasswordHash, 'admin', now);
  const regularUserRes = insertUser.run('Alex Rivera', 'user@eventhub.com', userPasswordHash, 'user', now);

  const daysFromNow = (days: number, hour = 19): string => {
    const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    date.setUTCHours(hour, 0, 0, 0);
    return date.toISOString();
  };

  const sampleEvents = [
    {
      eventCode: 'CONC-2026-01',
      name: 'Neon Horizons Electronic Live',
      venue: 'Starlight Arena, San Francisco',
      category: 'concert',
      dateTime: daysFromNow(6, 20),
      ticketPrice: 89.0,
      seatsAvailable: 140
    },
    {
      eventCode: 'CONF-2026-02',
      name: 'Global Cloud & AI Engineering Summit',
      venue: 'Moscone West, San Francisco',
      category: 'conference',
      dateTime: daysFromNow(12, 9),
      ticketPrice: 249.0,
      seatsAvailable: 320
    },
    {
      eventCode: 'SPRT-2026-03',
      name: 'Bay Area Premier Championship Finals',
      venue: 'Oracle Waterfront Stadium',
      category: 'sports',
      dateTime: daysFromNow(18, 18),
      ticketPrice: 125.0,
      seatsAvailable: 45
    },
    {
      eventCode: 'THTR-2026-04',
      name: 'The Glass Orchestra: Broadway Tour',
      venue: 'Grand Civic Playhouse',
      category: 'theatre',
      dateTime: daysFromNow(24, 19),
      ticketPrice: 95.0,
      seatsAvailable: 0
    },
    {
      eventCode: 'CONC-2026-05',
      name: 'Acoustic Sunset Sessions',
      venue: 'Botanical Amphitheatre',
      category: 'concert',
      dateTime: daysFromNow(30, 17),
      ticketPrice: 55.0,
      seatsAvailable: 85
    },
    {
      eventCode: 'CONF-2026-06',
      name: 'Design Systems & Product Craft Day',
      venue: 'Pier 27 Pavilion',
      category: 'conference',
      dateTime: daysFromNow(40, 10),
      ticketPrice: 160.0,
      seatsAvailable: 200
    }
  ];

  const insertEvent = db.prepare(
    `INSERT INTO events (
      event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  let firstEventId = 0;
  sampleEvents.forEach((evt, idx) => {
    const res = insertEvent.run(
      evt.eventCode,
      evt.name,
      evt.venue,
      evt.category,
      evt.dateTime,
      evt.ticketPrice,
      evt.seatsAvailable,
      now,
      now
    );
    if (idx === 0) {
      firstEventId = Number(res.lastInsertRowid);
    }
  });

  // Seed one initial confirmed booking for demo regular user
  if (firstEventId > 0) {
    db.prepare(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
       VALUES (?, ?, ?, ?, ?, 'confirmed')`
    ).run(Number(regularUserRes.lastInsertRowid), firstEventId, 2, 178.0, now);
    db.prepare('UPDATE events SET seats_available = seats_available - 2 WHERE id = ?').run(
      firstEventId
    );
  }
}

// Allow running directly via `npm run seed`
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]).endsWith(path.join('db', 'seed.ts'));

if (isDirectRun) {
  const dbPath = process.env.DATABASE_PATH || path.resolve(process.cwd(), 'data', 'events.db');
  const db = createDatabase(dbPath);
  seedDatabase(db);
  db.close();
  console.log(`Database seeded successfully at ${dbPath}`);
}
