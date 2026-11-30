import { cancelBooking, createBooking } from "./booking-service";
import { booking, type BookingRow } from "./models";
import express, { Request, Response, NextFunction } from "express";
const router = express.Router();
import { z } from "zod";
import { randomUUID, createHash } from "node:crypto";
import { db } from "./db";
import { businessMinutes, HttpError, validateBusinessHours } from "./rules";

const roomSchema = z.object({
  name: z.string().trim().min(1),
  capacity: z.number().int().min(1),
  floor: z.number().int(),
  amenities: z.array(z.string()),
});
const bookingSchema = z.object({
  roomId: z.union([z.string(), z.number()]).transform(String),
  title: z.string().trim().min(1),
  organizerEmail: z.string().email(),
  startTime: z.string().datetime({ offset: true }),
  endTime: z.string().datetime({ offset: true }),
});
const parse = <T extends z.ZodTypeAny>(schema: T, body: unknown): z.output<T> => {
  const r = schema.safeParse(body);
  if (!r.success)
    throw new HttpError(
      400,
      r.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ")
    );
  return r.data;
};
const room = (r: any) => ({ ...r, amenities: JSON.parse(r.amenities) });
const getRoom = (id: string) => db.prepare("SELECT * FROM rooms WHERE id=?").get(id) as any;
router.post("/rooms", (req, res) => {
  const b = parse(roomSchema, req.body);
  const id = randomUUID();
  try {
    db.prepare("INSERT INTO rooms VALUES(?,?,?,?,?)").run(
      id,
      b.name,
      b.capacity,
      b.floor,
      JSON.stringify(b.amenities)
    );
    res.status(201).json(room(getRoom(id)));
  } catch (e: any) {
    if (String(e.message).includes("UNIQUE"))
      throw new HttpError(409, "A room with this name already exists.", "ConflictError");
    throw e;
  }
});
router.get("/rooms", (req, res) => {
  const min = req.query.minCapacity ? Number(req.query.minCapacity) : undefined;
  if (min !== undefined && (!Number.isInteger(min) || min < 1))
    throw new HttpError(400, "minCapacity must be a positive integer");
  let rows = db
    .prepare("SELECT * FROM rooms WHERE (? IS NULL OR capacity>=?)")
    .all(min ?? null, min ?? null) as any[];
  if (req.query.amenity)
    rows = rows.filter((r) =>
      JSON.parse(r.amenities).some(
        (a: string) => a.toLowerCase() === String(req.query.amenity).toLowerCase()
      )
    );
  res.json(rows.map(room));
});
router.post("/bookings", (req, res) => {
  const b = parse(bookingSchema, req.body);
  const start = new Date(b.startTime),
    end = new Date(b.endTime);
  validateBusinessHours(start, end);
  if (!getRoom(b.roomId)) throw new HttpError(404, "Room not found.", "NotFoundError");
  const key = req.header("Idempotency-Key");
  const hash = createHash("sha256").update(JSON.stringify(b)).digest("hex");
  res.status(201).json(createBooking(b, start, end, key, hash));
});
router.get("/bookings", (req, res) => {
  const roomId = req.query.roomId ? String(req.query.roomId) : null,
    from = req.query.from
      ? parse(z.string().datetime({ offset: true }), req.query.from) &&
        new Date(String(req.query.from)).toISOString()
      : null,
    to = req.query.to
      ? parse(z.string().datetime({ offset: true }), req.query.to) &&
        new Date(String(req.query.to)).toISOString()
      : null,
    limit = parse(z.coerce.number().int().min(1).max(100), req.query.limit ?? 20),
    offset = parse(z.coerce.number().int().min(0), req.query.offset ?? 0);
  if (from && to && from >= to) throw new HttpError(400, "from must precede to");
  const where =
    "WHERE (? IS NULL OR room_id=?) AND (? IS NULL OR end_time>?) AND (? IS NULL OR start_time<?)";
  const args = [roomId, roomId, from, from, to, to];
  const total = (db.prepare(`SELECT count(*) n FROM bookings ${where}`).get(...args) as any).n;
  const rows = db
    .prepare(`SELECT * FROM bookings ${where} ORDER BY start_time LIMIT ? OFFSET ?`)
    .all(...args, limit, offset) as BookingRow[];
  res.json({ items: rows.map(booking), total, limit, offset });
});
router.post("/bookings/:id/cancel", (req, res) => {
  res.json(cancelBooking(req.params.id));
});

router.get("/reports/room-utilization", (req, res) => {
  const from = new Date(String(req.query.from)),
    to = new Date(String(req.query.to));
  if (
    !req.query.from ||
    !req.query.to ||
    !Number.isFinite(from.getTime()) ||
    !Number.isFinite(to.getTime()) ||
    from >= to
  )
    throw new HttpError(400, "Valid from and to are required, and from must be before to");
  const rooms = db.prepare("SELECT * FROM rooms").all() as any[];
  const availableMinutes = businessMinutes(from, to);
  const report = rooms.map((r) => {
    const rows = db
      .prepare(
        "SELECT start_time,end_time FROM bookings WHERE room_id=? AND status='confirmed' AND start_time<? AND end_time>?"
      )
      .all(r.id, to.toISOString(), from.toISOString()) as any[];
    const minutes = rows.reduce(
      (sum, x) =>
        sum +
        businessMinutes(
          new Date(Math.max(from.getTime(), new Date(x.start_time).getTime())),
          new Date(Math.min(to.getTime(), new Date(x.end_time).getTime()))
        ),
      0
    );
    return {
      roomId: r.id,
      roomName: r.name,
      totalBookingHours: Math.round((minutes / 60) * 100) / 100,
      utilizationPercent: availableMinutes ? Math.round((minutes / availableMinutes) * 10000) / 10000 : 0,
    };
  });
  res.json(report);
});
router.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  const e = err as any;
  res
    .status(e.status ?? 500)
    .json({
      error: e.type ?? "InternalServerError",
      message: e.status ? e.message : "An unexpected error occurred",
    });
});
export default router;
