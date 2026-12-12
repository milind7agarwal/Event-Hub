import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { ValidationError } from '../errors/AppError.js';
import type { EventService } from '../services/eventService.js';

const isoDateSchema = z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
  message: 'Invalid date/time format'
});

const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required').max(50),
  name: z.string().trim().min(1, 'Event name is required').max(150),
  venue: z.string().trim().min(1, 'Venue is required').max(150),
  category: z.string().trim().min(1, 'Category is required').max(50),
  dateTime: isoDateSchema,
  ticketPrice: z.number().min(0, 'Ticket price must be non-negative'),
  seatsAvailable: z
    .number()
    .int('Seats available must be a whole number')
    .min(0, 'Seats available must be non-negative')
});

const updateEventSchema = createEventSchema.partial();

function parsePositiveId(rawId: string): number {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError('Invalid event ID');
  }
  return id;
}

function parseOptionalNumber(raw: unknown, fieldName: string): number | undefined {
  if (raw === undefined || raw === '') {
    return undefined;
  }
  const num = Number(raw);
  if (Number.isNaN(num)) {
    throw new ValidationError(`${fieldName} must be a valid number`);
  }
  return num;
}

function parseOptionalDate(raw: unknown, fieldName: string): string | undefined {
  if (raw === undefined || raw === '') {
    return undefined;
  }
  const str = String(raw);
  if (Number.isNaN(Date.parse(str))) {
    throw new ValidationError(`${fieldName} must be a valid date`);
  }
  return str;
}

/**
 * HTTP controller for event management and search endpoints.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const parsed = createEventSchema.parse(req.body);
      const created = this.eventService.createEvent(parsed);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  };

  list = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'admin';
      const events = this.eventService.listEvents(includePast);
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  };

  search = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'admin';
      const events = this.eventService.searchEvents({
        q: typeof req.query.q === 'string' && req.query.q.trim() ? req.query.q : undefined,
        name: typeof req.query.name === 'string' && req.query.name.trim() ? req.query.name : undefined,
        venue: typeof req.query.venue === 'string' && req.query.venue.trim() ? req.query.venue : undefined,
        category:
          typeof req.query.category === 'string' && req.query.category.trim()
            ? req.query.category
            : undefined,
        startDate: parseOptionalDate(req.query.startDate, 'startDate'),
        endDate: parseOptionalDate(req.query.endDate, 'endDate'),
        minPrice: parseOptionalNumber(req.query.minPrice, 'minPrice'),
        maxPrice: parseOptionalNumber(req.query.maxPrice, 'maxPrice'),
        includePast
      });
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  };

  update = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = parsePositiveId(String(req.params.id));
      const parsed = updateEventSchema.parse(req.body);
      const updated = this.eventService.updateEvent(id, parsed);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  };

  delete = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = parsePositiveId(String(req.params.id));
      this.eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  };
}
