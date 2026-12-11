import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import { AuthConfig, AuthService, requireAdmin, requireAuth } from './auth';
import { BookingService } from './bookings';
import { Db } from './db';
import { EventService } from './events';
import { HttpError } from './errors';

/** Builds the Express app. Dependencies are injected so tests can use their own DB. */
export function createApp(db: Db, cfg: AuthConfig) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const auth = new AuthService(db, cfg);
  const events = new EventService(db);
  const bookings = new BookingService(db);
  const protect = requireAuth(cfg.jwtSecret);
  const uid = (req: Request) => (req as any).user.id as number;
  const id = (req: Request) => Number(req.params.id);

  app.post('/api/auth/register', (req, res) => res.status(201).json(auth.register(req.body)));
  app.post('/api/auth/login', (req, res) => res.json(auth.login(req.body)));

  // NOTE: /search must be declared before /:id routes.
  app.get('/api/events/search', protect, (req, res) => res.json(events.search(req.query)));
  app.get('/api/events', protect, (_req, res) => res.json(events.search()));
  app.post('/api/events', protect, requireAdmin, (req, res) => res.status(201).json(events.create(req.body)));
  app.put('/api/events/:id', protect, requireAdmin, (req, res) => res.json(events.update(id(req), req.body)));
  app.delete('/api/events/:id', protect, requireAdmin, (req, res) => { events.remove(id(req)); res.status(204).end(); });
  app.post('/api/events/:id/add-seats', protect, requireAdmin, (req, res) => res.json(events.addSeats(id(req), req.body?.seats)));

  app.post('/api/events/:id/book', protect, (req, res) =>
    res.status(201).json(bookings.book(uid(req), id(req), req.body?.tickets)));
  app.get('/api/bookings/me', protect, (req, res) => res.json(bookings.mine(uid(req))));
  app.post('/api/bookings/:id/cancel', protect, (req, res) => res.json(bookings.cancel(uid(req), id(req))));

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  });
  return app;
}
