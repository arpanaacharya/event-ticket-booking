import { Db } from './db';
import { HttpError } from './errors';
import { EventRow } from './events';

/** Booking and cancellation rules */
export class BookingService {
  constructor(private db: Db) {}

  book(userId: number, eventId: number, tickets: unknown) {
    const run = this.db.transaction(() => {
      const event = this.db.prepare('SELECT * FROM events WHERE id = ?').get(eventId) as EventRow | undefined;
      if (!event) throw new HttpError(404, 'Event not found');
      if (!Number.isInteger(tickets) || (tickets as number) < 1)
        throw new HttpError(400, 'tickets must be a whole number of at least 1');
      if (Date.parse(event.date_time) <= Date.now()) throw new HttpError(400, 'This event has already started');
      if ((tickets as number) > event.seats_available)
        throw new HttpError(400, `Only ${event.seats_available} seat(s) left`);

      this.db.prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ?').run(tickets, eventId);
      const total = Math.round(event.price * (tickets as number) * 100) / 100; // price at time of booking
      const info = this.db
        .prepare('INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status) VALUES (?,?,?,?,?,?)')
        .run(userId, eventId, tickets, total, new Date().toISOString(), 'confirmed');
      return this.get(Number(info.lastInsertRowid));
    });
    return run();
  }

  cancel(userId: number, bookingId: number) {
    const run = this.db.transaction(() => {
      const b: any = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
      if (!b) throw new HttpError(404, 'Booking not found');
      if (b.user_id !== userId) throw new HttpError(403, 'You can only cancel your own bookings');
      if (b.status === 'cancelled') throw new HttpError(409, 'This booking is already cancelled');
      const event = this.db.prepare('SELECT * FROM events WHERE id = ?').get(b.event_id) as EventRow;
      if (Date.parse(event.date_time) <= Date.now()) throw new HttpError(400, 'This event has already started');
      this.db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(bookingId);
      this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(b.tickets, b.event_id);
      return this.get(bookingId);
    });
    return run();
  }

  mine(userId: number) {
    return this.db
      .prepare(
        `SELECT b.*, e.name AS event_name, e.venue, e.date_time AS event_date_time, e.code AS event_code
         FROM bookings b JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ? ORDER BY b.booked_at DESC`
      )
      .all(userId);
  }

  private get(id: number) {
    return this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
  }
}
