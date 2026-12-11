import { eventBody, hours, setup, signup } from './helpers';

async function world(over: any = {}) {
  const ctx = setup();
  const admin = await signup(ctx.api, 'admin@x.com', true);
  const user = await signup(ctx.api, 'user@x.com');
  const ev = (await ctx.api.post('/api/events').set(admin.auth).send(eventBody(over))).body;
  const seats = () => (ctx.db.prepare('SELECT seats_available s FROM events WHERE id = ?').get(ev.id) as any).s;
  return { ...ctx, admin, user, ev, seats };
}

describe('booking', () => {
  it('books tickets, stores the record, and reduces seats', async () => {
    const { api, user, ev, seats } = await world();
    const res = await api.post(`/api/events/${ev.id}/book`).set(user.auth).send({ tickets: 3 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ tickets: 3, total_price: 75, status: 'confirmed' });
    expect(res.body.booked_at).toBeTruthy();
    expect(seats()).toBe(7);
  });

  it.each([0, -1, 1.5, '2', null])('rejects invalid ticket count %p without changing seats', async (tickets) => {
    const { api, user, ev, seats } = await world();
    const res = await api.post(`/api/events/${ev.id}/book`).set(user.auth).send({ tickets });
    expect(res.status).toBe(400);
    expect(seats()).toBe(10);
  });

  it('rejects more tickets than seats available', async () => {
    const { api, user, ev, seats } = await world();
    const res = await api.post(`/api/events/${ev.id}/book`).set(user.auth).send({ tickets: 11 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/10 seat/);
    expect(seats()).toBe(10);
  });

  it('rejects booking past events and unknown events', async () => {
    const { api, user, ev } = await world({ date_time: hours(-1) });
    expect((await api.post(`/api/events/${ev.id}/book`).set(user.auth).send({ tickets: 1 })).status).toBe(400);
    expect((await api.post('/api/events/999/book').set(user.auth).send({ tickets: 1 })).status).toBe(404);
  });

  it('keeps the booking price even if the event price changes later', async () => {
    const { api, admin, user, ev } = await world();
    const b = await api.post(`/api/events/${ev.id}/book`).set(user.auth).send({ tickets: 2 });
    await api.put(`/api/events/${ev.id}`).set(admin.auth).send({ price: 99 });
    const mine = await api.get('/api/bookings/me').set(user.auth);
    expect(mine.body[0]).toMatchObject({ id: b.body.id, total_price: 50, event_name: 'Jazz Night' });
  });
});

describe('cancellation', () => {
  it('returns tickets to the seats and blocks a second cancel', async () => {
    const { api, user, ev, seats } = await world();
    const b = (await api.post(`/api/events/${ev.id}/book`).set(user.auth).send({ tickets: 4 })).body;
    const res = await api.post(`/api/bookings/${b.id}/cancel`).set(user.auth);
    expect(res.body.status).toBe('cancelled');
    expect(seats()).toBe(10);
    expect((await api.post(`/api/bookings/${b.id}/cancel`).set(user.auth)).status).toBe(409);
    expect(seats()).toBe(10);
  });

  it("only lets the booking's owner cancel", async () => {
    const { api, user, ev } = await world();
    const other = await signup(api, 'other@x.com');
    const b = (await api.post(`/api/events/${ev.id}/book`).set(user.auth).send({ tickets: 1 })).body;
    expect((await api.post(`/api/bookings/${b.id}/cancel`).set(other.auth)).status).toBe(403);
    expect((await api.post('/api/bookings/999/cancel').set(user.auth)).status).toBe(404);
  });

  it('cannot cancel once the event has started', async () => {
    const { api, db, user, ev } = await world();
    const b = (await api.post(`/api/events/${ev.id}/book`).set(user.auth).send({ tickets: 1 })).body;
    db.prepare('UPDATE events SET date_time = ? WHERE id = ?').run(hours(-1), ev.id);
    const res = await api.post(`/api/bookings/${b.id}/cancel`).set(user.auth);
    expect(res.status).toBe(400);
  });
});
