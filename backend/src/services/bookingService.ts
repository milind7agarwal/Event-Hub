import type { AppDatabase } from '../db/database.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../errors/AppError.js';
import type { IBookingRepository } from '../repositories/bookingRepository.js';
import type { IEventRepository } from '../repositories/eventRepository.js';
import type { BookingEntity, BookingWithEvent, EventEntity } from '../types/index.js';

/**
 * Handles atomic ticket booking, seat additions, and booking cancellations.
 */
export class BookingService {
  constructor(
    private readonly db: AppDatabase,
    private readonly eventRepository: IEventRepository,
    private readonly bookingRepository: IBookingRepository
  ) {}

  bookTickets(userId: number, eventId: number, tickets: number): BookingEntity {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError('Number of tickets must be a whole number of at least 1');
    }

    const executeBooking = this.db.transaction(() => {
      const event = this.eventRepository.findById(eventId);
      if (!event) {
        throw new NotFoundError(`Event with id ${eventId} not found`);
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new ValidationError('Cannot book tickets for a past event');
      }

      const updatedEvent = this.eventRepository.decrementSeatsIfAvailable(eventId, tickets);
      if (!updatedEvent) {
        throw new ValidationError(
          `Not enough seats available. Requested ${tickets}, available ${event.seatsAvailable}`
        );
      }

      const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));
      return this.bookingRepository.create({
        userId,
        eventId,
        tickets,
        totalPrice,
        bookedAt: new Date().toISOString()
      });
    });

    return executeBooking();
  }

  addSeats(eventId: number, seats: number): EventEntity {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new ValidationError('Seats to add must be a whole number of at least 1');
    }

    const updated = this.eventRepository.incrementSeats(eventId, seats);
    if (!updated) {
      throw new NotFoundError(`Event with id ${eventId} not found`);
    }
    return updated;
  }

  getUserBookings(userId: number): BookingWithEvent[] {
    return this.bookingRepository.findByUserIdWithEvent(userId);
  }

  cancelBooking(userId: number, bookingId: number): BookingEntity {
    const executeCancellation = this.db.transaction(() => {
      const booking = this.bookingRepository.findById(bookingId);
      if (!booking) {
        throw new NotFoundError(`Booking with id ${bookingId} not found`);
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (booking.status === 'cancelled') {
        throw new ValidationError('Booking is already cancelled');
      }

      const event = this.eventRepository.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError(`Event with id ${booking.eventId} not found`);
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new ValidationError('Cannot cancel a booking after the event has started');
      }

      const cancelled = this.bookingRepository.markCancelled(bookingId);
      if (!cancelled) {
        throw new ValidationError('Booking is already cancelled');
      }

      this.eventRepository.incrementSeats(booking.eventId, booking.tickets);
      return cancelled;
    });

    return executeCancellation();
  }
}
