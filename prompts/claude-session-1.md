Tool:Claude (Claude.ai)
Backend (Node + TypeScript, Express, SQLite file DB, JWT auth)

It has all the endpoints from the spec: auth, events with search and filters, booking, add-seats, my bookings and cancel.
The business rules are enforced:
Event codes must be unique.
Ticket counts must be a whole number of at least 1 and no more than the seats left.
Past events can't be booked.
The booking price is locked at booking time.
Only the owner can cancel, only before the event starts, and never twice.
Booking and cancelling run in a DB transaction, so seats and bookings stay in sync.

Frontend (React + Tailwind via Vite)

It has login and register, an events page with search and filters, a Book dialog with a ticket stepper, My Bookings with Cancel, and an admin tab for add/edit/delete events and add seats.
Book is disabled when an event is sold out or has started, and each event is styled as a ticket stub.