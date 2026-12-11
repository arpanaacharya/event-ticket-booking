import { eventBody, hours, setup, signup } from './helpers';

describe('auth', () => {
  it('registers, rejects duplicates, and logs in', async () => {
    const { api } = setup();
    await signup(api, 'a@x.com');
    const dup = await api.post('/api/auth/register').send({ name: 'a', email: 'a@x.com', password: 'secret1' });
    expect(dup.status).toBe(409);
    const ok = await api.post('/api/auth/login').send({ email: 'a@x.com', password: 'secret1' });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();
    const bad = await api.post('/api/auth/login').send({ email: 'a@x.com', password: 'nope' });
    expect(bad.status).toBe(401);
  });

  it('validates registration input', async () => {
    const { api } = setup();
    expect((await api.post('/api/auth/register').send({})).status).toBe(400);
    expect((await api.post('/api/auth/register').send({ name: 'a', email: 'bad', password: 'secret1' })).status).toBe(400);
    expect((await api.post('/api/auth/register').send({ name: 'a', email: 'a@x.com', password: '1' })).status).toBe(400);
  });

  it('protects event routes', async () => {
    const { api } = setup();
    expect((await api.get('/api/events')).status).toBe(401);
  });
});

describe('events', () => {
  it('lets only admins create events', async () => {
    const { api } = setup();
    const user = await signup(api, 'u@x.com');
    const admin = await signup(api, 'admin@x.com', true);
    expect((await api.post('/api/events').set(user.auth).send(eventBody())).status).toBe(403);
    expect((await api.post('/api/events').set(admin.auth).send(eventBody())).status).toBe(201);
  });

  it('rejects a duplicate event code on create and update', async () => {
    const { api } = setup();
    const admin = await signup(api, 'admin@x.com', true);
    await api.post('/api/events').set(admin.auth).send(eventBody());
    const dup = await api.post('/api/events').set(admin.auth).send(eventBody({ name: 'Other' }));
    expect(dup.status).toBe(409);
    expect(dup.body.error).toMatch(/already in use/);
    const second = await api.post('/api/events').set(admin.auth).send(eventBody({ code: 'EVT-2' }));
    const clash = await api.put(`/api/events/${second.body.id}`).set(admin.auth).send({ code: 'EVT-1' });
    expect(clash.status).toBe(409);
    // Keeping its own code is fine
    expect((await api.put(`/api/events/${second.body.id}`).set(admin.auth).send({ code: 'EVT-2', price: 30 })).status).toBe(200);
  });

  it('validates event fields', async () => {
    const { api } = setup();
    const admin = await signup(api, 'admin@x.com', true);
    expect((await api.post('/api/events').set(admin.auth).send({ code: 'X' })).status).toBe(400);
    expect((await api.post('/api/events').set(admin.auth).send(eventBody({ date_time: 'nope' }))).status).toBe(400);
    expect((await api.post('/api/events').set(admin.auth).send(eventBody({ price: -1 }))).status).toBe(400);
  });

  it('lists only upcoming events and supports search filters', async () => {
    const { api } = setup();
    const admin = await signup(api, 'admin@x.com', true);
    await api.post('/api/events').set(admin.auth).send(eventBody());
    await api.post('/api/events').set(admin.auth).send(eventBody({ code: 'P', name: 'Old Show', date_time: hours(-5) }));
    await api.post('/api/events').set(admin.auth).send(eventBody({ code: 'C', name: 'DevConf', venue: 'Expo', category: 'conference', price: 100, date_time: hours(200) }));

    const all = await api.get('/api/events').set(admin.auth);
    expect(all.body.map((e: any) => e.code)).toEqual(['EVT-1', 'C']);
    const s = (qs: string) => api.get(`/api/events/search?${qs}`).set(admin.auth).then((r) => r.body.map((e: any) => e.code));
    expect(await s('name=jazz')).toEqual(['EVT-1']);
    expect(await s('venue=expo')).toEqual(['C']);
    expect(await s('category=Concert')).toEqual(['EVT-1']);
    expect(await s('minPrice=50')).toEqual(['C']);
    expect(await s('maxPrice=50')).toEqual(['EVT-1']);
    expect(await s(`from=${encodeURIComponent(hours(100))}`)).toEqual(['C']);
    expect(await s(`to=${encodeURIComponent(hours(100))}`)).toEqual(['EVT-1']);
  });

  it('updates, adds seats to, and deletes an event', async () => {
    const { api } = setup();
    const admin = await signup(api, 'admin@x.com', true);
    const { body } = await api.post('/api/events').set(admin.auth).send(eventBody());
    expect((await api.put(`/api/events/${body.id}`).set(admin.auth).send({ name: 'Renamed' })).body.name).toBe('Renamed');
    expect((await api.post(`/api/events/${body.id}/add-seats`).set(admin.auth).send({ seats: 5 })).body.seats_available).toBe(15);
    expect((await api.post(`/api/events/${body.id}/add-seats`).set(admin.auth).send({ seats: 0 })).status).toBe(400);
    expect((await api.post(`/api/events/${body.id}/add-seats`).set(admin.auth).send({ seats: 1.5 })).status).toBe(400);
    expect((await api.delete(`/api/events/${body.id}`).set(admin.auth)).status).toBe(204);
    expect((await api.delete(`/api/events/${body.id}`).set(admin.auth)).status).toBe(404);
    expect((await api.put('/api/events/999').set(admin.auth).send({})).status).toBe(404);
  });
});
