import { useEffect, useState } from 'react';
import { Booking, api, hasStarted, money, when } from './api';

export default function BookingsPage() {
  const [items, setItems] = useState<Booking[]>([]);
  const [error, setError] = useState('');
  const load = () => api('/bookings/me').then(setItems);
  useEffect(() => { load(); }, []);

  async function cancel(b: Booking) {
    setError('');
    try { await api(`/bookings/${b.id}/cancel`, 'POST'); load(); } catch (e: any) { setError(e.message); }
  }

  if (items.length === 0) return <p className="py-16 text-center text-slate">You haven't booked anything yet. Head to Events to grab a ticket.</p>;

  return (
    <div className="space-y-4">
      {error && <p role="alert" className="rounded-lg bg-red-100 px-4 py-3 text-red-800">{error}</p>}
      <ul className="space-y-3">
        {items.map((b) => {
          const canCancel = b.status === 'confirmed' && !hasStarted(b.event_date_time);
          return (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5">
              <div>
                <h3 className="text-lg font-extrabold">{b.event_name}</h3>
                <p className="text-slate">{b.venue} · {when(b.event_date_time)}</p>
                <p className="mt-1 text-sm">{b.tickets} ticket{b.tickets > 1 ? 's' : ''} · {money(b.total_price)} · booked {when(b.booked_at)}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`rounded-full px-3 py-1 text-sm font-bold ${b.status === 'confirmed' ? 'bg-stub text-ink' : 'bg-mist text-slate'}`}>{b.status}</span>
                {canCancel && <button onClick={() => cancel(b)} className="rounded-lg border border-ink px-4 py-1.5 text-sm font-semibold hover:bg-ink hover:text-white">Cancel booking</button>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
