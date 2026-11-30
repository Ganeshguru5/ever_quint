# Meeting Room Booking API

This API creates rooms, books meeting time, and reports how much of each room's business hours were booked.

## Run locally

Use Node.js 20 or later.

```sh
npm install
npm run dev
npm test
npm run build
```

The development server listens on port 3000 unless you set `PORT`. The app stores data in `booking.sqlite` by default. Set `DB_FILE` to use another database file.

## Routes

| Method and path | Purpose |
| --- | --- |
| `POST /rooms` | Create a room |
| `GET /rooms` | List rooms, with optional capacity and amenity filters |
| `POST /bookings` | Book a room |
| `GET /bookings` | List bookings with filters and pagination |
| `POST /bookings/:id/cancel` | Cancel a booking |
| `GET /reports/room-utilization` | Calculate booked hours and utilization |

Send booking dates in ISO 8601 with a timezone offset, for example `2027-01-04T10:00:00+05:30`. The optional `Idempotency-Key` header lets an organizer retry the same request safely.

## Warnings and limitations

- All rooms share the timezone set by `ROOM_TZ`, which defaults to `Asia/Kolkata`. Match this setting to your rooms before booking.
- A cancellation requires at least one hour of notice. The API returns a `400` with a message if you miss the cutoff.
- Leave `DB_FILE` unset when running the tests so they use an in-memory database. The suite clears the test tables before each case.
- The integration tests use a temporary HTTP server on localhost. Run them in an environment that allows loopback connections.

See [DESIGN.md](DESIGN.md) for the booking rules and transaction details.

## Authorship and AI assistance

I wrote the original documentation, including `DESIGN.md`, and used Claude to correct grammatical errors in the documentation.
