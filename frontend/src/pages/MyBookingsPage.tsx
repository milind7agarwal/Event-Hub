import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { BookingItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/format';

interface MyBookingsPageProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function MyBookingsPage({ onNotify }: MyBookingsPageProps) {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await bookingsApi.myBookings(token);
      setBookings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (booking: BookingItem) => {
    if (!token) return;
    setCancellingId(booking.id);
    try {
      await bookingsApi.cancel(token, booking.id);
      onNotify(`Cancelled booking for "${booking.eventName}". Seats have been returned.`, 'success');
      await loadBookings();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to cancel booking', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const totalTickets = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
  const totalSpent = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">My Bookings</h1>
          <p className="text-sm text-slate-500">
            Review your ticket reservations and manage cancellations before event start time.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
        >
          <Ticket className="h-4 w-4" />
          Browse More Events
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Reservations
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{bookings.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Active Tickets
          </p>
          <p className="mt-1 text-2xl font-extrabold text-indigo-600">{totalTickets}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Active Spend
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600">
            {formatCurrency(totalSpent)}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ticket className="mx-auto mb-3 h-10 w-10 text-slate-300" />
          <p className="mb-1 text-lg font-semibold text-slate-800">No bookings yet</p>
          <p className="mb-4 text-sm text-slate-500">
            Reserve tickets from the events dashboard to see them here.
          </p>
          <Link
            to="/"
            className="inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Discover Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventStarted = new Date(booking.eventDateTime).getTime() <= Date.now();
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-sm md:flex-row md:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600">
                      {booking.eventCode}
                    </span>
                    {booking.status === 'confirmed' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirmed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500">
                        <XCircle className="h-3.5 w-3.5" />
                        Cancelled
                      </span>
                    )}
                    <span className="text-xs text-slate-400">
                      Booked on {formatEventDate(booking.bookedAt)}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">{booking.eventName}</h3>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      {formatEventDate(booking.eventDateTime)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      {booking.eventVenue}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-6 border-t border-slate-100 pt-4 md:border-t-0 md:pt-0">
                  <div className="text-left md:text-right">
                    <p className="text-sm font-medium text-slate-500">
                      {booking.tickets} {booking.tickets === 1 ? 'Ticket' : 'Tickets'}
                    </p>
                    <p className="text-xl font-extrabold text-slate-900">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel ? (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking)}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  ) : (
                    <span className="rounded-xl bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-400">
                      {booking.status === 'cancelled' ? 'Cancelled' : 'Event Started'}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
