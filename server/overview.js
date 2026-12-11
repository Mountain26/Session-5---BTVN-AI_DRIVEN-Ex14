const DAY_MS = 86400000;

function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

export function getOverview(db, from, to) {
  const start = parseDate(from);
  const end = parseDate(to);
  if (!start || !end || start > end || (end - start) / DAY_MS >= 31) return null;

  const rooms = db.prepare('SELECT id, name, capacity FROM rooms ORDER BY id').all()
    .map((room) => ({...room, activeCount: 0, bookedMinutes: 0, utilization: 0}));
  const days = [];
  let workdays = 0;
  for (let stamp = start.getTime(); stamp <= end.getTime(); stamp += DAY_MS) {
    const date = new Date(stamp);
    if (date.getUTCDay() >= 1 && date.getUTCDay() <= 5) workdays += 1;
    days.push({date: date.toISOString().slice(0, 10), rooms: rooms.map((room) => ({roomId: room.id, activeCount: 0, bookedMinutes: 0}))});
  }
  const bookings = db.prepare(`
    SELECT b.id, b.room_id AS roomId, r.name AS roomName, b.owner, b.title,
      b.date, b.start_time AS startTime, b.end_time AS endTime, b.cancelled_at AS cancelledAt
    FROM bookings b JOIN rooms r ON r.id = b.room_id
    WHERE b.cancelled_at IS NULL AND b.date >= ? AND b.date <= ?
    ORDER BY b.date, b.start_time, b.id
  `).all(from, to);
  const roomMap = new Map(rooms.map((room) => [room.id, room]));
  const dayMap = new Map(days.map((day) => [day.date, new Map(day.rooms.map((room) => [room.roomId, room]))]));
  const workingMinutes = new Map(rooms.map((room) => [room.id, 0]));
  const totals = {activeCount: bookings.length, bookedMinutes: 0};
  for (const booking of bookings) {
    const duration = minutes(booking.endTime) - minutes(booking.startTime);
    totals.bookedMinutes += duration;
    for (const bucket of [roomMap.get(booking.roomId), dayMap.get(booking.date).get(booking.roomId)]) {
      bucket.activeCount += 1;
      bucket.bookedMinutes += duration;
    }
    const weekday = parseDate(booking.date).getUTCDay();
    if (weekday >= 1 && weekday <= 5) {
      const clipped = Math.max(0, Math.min(1080, minutes(booking.endTime)) - Math.max(480, minutes(booking.startTime)));
      workingMinutes.set(booking.roomId, workingMinutes.get(booking.roomId) + clipped);
    }
  }
  for (const room of rooms) {
    room.utilization = workdays ? Math.round(Math.min(1, Math.max(0, workingMinutes.get(room.id) / (600 * workdays))) * 100) / 100 : 0;
  }
  return {from, to, workdays, totals, rooms, days, bookings};
}
