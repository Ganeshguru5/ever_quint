process.env.TZ = process.env.ROOM_TZ ?? "Asia/Kolkata";
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public type = "ValidationError"
  ) {
    super(message);
  }
}
export function validateBusinessHours(start: Date, end: Date) {
  if (start >= end) throw new HttpError(400, "startTime must be before endTime");
  const duration = (end.getTime() - start.getTime()) / 60000;
  if (duration < 15 || duration > 240)
    throw new HttpError(400, "Booking duration must be between 15 minutes and 4 hours");
  const cur = new Date(start);
  while (cur < end) {
    const day = cur.getDay(),
      minutes = cur.getHours() * 60 + cur.getMinutes();
    if (day === 0 || day === 6 || minutes < 480 || minutes >= 1200)
      throw new HttpError(400, "Bookings are allowed Monday-Friday, 08:00-20:00");
    const close = new Date(cur);
    close.setHours(20, 0, 0, 0);
    if (end.getTime() > close.getTime())
      throw new HttpError(400, "Bookings are allowed Monday-Friday, 08:00-20:00");
    const next = new Date(cur);
    next.setHours(24, 0, 0, 0);
    cur.setTime(Math.min(next.getTime(), end.getTime()));
  }
}

export const overlaps = (aStart: Date, aEnd: Date, bStart: Date, bEnd: Date) =>
  aStart < bEnd && aEnd > bStart;

export function businessMinutes(from: Date, to: Date) {
  let minutes = 0;
  const day = new Date(from);
  day.setHours(0, 0, 0, 0);
  while (day < to) {
    if (day.getDay() !== 0 && day.getDay() !== 6) {
      const open = new Date(day);
      open.setHours(8, 0, 0, 0);
      const close = new Date(day);
      close.setHours(20, 0, 0, 0);
      minutes +=
        Math.max(
          0,
          Math.min(to.getTime(), close.getTime()) - Math.max(from.getTime(), open.getTime())
        ) / 60000;
    }
    day.setDate(day.getDate() + 1);
  }
  return minutes;
}
