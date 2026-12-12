import { useState, type FormEvent } from 'react';
import { Calendar, MapPin, Minus, Plus, Ticket, X } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/format';

interface BookTicketsModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: number, tickets: number) => Promise<void>;
}

export function BookTicketsModal({ event, onClose, onConfirm }: BookTicketsModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxTickets = event.seatsAvailable;
  const totalPrice = tickets * event.ticketPrice;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(tickets) || tickets < 1 || tickets > maxTickets) {
      setError(`Please select between 1 and ${maxTickets} tickets.`);
      return;
    }

    try {
      setSubmitting(true);
      await onConfirm(event.id, tickets);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete booking');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Ticket className="h-4 w-4" />
            </div>
            <h2 id="book-modal-title" className="text-lg font-bold text-slate-900">
              Book Tickets
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="mb-1 text-xs font-mono font-semibold text-indigo-600">
              {event.eventCode}
            </p>
            <h3 className="mb-2 text-base font-bold text-slate-900">{event.name}</h3>
            <div className="space-y-1 text-xs text-slate-600">
              <p className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {formatEventDate(event.dateTime)}
              </p>
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {event.venue}
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="mb-5">
            <label
              htmlFor="ticket-quantity"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Number of Tickets ({maxTickets} available)
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                disabled={tickets <= 1}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                aria-label="Decrease tickets"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="ticket-quantity"
                type="number"
                min={1}
                max={maxTickets}
                value={tickets}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setTickets(Number.isNaN(val) ? 1 : val);
                }}
                className="h-10 w-24 rounded-xl border border-slate-200 text-center text-base font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                onClick={() => setTickets((prev) => Math.min(maxTickets, prev + 1))}
                disabled={tickets >= maxTickets}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                aria-label="Increase tickets"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mb-6 flex items-center justify-between rounded-xl bg-indigo-50/70 px-4 py-3">
            <div>
              <p className="text-xs font-medium text-indigo-700">Total Price</p>
              <p className="text-xs text-indigo-600/80">
                {tickets} × {formatCurrency(event.ticketPrice)}
              </p>
            </div>
            <p className="text-2xl font-bold text-indigo-900">{formatCurrency(totalPrice)}</p>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
