import { useCallback, useEffect, useState } from 'react';
import { Armchair, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { eventsApi } from '../api/client';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { EventFormModal } from '../components/EventFormModal';
import { useAuth } from '../context/AuthContext';
import type { EventFormValues, EventItem } from '../types';
import { formatCurrency, formatEventDate, getCategoryStyle } from '../utils/format';

interface AdminEventsPageProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function AdminEventsPage({ onNotify }: AdminEventsPageProps) {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [includePast, setIncludePast] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [addingSeatsEvent, setAddingSeatsEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await eventsApi.list(token, includePast);
      setEvents(data);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load events', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, includePast, onNotify]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleCreate = async (values: EventFormValues) => {
    if (!token) return;
    await eventsApi.create(token, values);
    onNotify(`Created event "${values.name}"`, 'success');
    await loadEvents();
  };

  const handleUpdate = async (values: EventFormValues) => {
    if (!token || !editingEvent) return;
    await eventsApi.update(token, editingEvent.id, values);
    onNotify(`Updated event "${values.name}"`, 'success');
    await loadEvents();
  };

  const handleDelete = async (event: EventItem) => {
    if (!token) return;
    if (!window.confirm(`Delete "${event.name}" (${event.eventCode})? This cannot be undone.`)) {
      return;
    }
    try {
      await eventsApi.remove(token, event.id);
      onNotify(`Deleted event "${event.name}"`, 'success');
      await loadEvents();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete event', 'error');
    }
  };

  const handleAddSeats = async (eventId: number, seats: number) => {
    if (!token) return;
    const updated = await eventsApi.addSeats(token, eventId, seats);
    onNotify(`Added ${seats} seats to "${updated.name}".`, 'success');
    await loadEvents();
  };

  const totalSeats = events.reduce((sum, e) => sum + e.seatsAvailable, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Console
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Event & Inventory Management
          </h1>
          <p className="text-sm text-slate-500">
            Create events, update pricing or schedules, delete events, and allocate extra seats.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={includePast}
              onChange={(e) => setIncludePast(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Show past events
          </label>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Managed Events
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{events.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Available Seats
          </p>
          <p className="mt-1 text-2xl font-extrabold text-indigo-600">{totalSeats}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Sold Out Events
          </p>
          <p className="mt-1 text-2xl font-extrabold text-rose-600">
            {events.filter((e) => e.seatsAvailable === 0).length}
          </p>
        </div>
      </div>

      {/* Events Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="p-12 text-center">
            <p className="mb-2 text-base font-semibold text-slate-800">No events yet</p>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Create First Event
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Code / Event</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Date & Venue</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Seats</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((event) => {
                  const style = getCategoryStyle(event.category);
                  const isPast = new Date(event.dateTime).getTime() <= Date.now();
                  return (
                    <tr key={event.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-mono text-xs font-semibold text-indigo-600">
                          {event.eventCode}
                        </p>
                        <p className="font-semibold text-slate-900">{event.name}</p>
                        {isPast && (
                          <span className="mt-1 inline-block rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                            Past
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${style.badge}`}
                        >
                          {event.category}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        <p className="font-medium text-slate-800">{formatEventDate(event.dateTime)}</p>
                        <p className="text-xs text-slate-500">{event.venue}</p>
                      </td>
                      <td className="px-5 py-4 font-semibold text-slate-900">
                        {formatCurrency(event.ticketPrice)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`font-bold ${
                            event.seatsAvailable === 0
                              ? 'text-rose-600'
                              : event.seatsAvailable <= 15
                                ? 'text-amber-600'
                                : 'text-emerald-600'
                          }`}
                        >
                          {event.seatsAvailable}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setAddingSeatsEvent(event)}
                            title="Add seats"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            <Armchair className="h-3.5 w-3.5" />
                            +Seats
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingEvent(event)}
                            title="Edit event"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(event)}
                            title="Delete event"
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreateModal && (
        <EventFormModal onClose={() => setShowCreateModal(false)} onSubmit={handleCreate} />
      )}

      {editingEvent && (
        <EventFormModal
          initialEvent={editingEvent}
          onClose={() => setEditingEvent(null)}
          onSubmit={handleUpdate}
        />
      )}

      {addingSeatsEvent && (
        <AddSeatsModal
          event={addingSeatsEvent}
          onClose={() => setAddingSeatsEvent(null)}
          onConfirm={handleAddSeats}
        />
      )}
    </div>
  );
}
