import type { AppDatabase } from '../db/database.js';
import type { BookingEntity, BookingStatus, BookingWithEvent } from '../types/index.js';

export interface CreateBookingInput {
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
}

export interface IBookingRepository {
  create(input: CreateBookingInput): BookingEntity;
  findById(id: number): BookingEntity | undefined;
  findByUserIdWithEvent(userId: number): BookingWithEvent[];
  markCancelled(id: number): BookingEntity | undefined;
}

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: string;
  event_date_time: string;
  ticket_price: number;
}

function mapRowToBooking(row: BookingRow): BookingEntity {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    bookedAt: row.booked_at,
    status: row.status
  };
}

function mapRowToBookingWithEvent(row: BookingWithEventRow): BookingWithEvent {
  return {
    ...mapRowToBooking(row),
    eventCode: row.event_code,
    eventName: row.event_name,
    eventVenue: row.event_venue,
    eventCategory: row.event_category,
    eventDateTime: row.event_date_time,
    ticketPrice: row.ticket_price
  };
}

/**
 * SQLite-backed repository for ticket bookings.
 */
export class SqliteBookingRepository implements IBookingRepository {
  constructor(private readonly db: AppDatabase) {}

  create(input: CreateBookingInput): BookingEntity {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
         VALUES (?, ?, ?, ?, ?, 'confirmed')`
      )
      .run(input.userId, input.eventId, input.tickets, input.totalPrice, input.bookedAt);

    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): BookingEntity | undefined {
    const row = this.db
      .prepare('SELECT * FROM bookings WHERE id = ?')
      .get(id) as BookingRow | undefined;
    return row ? mapRowToBooking(row) : undefined;
  }

  findByUserIdWithEvent(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT
          b.id,
          b.user_id,
          b.event_id,
          b.tickets,
          b.total_price,
          b.booked_at,
          b.status,
          e.event_code,
          e.name AS event_name,
          e.venue AS event_venue,
          e.category AS event_category,
          e.date_time AS event_date_time,
          e.ticket_price
         FROM bookings b
         INNER JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC, b.id DESC`
      )
      .all(userId) as BookingWithEventRow[];

    return rows.map(mapRowToBookingWithEvent);
  }

  markCancelled(id: number): BookingEntity | undefined {
    const result = this.db
      .prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'")
      .run(id);

    if (result.changes === 0) {
      return undefined;
    }
    return this.findById(id);
  }
}
