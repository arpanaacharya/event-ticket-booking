import os from 'os';
import path from 'path';
import fs from 'fs';
import request from 'supertest';
import { createApp } from '../src/app';
import { openDb } from '../src/db';

/** Fresh app backed by a throwaway SQLite *file* (not in-memory). */
export function setup() {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tix-')), 'test.db');
  const db = openDb(file);
  const app = createApp(db, { jwtSecret: 'test', adminCode: 'admin-code' });
  return { app, db, api: request(app) };
}

export async function signup(api: ReturnType<typeof request>, email: string, admin = false) {
  const res = await api.post('/api/auth/register')
    .send({ name: email.split('@')[0], email, password: 'secret1', ...(admin ? { adminCode: 'admin-code' } : {}) });
  return { token: res.body.token as string, auth: { Authorization: `Bearer ${res.body.token}` } };
}

export const hours = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();

export const eventBody = (over: any = {}) => ({
  code: 'EVT-1', name: 'Jazz Night', venue: 'Blue Hall', category: 'concert',
  date_time: hours(48), price: 25, seats_available: 10, ...over,
});
