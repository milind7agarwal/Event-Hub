import { ConflictError, NotFoundError } from '../errors/AppError.js';
import type {
  CreateEventInput,
  EventSearchFilters,
  IEventRepository,
  UpdateEventInput
} from '../repositories/eventRepository.js';
import type { EventEntity } from '../types/index.js';

/**
 * Encapsulates event business rules including uniqueness of event codes and filtering.
 */
export class EventService {
  constructor(private readonly eventRepository: IEventRepository) {}

  createEvent(input: CreateEventInput): EventEntity {
    const existing = this.eventRepository.findByEventCode(input.eventCode);
    if (existing) {
      throw new ConflictError(`Event code '${input.eventCode}' already exists`);
    }
    return this.eventRepository.create(input);
  }

  listEvents(includePast = false): EventEntity[] {
    if (includePast) {
      return this.eventRepository.findAll();
    }
    return this.eventRepository.findUpcoming(new Date().toISOString());
  }

  searchEvents(filters: EventSearchFilters): EventEntity[] {
    return this.eventRepository.search(filters, new Date().toISOString());
  }

  updateEvent(id: number, input: UpdateEventInput): EventEntity {
    const current = this.eventRepository.findById(id);
    if (!current) {
      throw new NotFoundError(`Event with id ${id} not found`);
    }

    if (input.eventCode !== undefined) {
      const collision = this.eventRepository.findByEventCode(input.eventCode);
      if (collision && collision.id !== id) {
        throw new ConflictError(`Event code '${input.eventCode}' already exists`);
      }
    }

    return this.eventRepository.update(id, input)!;
  }

  deleteEvent(id: number): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError(`Event with id ${id} not found`);
    }
  }
}
