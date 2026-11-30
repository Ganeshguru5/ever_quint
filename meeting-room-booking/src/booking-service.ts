import { db } from "./db";
import { randomUUID } from "node:crypto";
import { HttpError } from "./rules";
import { booking, type BookingRow } from "./models";
export function createBooking(
  b: { roomId: string; title: string; organizerEmail: string },
  start: Date,
  end: Date,
  key: string | undefined,
  hash: string
) {
  const create = db.transaction(() => {
    const prior = key
      ? (db
          .prepare(
            "SELECT i.request_hash,b.* FROM idempotency i JOIN bookings b ON b.id=i.booking_id WHERE i.organizer_email=? AND i.idempotency_key=?"
          )
          .get(b.organizerEmail, key) as (BookingRow & { request_hash: string }) | undefined)
      : null;
    if (prior) {
      if (prior.request_hash !== hash)
        throw new HttpError(
          409,
          "Idempotency-Key was already used with a different request.",
          "ConflictError"
        );
      return booking(prior);
    }
    const overlap = db
      .prepare(
        "SELECT id FROM bookings WHERE room_id=? AND status='confirmed' AND start_time < ? AND end_time > ?"
      )
      .get(b.roomId, end.toISOString(), start.toISOString());
    if (overlap)
      throw new HttpError(
        409,
        "This room already has an overlapping confirmed booking.",
        "ConflictError"
      );
    const id = randomUUID();
    const newBooking: BookingRow = {
      id,
      room_id: b.roomId,
      title: b.title,
      organizer_email: b.organizerEmail,
      start_time: start.toISOString(),
      end_time: end.toISOString(),
      status: "confirmed",
    };
    db.prepare("INSERT INTO bookings VALUES(?,?,?,?,?,?,?)").run(
      newBooking.id,
      newBooking.room_id,
      newBooking.title,
      newBooking.organizer_email,
      newBooking.start_time,
      newBooking.end_time,
      newBooking.status
    );
    if (key)
      db.prepare("INSERT INTO idempotency VALUES(?,?,?,?)").run(b.organizerEmail, key, hash, id);
    return booking(newBooking);
  });
  return create.immediate();
}

const ONE_HOUR_MS = 60 * 60 * 1000;

export function cancelBooking(bookingId: string) {
  const cancel = db.transaction(() => {
    const findBooking = db.prepare("SELECT * FROM bookings WHERE id = ?");
    const existingBooking = findBooking.get(bookingId) as BookingRow | undefined;
    if (!existingBooking) {
      throw new HttpError(404, "Booking not found.", "NotFoundError");
    }
    if (existingBooking.status === "cancelled") {
      return booking(existingBooking);
    }

    const latestCancellation = new Date(existingBooking.start_time).getTime() - ONE_HOUR_MS;
    if (Date.now() > latestCancellation) {
      throw new HttpError(400, "Cancel at least one hour before the booking starts.");
    }

    db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(bookingId);
    return booking({ ...existingBooking, status: "cancelled" });
  });

  return cancel.immediate();
}
