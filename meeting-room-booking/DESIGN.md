# Booking API design

## Authorship and AI assistance

I wrote this design document and used Claude to correct grammatical errors in the documentation. 

## Data model and code layout

SQLite stores rooms, bookings and idempotency keys. Room names have a case-insensitive uniqueness constraint. Each booking belongs to one room and has a status of `confirmed` or `cancelled`.

`controllers.ts` handles HTTP requests, validates their inputs and returns responses. The booking service creates and cancels bookings. `rules.ts` contains the time calculations, and `db.ts` opens SQLite and defines the tables.

## Conflicts and cancellations

A confirmed booking overlaps a request when it starts before the requested end and ends after the requested start. This lets a 10:00–11:00 booking sit next to an 11:00–12:00 booking. Cancellation is allowed up to and including exactly one hour before start time. A cancelled booking frees its slot, and cancelling it again returns the existing cancelled record.

## Idempotency and concurrency

The API stores a hash of the validated request along with the organizer, the idempotency key and the booking ID. A retry with the same key and request returns the saved booking. If the request changes, the API returns `409`.

An immediate SQLite transaction takes the write lock before checking the key or looking for an overlap. The booking and key are inserted in the same transaction, and a composite primary key enforces one record per organizer and key. The stored key survives a restart.

## Utilization

For each room, the report counts confirmed booking minutes inside both the requested date range and weekday business hours (08:00–20:00). It divides those minutes by total business minutes in the range. For example, one booked hour in a two-hour business window returns `0.5`, or 50%. A range with zero business minutes returns zero utilization.

## Errors

The API returns JSON with an `error` code and a readable `message`. It uses `400` for invalid input or a late cancellation, `404` for an unknown room or booking, `409` for conflicts, and `500` for unexpected failures.
