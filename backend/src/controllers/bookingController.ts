import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { BookingService } from '../services/bookingService.js';
import { parsePositiveId } from '../utils/validation.js';

const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'tickets must be a whole number of at least 1' })
    .int('tickets must be a whole number')
    .min(1, 'tickets must be at least 1')
});

const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'seats must be a whole number of at least 1' })
    .int('seats must be a whole number')
    .min(1, 'seats must be at least 1')
});

/**
 * HTTP controller for booking tickets, adding seats, and cancelling bookings.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const eventId = parsePositiveId(String(req.params.id), 'event');
      const parsed = bookTicketsSchema.parse(req.body);
      const booking = this.bookingService.bookTickets(req.user!.userId, eventId, parsed.tickets);
      res.status(201).json(booking);
    } catch (err) {
      next(err);
    }
  };

  addSeats = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const eventId = parsePositiveId(String(req.params.id), 'event');
      const parsed = addSeatsSchema.parse(req.body);
      const updatedEvent = this.bookingService.addSeats(eventId, parsed.seats);
      res.status(200).json(updatedEvent);
    } catch (err) {
      next(err);
    }
  };

  myBookings = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const bookings = this.bookingService.getUserBookings(req.user!.userId);
      res.status(200).json(bookings);
    } catch (err) {
      next(err);
    }
  };

  cancel = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const bookingId = parsePositiveId(String(req.params.id), 'booking');
      const cancelled = this.bookingService.cancelBooking(req.user!.userId, bookingId);
      res.status(200).json(cancelled);
    } catch (err) {
      next(err);
    }
  };
}
