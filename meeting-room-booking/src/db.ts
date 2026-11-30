import Database from "better-sqlite3";
export const db = new Database(
  process.env.DB_FILE ?? (process.env.NODE_ENV === "test" ? ":memory:" : "booking.sqlite")
);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.pragma("busy_timeout = 5000");
db.exec(`
CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY,name TEXT NOT NULL COLLATE NOCASE UNIQUE,capacity INTEGER NOT NULL,floor INTEGER NOT NULL,amenities TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS bookings(id TEXT PRIMARY KEY,room_id TEXT NOT NULL,title TEXT NOT NULL,organizer_email TEXT NOT NULL,start_time TEXT NOT NULL,end_time TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN ('confirmed','cancelled')),FOREIGN KEY(room_id) REFERENCES rooms(id));
CREATE INDEX IF NOT EXISTS idx_bookings_room_time ON bookings(room_id,start_time,end_time);
CREATE TABLE IF NOT EXISTS idempotency(organizer_email TEXT NOT NULL,idempotency_key TEXT NOT NULL,request_hash TEXT NOT NULL,booking_id TEXT NOT NULL,PRIMARY KEY(organizer_email,idempotency_key),FOREIGN KEY(booking_id) REFERENCES bookings(id));
`);
