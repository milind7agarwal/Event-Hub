export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

export type PublicUser = Omit<User, 'passwordHash'>;

export interface JwtPayload {
  userId: number;
  email: string;
  role: UserRole;
}

export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre' | 'other';

export interface EventEntity {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingEntity {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface BookingWithEvent extends BookingEntity {
  eventCode: string;
  eventName: string;
  eventVenue: string;
  eventCategory: string;
  eventDateTime: string;
  ticketPrice: number;
}
