import { Db } from './db';
import { HttpError } from './errors';

export interface EventRow {
  id: number; code: string; name: string; venue: string; category: string;
  date_time: string; price: number; seats_available: number;
}

const FIELDS = ['code', 'name', 'venue', 'category', 'date_time', 'price', 'seats_available'] as const;

/** Event CRUD, search and seat management. */
export class EventService {
  constructor(private db: Db) {}

  /** Validates a payload; `partial` allows omitting fields (for updates). */
  private validate(body: any, partial: boolean) {
    const out: any = {};
    for (const f of FIELDS) {
      if (body?.[f] === undefined) {
        if (!partial) throw new HttpError(400, `${f} is required`);
        continue;
      }
      out[f] = body[f];
    }
    if ('date_time' in out && Number.isNaN(Date.parse(out.date_time)))
      throw new HttpError(400, 'date_time must be a valid date');
    if ('date_time' in out) out.date_time = new Date(out.date_time).toISOString();
    if ('price' in out && !(Number(out.price) >= 0)) throw new HttpError(400, 'price must be 0 or more');
    if ('seats_available' in out && !(Number.isInteger(out.seats_available) && out.seats_available >= 0))
      throw new HttpError(400, 'seats_available must be a whole number, 0 or more');
    return out;
  }

  private assertCodeFree(code: string, exceptId?: number) {
    const row: any = this.db.prepare('SELECT id FROM events WHERE code = ?').get(code);
    if (row && row.id !== exceptId) throw new HttpError(409, `Event code "${code}" is already in use`);
  }

  get(id: number): EventRow {
    const e = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    if (!e) throw new HttpError(404, 'Event not found');
    return e;
  }

  create(body: any): EventRow {
    const e = this.validate(body, false);
    this.assertCodeFree(e.code);
    const info = this.db
      .prepare(`INSERT INTO events (${FIELDS.join(',')}) VALUES (${FIELDS.map(() => '?').join(',')})`)
      .run(...FIELDS.map((f) => e[f]));
    return this.get(Number(info.lastInsertRowid));
  }

  update(id: number, body: any): EventRow {
    this.get(id);
    const e = this.validate(body, true);
    if (e.code) this.assertCodeFree(e.code, id);
    const keys = Object.keys(e);
    if (keys.length) {
      this.db
        .prepare(`UPDATE events SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`)
        .run(...keys.map((k) => e[k]), id);
    }
    return this.get(id);
  }

  remove(id: number) {
    this.get(id);
    this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
  }

  addSeats(id: number, seats: unknown): EventRow {
    if (!Number.isInteger(seats) || (seats as number) < 1)
      throw new HttpError(400, 'seats must be a whole number of at least 1');
    this.get(id);
    this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(seats, id);
    return this.get(id);
  }

  /** Upcoming events, optionally filtered. Past events are always excluded. */
  search(q: Record<string, any> = {}): EventRow[] {
    const where = ['date_time > ?'];
    const args: any[] = [new Date().toISOString()];
    const add = (sql: string, v: any) => { where.push(sql); args.push(v); };
    if (q.name) add('name LIKE ?', `%${q.name}%`);
    if (q.venue) add('venue LIKE ?', `%${q.venue}%`);
    if (q.category) add('LOWER(category) = LOWER(?)', q.category);
    if (q.from) add('date_time >= ?', new Date(q.from).toISOString());
    if (q.to) add('date_time <= ?', new Date(q.to).toISOString());
    if (q.minPrice !== undefined && q.minPrice !== '') add('price >= ?', Number(q.minPrice));
    if (q.maxPrice !== undefined && q.maxPrice !== '') add('price <= ?', Number(q.maxPrice));
    return this.db
      .prepare(`SELECT * FROM events WHERE ${where.join(' AND ')} ORDER BY date_time ASC`)
      .all(...args) as EventRow[];
  }
}
