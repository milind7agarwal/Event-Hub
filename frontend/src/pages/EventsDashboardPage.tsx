import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CalendarSearch, Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { eventsApi } from '../api/client';
import { BookTicketsModal } from '../components/BookTicketsModal';
import { EventCard } from '../components/EventCard';
import { useAuth } from '../context/AuthContext';
import type { EventItem } from '../types';

const CATEGORIES = ['all', 'concert', 'conference', 'sports', 'theatre', 'other'];

interface EventsDashboardPageProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function EventsDashboardPage({ onNotify }: EventsDashboardPageProps) {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Filter states
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [venue, setVenue] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchEvents = useCallback(
    async (useFilters = true) => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const hasFilters =
          useFilters &&
          (q.trim() ||
            category !== 'all' ||
            venue.trim() ||
            minPrice ||
            maxPrice ||
            startDate ||
            endDate);

        const data = hasFilters
          ? await eventsApi.search(token, {
              q: q.trim() || undefined,
              venue: venue.trim() || undefined,
              category: category !== 'all' ? category : undefined,
              minPrice: minPrice || undefined,
              maxPrice: maxPrice || undefined,
              startDate: startDate ? new Date(startDate).toISOString() : undefined,
              endDate: endDate ? new Date(`${endDate}T23:59:59`).toISOString() : undefined
            })
          : await eventsApi.list(token);

        setEvents(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load events');
      } finally {
        setLoading(false);
      }
    },
    [token, q, category, venue, minPrice, maxPrice, startDate, endDate]
  );

  useEffect(() => {
    fetchEvents(true);
  }, [category]); // Re-query immediately when category pill changes

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    fetchEvents(true);
  };

  const handleReset = () => {
    setQ('');
    setCategory('all');
    setVenue('');
    setMinPrice('');
    setMaxPrice('');
    setStartDate('');
    setEndDate('');
    if (token) {
      setLoading(true);
      eventsApi
        .list(token)
        .then(setEvents)
        .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load events'))
        .finally(() => setLoading(false));
    }
  };

  const handleConfirmBooking = async (eventId: number, tickets: number) => {
    if (!token) return;
    const booking = await eventsApi.book(token, eventId, tickets);
    onNotify(
      `Booked ${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''} successfully!`,
      'success'
    );
    await fetchEvents(true);
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 px-6 py-9 text-white shadow-lg sm:px-10">
        <div className="relative z-10 max-w-2xl">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider backdrop-blur-xs">
            <CalendarSearch className="h-3.5 w-3.5" />
            Upcoming Live Events
          </span>
          <h1 className="mb-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Find your next unforgettable moment
          </h1>
          <p className="text-sm text-indigo-100 sm:text-base">
            Filter by category, venue, price, or date range and lock in your seats immediately.
          </p>
        </div>
      </section>

      {/* Search & Filter Panel */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <form onSubmit={handleSearchSubmit} className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by event name, venue, or code..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowAdvanced((prev) => !prev)}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                  showAdvanced
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </button>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Filter className="h-4 w-4" />
                Apply
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                  category === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat === 'all' ? 'All Categories' : cat}
              </button>
            ))}
          </div>

          {/* Advanced Price & Date Range Filters */}
          {showAdvanced && (
            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Venue</label>
                <input
                  type="text"
                  placeholder="e.g. Arena"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Min Price ($)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Max Price ($)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="500"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">From Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">To Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}
        </form>
      </section>

      {/* Results Section */}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="mb-4 h-5 w-24 rounded bg-slate-200" />
              <div className="mb-3 h-6 w-3/4 rounded bg-slate-200" />
              <div className="mb-2 h-4 w-1/2 rounded bg-slate-100" />
              <div className="h-4 w-2/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="mb-1 text-lg font-semibold text-slate-800">No upcoming events found</p>
          <p className="mb-4 text-sm text-slate-500">
            Try clearing your search filters or check back later.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Show All Events
          </button>
        </div>
      ) : (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Showing {events.length} upcoming {events.length === 1 ? 'event' : 'events'}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
            ))}
          </div>
        </div>
      )}

      {selectedEvent && (
        <BookTicketsModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleConfirmBooking}
        />
      )}
    </div>
  );
}
