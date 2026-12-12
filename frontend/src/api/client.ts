import type {
  AuthResponse,
  BookingItem,
  EventFormValues,
  EventItem,
  EventSearchParams
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>)
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error || `Request failed with status ${res.status}`, res.status);
  }

  return data as T;
}

export const authApi = {
  register(name: string, email: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });
  },
  login(email: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  }
};

export const eventsApi = {
  list(token: string, includePast = false): Promise<EventItem[]> {
    const query = includePast ? '?includePast=true' : '';
    return request<EventItem[]>(`/api/events${query}`, {}, token);
  },
  search(token: string, params: EventSearchParams): Promise<EventItem[]> {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '' && value !== false) {
        searchParams.set(key, String(value));
      }
    });
    const query = searchParams.toString();
    return request<EventItem[]>(`/api/events/search${query ? `?${query}` : ''}`, {}, token);
  },
  create(token: string, payload: EventFormValues): Promise<EventItem> {
    return request<EventItem>(
      '/api/events',
      {
        method: 'POST',
        body: JSON.stringify(payload)
      },
      token
    );
  },
  update(token: string, id: number, payload: Partial<EventFormValues>): Promise<EventItem> {
    return request<EventItem>(
      `/api/events/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload)
      },
      token
    );
  },
  remove(token: string, id: number): Promise<{ message: string }> {
    return request<{ message: string }>(
      `/api/events/${id}`,
      {
        method: 'DELETE'
      },
      token
    );
  },
  book(token: string, eventId: number, tickets: number): Promise<BookingItem> {
    return request<BookingItem>(
      `/api/events/${eventId}/book`,
      {
        method: 'POST',
        body: JSON.stringify({ tickets })
      },
      token
    );
  },
  addSeats(token: string, eventId: number, seats: number): Promise<EventItem> {
    return request<EventItem>(
      `/api/events/${eventId}/add-seats`,
      {
        method: 'POST',
        body: JSON.stringify({ seats })
      },
      token
    );
  }
};

export const bookingsApi = {
  myBookings(token: string): Promise<BookingItem[]> {
    return request<BookingItem[]>('/api/bookings/me', {}, token);
  },
  cancel(token: string, bookingId: number): Promise<BookingItem> {
    return request<BookingItem>(
      `/api/bookings/${bookingId}/cancel`,
      {
        method: 'POST'
      },
      token
    );
  }
};
