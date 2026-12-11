import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {getOverview} from '../server/overview.js';

const path = fileURLToPath(new URL('../server/data.db', import.meta.url));
if (!existsSync(path)) {
  console.error('Chưa có server/data.db. Chạy npm.cmd run server một lần để ứng dụng khởi tạo, rồi chạy lại. Không reset DB.');
  process.exit(1);
}
const [from = '2026-12-14', to = '2026-12-20'] = process.argv.slice(2);
const db = new DatabaseSync(path, {readOnly:true});
try {
  const snapshot = () => JSON.stringify({rooms:db.prepare('SELECT * FROM rooms ORDER BY id').all(), bookings:db.prepare('SELECT * FROM bookings ORDER BY id').all()});
  const before = snapshot();
  const result = getOverview(db, from, to);
  assert(result, 'Khoảng ngày không hợp lệ: dùng from to dạng YYYY-MM-DD, tối đa 31 ngày.');
  const duration = '(CAST(substr(end_time,1,2) AS INTEGER)*60 + CAST(substr(end_time,4,2) AS INTEGER)) - (CAST(substr(start_time,1,2) AS INTEGER)*60 + CAST(substr(start_time,4,2) AS INTEGER))';
  const rows = db.prepare(`SELECT id, room_id, date, ${duration} AS minutes FROM bookings
    WHERE cancelled_at IS NULL AND date BETWEEN ? AND ? ORDER BY date,start_time,id`).all(from,to);
  assert.deepEqual(result.bookings.map(b => b.id), rows.map(b => b.id));
  assert(result.bookings.every(b => b.cancelledAt === null));
  const compare = (actual, list) => {
    assert.equal(actual.activeCount, list.length);
    assert.equal(actual.bookedMinutes, list.reduce((total,b) => total + b.minutes,0));
  };
  compare(result.totals, rows);
  assert.equal(result.rooms.length, db.prepare('SELECT COUNT(*) AS n FROM rooms').get().n);
  for (const room of result.rooms) compare(room, rows.filter(b => b.room_id === room.id));
  for (const day of result.days) {
    assert.equal(day.rooms.length, result.rooms.length);
    for (const room of day.rooms) compare(room, rows.filter(b => b.room_id === room.roomId && b.date === day.date));
  }
  assert.equal(snapshot(),before,'Dữ liệu đã thay đổi trong lúc kiểm tra; chạy lại khi không có người cập nhật lịch.');
  console.log(`PASS DB thật ${from} → ${to}: ${result.totals.activeCount} lịch hiệu lực, ${result.totals.bookedMinutes} phút.`);
  console.log('Tổng/phòng/ngày/danh sách khớp SQL; bản ghi trước/sau không đổi. DB được mở read-only.');
} finally {
  db.close();
}
