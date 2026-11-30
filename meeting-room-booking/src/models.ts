export type BookingRow = {
  id: string;
  room_id: string;
  title: string;
  organizer_email: string;
  start_time: string;
  end_time: string;
  status: "confirmed" | "cancelled";
};

export const booking = (r: BookingRow) => ({
  id: r.id,
  roomId: r.room_id,
  title: r.title,
  organizerEmail: r.organizer_email,
  startTime: r.start_time,
  endTime: r.end_time,
  status: r.status,
});
