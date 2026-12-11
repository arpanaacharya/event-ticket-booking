import { FormEvent, useEffect, useState } from 'react';
import { EventItem, api, money, when } from './api';

const blank = { code: '', name: '', venue: '', category: 'concert', date_time: '', price: '', seats_available: '' };
const toLocalInput = (iso: string) => new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export default function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState<any>(blank);
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState('');
  const load = () => api('/events').then(setEvents);
  useEffect(() => { load(); }, []);
  const set = (k: string) => (e: any) => setForm({ ...form, [k]: e.target.value });

  async function save(e: FormEvent) {
    e.preventDefault();
    setError('');
    const body = { ...form, price: Number(form.price), seats_available: Number(form.seats_available), date_time: new Date(form.date_time).toISOString() };
    try {
      await (editing ? api(`/events/${editing}`, 'PUT', body) : api('/events', 'POST', body));
      setForm(blank); setEditing(null); load();
    } catch (err: any) { setError(err.message); }
  }

  async function addSeats(id: number) {
    const seats = Number(prompt('How many seats to add?'));
    if (!seats) return;
    try { await api(`/events/${id}/add-seats`, 'POST', { seats }); load(); } catch (err: any) { setError(err.message); }
  }

  async function remove(e: EventItem) {
    if (!confirm(`Delete "${e.name}"? Bookings for it will be removed too.`)) return;
    await api(`/events/${e.id}`, 'DELETE'); load();
  }

  const input = 'w-full rounded-lg border border-slate/30 bg-white px-3 py-2 text-sm';
  return (
    <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
      <form onSubmit={save} className="h-fit space-y-3 rounded-2xl bg-white p-5">
        <h2 className="text-xl font-extrabold">{editing ? 'Update event' : 'Add an event'}</h2>
        <input required className={input} placeholder="Event code (unique)" value={form.code} onChange={set('code')} />
        <input required className={input} placeholder="Name" value={form.name} onChange={set('name')} />
        <input required className={input} placeholder="Venue" value={form.venue} onChange={set('venue')} />
        <select className={input} value={form.category} onChange={set('category')}>
          {['concert', 'conference', 'sports', 'theatre'].map((c) => <option key={c}>{c}</option>)}
        </select>
        <input required type="datetime-local" className={input} value={form.date_time} onChange={set('date_time')} aria-label="Date and time" />
        <div className="flex gap-2">
          <input required type="number" min={0} className={input} placeholder="Price ₹" value={form.price} onChange={set('price')} />
          <input required type="number" min={0} step={1} className={input} placeholder="Seats" value={form.seats_available} onChange={set('seats_available')} />
        </div>
        {error && <p role="alert" className="rounded-lg bg-red-100 px-3 py-2 text-sm text-red-800">{error}</p>}
        <div className="flex gap-2">
          <button className="flex-1 rounded-lg bg-signal py-2 font-bold text-white">{editing ? 'Save changes' : 'Add event'}</button>
          {editing && <button type="button" className="px-3 text-slate" onClick={() => { setEditing(null); setForm(blank); }}>Cancel</button>}
        </div>
      </form>

      <ul className="space-y-3">
        {events.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4">
            <div>
              <p className="font-extrabold">{e.name} <span className="text-sm font-normal text-slate">({e.code})</span></p>
              <p className="text-sm text-slate">{e.venue} · {when(e.date_time)} · {money(e.price)} · {e.seats_available} seats</p>
            </div>
            <div className="flex gap-2 text-sm font-semibold">
              <button className="rounded-lg bg-mist px-3 py-1.5" onClick={() => addSeats(e.id)}>Add seats</button>
              <button className="rounded-lg bg-mist px-3 py-1.5" onClick={() => { setEditing(e.id); setForm({ ...e, date_time: toLocalInput(e.date_time) }); window.scrollTo(0, 0); }}>Edit</button>
              <button className="rounded-lg bg-red-100 px-3 py-1.5 text-red-800" onClick={() => remove(e)}>Delete</button>
            </div>
          </li>
        ))}
        {events.length === 0 && <p className="text-slate">No upcoming events yet. Add the first one.</p>}
      </ul>
    </div>
  );
}
