import { useEffect, useState } from 'react';
import { EventItem, api, hasStarted, money, when } from './api';

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];
const EMPTY = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState(EMPTY);
  const [booking, setBooking] = useState<EventItem | null>(null);
  const [notice, setNotice] = useState('');

  async function load(f = filters) {
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    setEvents(await api(`/events/search?${qs}`));
  }
  useEffect(() => { load(); }, []);

  const set = (k: string) => (e: any) => setFilters({ ...filters, [k]: e.target.value });
  const input = 'w-full rounded-lg border border-slate/30 bg-white px-3 py-2 text-sm';

  return (
    <div className="space-y-6">
      <form onSubmit={(e) => { e.preventDefault(); load(); }} className="grid gap-3 rounded-2xl bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input className={input} placeholder="Event name" value={filters.name} onChange={set('name')} aria-label="Event name" />
        <input className={input} placeholder="Venue" value={filters.venue} onChange={set('venue')} aria-label="Venue" />
        <select className={input} value={filters.category} onChange={set('category')} aria-label="Category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <div className="flex gap-2">
          <input className={input} type="number" min={0} placeholder="Min ₹" value={filters.minPrice} onChange={set('minPrice')} aria-label="Minimum price" />
          <input className={input} type="number" min={0} placeholder="Max ₹" value={filters.maxPrice} onChange={set('maxPrice')} aria-label="Maximum price" />
        </div>
        <label className="text-xs font-semibold text-slate">From<input className={input} type="date" value={filters.from} onChange={set('from')} /></label>
        <label className="text-xs font-semibold text-slate">To<input className={input} type="date" value={filters.to} onChange={set('to')} /></label>
        <div className="flex items-end gap-2 sm:col-span-2">
          <button className="rounded-lg bg-ink px-5 py-2 text-sm font-bold text-white">Search</button>
          <button type="button" className="rounded-lg px-4 py-2 text-sm text-slate underline" onClick={() => { setFilters(EMPTY); load(EMPTY); }}>Clear filters</button>
        </div>
      </form>

      {notice && <p role="status" className="rounded-lg bg-green-100 px-4 py-3 text-green-900">{notice}</p>}

      {events.length === 0 && <p className="py-16 text-center text-slate">No upcoming events match. Try clearing the filters.</p>}

      <ul className="space-y-5">
        {events.map((e) => {
          const soldOut = e.seats_available === 0, started = hasStarted(e.date_time);
          return (
            <li key={e.id} className="ticket flex flex-col overflow-visible rounded-2xl bg-white shadow-sm sm:flex-row">
              <div className="flex-1 p-5">
                <p className="text-sm font-semibold text-signal">{e.category}</p>
                <h3 className="text-2xl font-extrabold tracking-tight">{e.name}</h3>
                <p className="mt-1 text-slate">{e.venue}</p>
                <p className="mt-3 font-semibold">{when(e.date_time)}</p>
                <p className="mt-1 text-sm text-slate">{soldOut ? 'Sold out' : `${e.seats_available} seats left`}</p>
              </div>
              <div className="flex items-center justify-between gap-3 border-t-2 border-dashed border-mist p-5 sm:w-40 sm:flex-col sm:justify-center sm:border-l-2 sm:border-t-0">
                <p className="text-2xl font-extrabold">{money(e.price)}</p>
                <button disabled={soldOut || started} onClick={() => { setNotice(''); setBooking(e); }}
                  className="rounded-lg bg-signal px-5 py-2 font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:bg-slate/30 disabled:text-slate">
                  {started ? 'Started' : soldOut ? 'Sold out' : 'Book'}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {booking && <BookDialog event={booking} onClose={() => setBooking(null)}
        onDone={(msg) => { setBooking(null); setNotice(msg); load(); }} />}
    </div>
  );
}

function BookDialog({ event, onClose, onDone }: { event: EventItem; onClose: () => void; onDone: (m: string) => void }) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const max = event.seats_available;

  async function confirm() {
    try {
      await api(`/events/${event.id}/book`, 'POST', { tickets });
      onDone(`Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${event.name}. Find them under My bookings.`);
    } catch (err: any) { setError(err.message); }
  }

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-ink/60 p-4" role="dialog" aria-modal="true" aria-label={`Book ${event.name}`}>
      <div className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6">
        <h2 className="text-xl font-extrabold">{event.name}</h2>
        <div className="flex items-center justify-between">
          <span className="font-semibold">Tickets</span>
          <div className="flex items-center gap-3">
            <button aria-label="Fewer tickets" className="h-9 w-9 rounded-full bg-mist text-lg font-bold" onClick={() => setTickets(Math.max(1, tickets - 1))}>−</button>
            <span className="w-6 text-center text-lg font-bold">{tickets}</span>
            <button aria-label="More tickets" className="h-9 w-9 rounded-full bg-mist text-lg font-bold" onClick={() => setTickets(Math.min(max, tickets + 1))}>+</button>
          </div>
        </div>
        <p className="flex justify-between text-lg font-extrabold"><span>Total</span><span>{money(event.price * tickets)}</span></p>
        {error && <p role="alert" className="rounded-lg bg-red-100 px-3 py-2 text-sm text-red-800">{error}</p>}
        <div className="flex gap-2">
          <button onClick={confirm} className="flex-1 rounded-lg bg-signal py-2.5 font-bold text-white">Confirm booking</button>
          <button onClick={onClose} className="rounded-lg px-4 py-2.5 text-slate">Cancel</button>
        </div>
      </div>
    </div>
  );
}
