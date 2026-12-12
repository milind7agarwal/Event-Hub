import type { AppDatabase } from '../db/database.js';
import type { EventEntity } from '../types/index.js';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventInput = Partial<CreateEventInput>;

export interface EventSearchFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

export interface IEventRepository {
  create(input: CreateEventInput): EventEntity;
  findById(id: number): EventEntity | undefined;
  findByEventCode(eventCode: string): EventEntity | undefined;
  findUpcoming(nowIso: string): EventEntity[];
  findAll(): EventEntity[];
  search(filters: EventSearchFilters, nowIso: string): EventEntity[];
  update(id: number, input: UpdateEventInput): EventEntity | undefined;
  delete(id: number): boolean;
  incrementSeats(id: number, amount: number): EventEntity | undefined;
  decrementSeatsIfAvailable(id: number, tickets: number): EventEntity | undefined;
}

interface EventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

function mapRowToEvent(row: EventRow): EventEntity {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: row.ticket_price,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

/**
 * SQLite-backed repository for events management and querying.
 */
export class SqliteEventRepository implements IEventRepository {
  constructor(private readonly db: AppDatabase) {}

  create(input: CreateEventInput): EventEntity {
    const now = new Date().toISOString();
    const result = this.db
      .prepare(
        `INSERT INTO events (
          event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.eventCode.trim(),
        input.name.trim(),
        input.venue.trim(),
        input.category.trim().toLowerCase(),
        new Date(input.dateTime).toISOString(),
        input.ticketPrice,
        input.seatsAvailable,
        now,
        now
      );

    return this.findById(Number(result.lastInsertRowid))!;
  }

  findById(id: number): EventEntity | undefined {
    const row = this.db
      .prepare('SELECT * FROM events WHERE id = ?')
      .get(id) as EventRow | undefined;
    return row ? mapRowToEvent(row) : undefined;
  }

  findByEventCode(eventCode: string): EventEntity | undefined {
    const row = this.db
      .prepare('SELECT * FROM events WHERE LOWER(event_code) = LOWER(?)')
      .get(eventCode.trim()) as EventRow | undefined;
    return row ? mapRowToEvent(row) : undefined;
  }

  findUpcoming(nowIso: string): EventEntity[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC')
      .all(nowIso) as EventRow[];
    return rows.map(mapRowToEvent);
  }

  findAll(): EventEntity[] {
    const rows = this.db
      .prepare('SELECT * FROM events ORDER BY date_time ASC')
      .all() as EventRow[];
    return rows.map(mapRowToEvent);
  }

  search(filters: EventSearchFilters, nowIso: string): EventEntity[] {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!filters.includePast) {
      conditions.push('date_time > ?');
      params.push(nowIso);
    }

    if (filters.q) {
      conditions.push('(LOWER(name) LIKE LOWER(?) OR LOWER(venue) LIKE LOWER(?) OR LOWER(event_code) LIKE LOWER(?))');
      const pattern = `%${filters.q.trim()}%`;
      params.push(pattern, pattern, pattern);
    }

    if (filters.name) {
      conditions.push('LOWER(name) LIKE LOWER(?)');
      params.push(`%${filters.name.trim()}%`);
    }

    if (filters.venue) {
      conditions.push('LOWER(venue) LIKE LOWER(?)');
      params.push(`%${filters.venue.trim()}%`);
    }

    if (filters.category) {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(filters.category.trim());
    }

    if (filters.startDate) {
      conditions.push('date_time >= ?');
      params.push(new Date(filters.startDate).toISOString());
    }

    if (filters.endDate) {
      conditions.push('date_time <= ?');
      params.push(new Date(filters.endDate).toISOString());
    }

    if (filters.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${whereClause} ORDER BY date_time ASC`)
      .all(...params) as EventRow[];

    return rows.map(mapRowToEvent);
  }

  update(id: number, input: UpdateEventInput): EventEntity | undefined {
    const existing = this.findById(id);
    if (!existing) {
      return undefined;
    }

    const updatedAt = new Date().toISOString();
    const nextEventCode = input.eventCode !== undefined ? input.eventCode.trim() : existing.eventCode;
    const nextName = input.name !== undefined ? input.name.trim() : existing.name;
    const nextVenue = input.venue !== undefined ? input.venue.trim() : existing.venue;
    const nextCategory =
      input.category !== undefined ? input.category.trim().toLowerCase() : existing.category;
    const nextDateTime =
      input.dateTime !== undefined ? new Date(input.dateTime).toISOString() : existing.dateTime;
    const nextPrice = input.ticketPrice !== undefined ? input.ticketPrice : existing.ticketPrice;
    const nextSeats =
      input.seatsAvailable !== undefined ? input.seatsAvailable : existing.seatsAvailable;

    this.db
      .prepare(
        `UPDATE events
         SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?, ticket_price = ?, seats_available = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        nextEventCode,
        nextName,
        nextVenue,
        nextCategory,
        nextDateTime,
        nextPrice,
        nextSeats,
        updatedAt,
        id
      );

    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return result.changes > 0;
  }

  incrementSeats(id: number, amount: number): EventEntity | undefined {
    const updatedAt = new Date().toISOString();
    const result = this.db
      .prepare(
        'UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?'
      )
      .run(amount, updatedAt, id);

    if (result.changes === 0) {
      return undefined;
    }
    return this.findById(id);
  }

  decrementSeatsIfAvailable(id: number, tickets: number): EventEntity | undefined {
    const updatedAt = new Date().toISOString();
    const result = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available - ?, updated_at = ?
         WHERE id = ? AND seats_available >= ?`
      )
      .run(tickets, updatedAt, id, tickets);

    if (result.changes === 0) {
      return undefined;
    }
    return this.findById(id);
  }
}
