# Gatefold — Event Ticket Booking System

A full-stack ticket booking app: browse and search upcoming events, book tickets, cancel before the event starts, and (for admins) manage events and seats.

- **Backend:** Node.js + TypeScript, Express, SQLite (`better-sqlite3`, stored in a file), JWT auth (`jsonwebtoken` + `bcryptjs`)
- **Frontend:** React + TypeScript (Vite), Tailwind CSS
- **Tests:** Jest + Supertest (20 tests, run against a real SQLite file)

## Run locally

Requires Node 18+.

```bash
# 1. API (http://localhost:4000)
cd backend
cp .env.example .env        # optional; sensible dev defaults are built in
npm install
npm start

# 2. Web app (http://localhost:5173) — in a second terminal
cd frontend
npm install
npm run dev
```

The Vite dev server proxies `/api` to the backend.

**Making an admin:** on the Sign-up form, enter the *Admin code* (default `let-me-in`, set via `ADMIN_CODE`). Everyone else registers as a normal user.

## API

| Method | Path | Who |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | public |
| GET | `/api/events` | logged in — upcoming events |
| GET | `/api/events/search?name=&venue=&category=&from=&to=&minPrice=&maxPrice=` | logged in |
| POST / PUT / DELETE | `/api/events`, `/api/events/:id` | admin |
| POST | `/api/events/:id/add-seats` `{ "seats": 50 }` | admin |
| POST | `/api/events/:id/book` `{ "tickets": 2 }` | logged in |
| GET | `/api/bookings/me` | logged in |
| POST | `/api/bookings/:id/cancel` | booking owner |

Business rules (unique event code, ticket count validation, no past bookings, price locked at booking time, owner-only cancel before start, no double cancel) are enforced in `backend/src/events.ts` and `backend/src/bookings.ts`. Booking and cancelling run inside a DB transaction so seats and bookings never drift apart.

## Test report

`cd backend && npm test`

```
File         | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
All files    |   98.49 |    93.05 |     100 |   98.07 |                   
 app.ts      |   95.74 |      100 |     100 |   93.93 | 40-41             
 auth.ts     |     100 |    84.61 |     100 |     100 | 15,29-31          
 bookings.ts |     100 |      100 |     100 |     100 |                   
 db.ts       |     100 |      100 |     100 |     100 |                   
 errors.ts   |     100 |      100 |     100 |     100 |                   
 events.ts   |   98.57 |    97.14 |     100 |   98.18 | 30                
Test Suites: 2 passed, 2 total
Tests:       20 passed, 20 total
```

## Screenshots

![Login](docs/login.png)
![Events](docs/events.png)
![Booking](docs/booking.png)
![My bookings](docs/bookings.png)
![Admin](docs/admin.png)

