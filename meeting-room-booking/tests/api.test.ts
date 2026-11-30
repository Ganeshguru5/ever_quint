import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import app from "../src/app";
import { db } from "../src/db";
import { cancelBooking, createBooking } from "../src/booking-service";
beforeEach(() => {
  db.exec("DELETE FROM idempotency;DELETE FROM bookings;DELETE FROM rooms;");
});
describe("meeting room API", () => {
  it("creates and lists rooms", async () => {
    const r = await request(app)
      .post("/rooms")
      .send({ name: "Board Room", capacity: 8, floor: 2, amenities: ["screen"] });
    expect(r.status).toBe(201);
    expect((await request(app).get("/rooms?minCapacity=5")).body).toHaveLength(1);
  });
  it("creates an idempotent booking and rejects overlap", async () => {
    const room = await request(app)
      .post("/rooms")
      .send({ name: "A", capacity: 4, floor: 1, amenities: [] });
    const body = {
      roomId: room.body.id,
      title: "Planning",
      organizerEmail: "a@example.com",
      startTime: "2027-01-04T10:00:00+05:30",
      endTime: "2027-01-04T11:00:00+05:30",
    };
    const one = await request(app).post("/bookings").set("Idempotency-Key", "k1").send(body);
    expect(one.status).toBe(201);
    const again = await request(app).post("/bookings").set("Idempotency-Key", "k1").send(body);
    expect(again.body.id).toBe(one.body.id);
    const conflict = await request(app).post("/bookings").set("Idempotency-Key", "k2").send(body);
    expect(conflict.status).toBe(409);
  });
  it("rejects a booking outside working hours", async () => {
    const room = await request(app)
      .post("/rooms")
      .send({ name: "B", capacity: 2, floor: 0, amenities: [] });
    const r = await request(app)
      .post("/bookings")
      .set("Idempotency-Key", "x")
      .send({
        roomId: room.body.id,
        title: "x",
        organizerEmail: "x@y.com",
        startTime: "2027-01-04T07:00:00+05:30",
        endTime: "2027-01-04T08:00:00+05:30",
      });
    expect(r.status).toBe(400);
  });
});

import { validateBusinessHours, overlaps } from "../src/rules";
it("validates duration and working hours", () => {
  expect(() =>
    validateBusinessHours(
      new Date("2027-01-04T10:00:00+05:30"),
      new Date("2027-01-04T10:10:00+05:30")
    )
  ).toThrow();
  expect(() =>
    validateBusinessHours(
      new Date("2027-01-04T19:00:00+05:30"),
      new Date("2027-01-04T20:01:00+05:30")
    )
  ).toThrow();
  expect(overlaps(new Date(0), new Date(10), new Date(10), new Date(20))).toBe(false);
});
it("clips utilization and permits cancellation", async () => {
  const room = await request(app)
    .post("/rooms")
    .send({ name: "Report", capacity: 3, floor: 1, amenities: [] });
  const b = await request(app)
    .post("/bookings")
    .send({
      roomId: room.body.id,
      title: "Report",
      organizerEmail: "a@b.com",
      startTime: "2099-01-05T10:00:00+05:30",
      endTime: "2099-01-05T12:00:00+05:30",
    });
  expect(b.status).toBe(201);
  const q = { from: "2099-01-05T11:00:00+05:30", to: "2099-01-05T13:00:00+05:30" };
  const report = await request(app).get("/reports/room-utilization").query(q);
  expect(report.body[0].totalBookingHours).toBe(1);
  expect(report.body[0].utilizationPercent).toBe(0.5);
  expect((await request(app).post(`/bookings/${b.body.id}/cancel`)).status).toBe(200);
  expect(
    (await request(app).get("/reports/room-utilization").query(q)).body[0].totalBookingHours
  ).toBe(0);
});

it("rejects cancellation inside the one-hour cutoff and accepts it at the cutoff", () => {
  db.prepare("INSERT INTO rooms VALUES (?, ?, ?, ?, ?)").run("cutoff", "Cutoff", 2, 1, "[]");
  const start = new Date("2027-01-04T10:00:00+05:30");
  const end = new Date("2027-01-04T11:00:00+05:30");
  const booking = createBooking(
    { roomId: "cutoff", title: "Planning", organizerEmail: "a@example.com" },
    start,
    end,
    undefined,
    ""
  );
  const clock = vi.spyOn(Date, "now");
  try {
    clock.mockReturnValue(start.getTime() - 59 * 60 * 1000);
    expect(() => cancelBooking(booking.id)).toThrow("Cancel at least one hour");
    expect(db.prepare("SELECT status FROM bookings WHERE id = ?").get(booking.id))
      .toEqual({ status: "confirmed" });

    clock.mockReturnValue(start.getTime() - 60 * 60 * 1000);
    expect(cancelBooking(booking.id).status).toBe("cancelled");

    clock.mockReturnValue(start.getTime());
    expect(cancelBooking(booking.id).status).toBe("cancelled");
  } finally {
    clock.mockRestore();
  }
});
