export type User = { id: number; name: string; role: 'user' | 'admin' };
export type EventItem = {
  id: number; code: string; name: string; venue: string; category: string;
  date_time: string; price: number; seats_available: number;
};
export type Booking = {
  id: number; event_id: number; tickets: number; total_price: number; booked_at: string;
  status: 'confirmed' | 'cancelled'; event_name: string; venue: string; event_date_time: string; event_code: string;
};

let token = localStorage.getItem('token') ?? '';
export const setToken = (t: string) => { token = t; t ? localStorage.setItem('token', t) : localStorage.removeItem('token'); };

/** Small fetch wrapper: sends the JWT and turns API errors into thrown Errors. */
export async function api<T = any>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'Request failed');
  return data;
}

export const money = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
export const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const hasStarted = (iso: string) => Date.parse(iso) <= Date.now();
