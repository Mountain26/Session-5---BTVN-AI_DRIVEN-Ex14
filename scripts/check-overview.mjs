import assert from 'node:assert/strict';
import {mkdtemp, copyFile, writeFile, rm, readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {DatabaseSync} from 'node:sqlite';

// Chạy chính API dự án với SQLite fixture riêng, không chạm server/data.db.
const root = fileURLToPath(new URL('../', import.meta.url));
const temp = await mkdtemp(join(tmpdir(), 'booking-overview-'));
let child;
let db;
let checks = 0;
try {
  const modules = (await readdir(join(root, 'server'))).filter(name => name.endsWith('.js'));
  await Promise.all(modules.map(name => copyFile(join(root, 'server', name), join(temp, name))));
  await writeFile(join(temp, 'package.json'), '{"type":"module"}');
  db = new DatabaseSync(join(temp, 'data.db'));
  db.exec(`CREATE TABLE rooms (id INTEGER PRIMARY KEY, name TEXT NOT NULL, capacity INTEGER NOT NULL);
    CREATE TABLE bookings (id INTEGER PRIMARY KEY, room_id INTEGER NOT NULL REFERENCES rooms(id),
      owner TEXT NOT NULL, title TEXT NOT NULL, date TEXT NOT NULL, start_time TEXT NOT NULL,
      end_time TEXT NOT NULL, cancelled_at TEXT);
    INSERT INTO rooms VALUES (1,'Phòng Sen',6),(2,'Phòng Trúc',10),(3,'Phòng Mai',20);`);
  const insert = db.prepare('INSERT INTO bookings VALUES (?,?,?,?,?,?,?,?)');
  const fixtures = [
    [1,1,'2026-12-14','09:00','10:00','2026-12-01T00:00:00Z'], // bản cũ đổi giờ
    [2,1,'2026-12-14','10:00','11:00',null],
    [3,1,'2026-12-14','08:00','18:00','2026-12-01T00:00:00Z'],
    [4,1,'2026-12-15','07:00','09:00',null],
    [5,1,'2026-12-19','09:00','11:00',null],
    [6,2,'2026-12-16','17:00','19:00',null],
    [7,1,'2027-01-04','09:00','10:00','2026-12-01T00:00:00Z'],
    [8,1,'2027-02-01','08:00','18:00',null],
    [9,1,'2027-02-01','00:00','23:59',null], // dữ liệu cũ vượt dung lượng: clamp
  ];
  for (const [id, room, date, start, end, cancelled] of fixtures) {
    insert.run(id, room, 'Người thử', `Lịch ${id}`, date, start, end, cancelled);
  }
  const snapshot = () => JSON.stringify({rooms: db.prepare('SELECT * FROM rooms ORDER BY id').all(), bookings: db.prepare('SELECT * FROM bookings ORDER BY id').all()});
  const before = snapshot();
  child = spawn(process.execPath, [join(temp, 'index.js')], {cwd: temp, env: {...process.env, PORT:'0'}, stdio:['ignore','pipe','pipe']});
  let stderr = '';
  child.stderr.on('data', chunk => stderr += chunk);
  const port = await new Promise((accept, reject) => {
    const timer = setTimeout(() => reject(new Error(`API không sẵn sàng: ${stderr}`)), 10000);
    let output = '';
    child.stdout.on('data', chunk => {
      output += chunk;
      const match = output.match(/API: http:\/\/localhost:(\d+)/);
      if (match) {clearTimeout(timer); accept(Number(match[1]));}
    });
    child.once('error', error => {clearTimeout(timer); reject(error);});
    child.once('exit', code => {clearTimeout(timer); reject(new Error(`API thoát ${code}: ${stderr}`));});
  });
  const get = async query => {
    const response = await fetch(`http://localhost:${port}/api/overview${query}`, {signal: AbortSignal.timeout(5000)});
    return {status: response.status, body: await response.json()};
  };
  const check = (name, fn) => {fn(); checks++; console.log(`PASS ${name}`);};
  const week = await get('?from=2026-12-14&to=2026-12-20');
  check('Lọc lịch hủy và chỉ tính bản mới đổi giờ', () => {
    assert.equal(week.status, 200);
    assert.deepEqual(week.body.totals, {activeCount:4, bookedMinutes:420});
    assert.deepEqual(week.body.bookings.map(b => b.id), [2,4,6,5]);
    assert(week.body.bookings.every(b => b.cancelledAt === null));
    assert.equal('cancelledCount' in week.body.totals, false);
  });
  check('Phút thực khác phút sử dụng giờ hành chính', () => {
    assert.equal(week.body.workdays, 5);
    assert.deepEqual(week.body.rooms.map(r => [r.id,r.activeCount,r.bookedMinutes,r.utilization]), [[1,3,300,0.04],[2,1,120,0.02],[3,0,0,0]]);
  });
  check('Đủ phòng/ngày và ô số 0', () => {
    assert.equal(week.body.days.length, 7);
    assert(week.body.days.every(d => d.rooms.length === 3));
    assert.equal(week.body.days[1].rooms[0].bookedMinutes, 120);
    assert.equal(week.body.days[6].rooms[0].activeCount, 0);
  });
  const weekend = await get('?from=2026-12-19&to=2026-12-20');
  check('Cuối tuần: vẫn tính thời lượng, tỷ lệ bằng 0', () => {
    assert.equal(weekend.body.workdays, 0);
    assert.equal(weekend.body.totals.bookedMinutes, 120);
    assert(weekend.body.rooms.every(r => r.utilization === 0));
  });
  const empty = await get('?from=2027-01-04&to=2027-01-10');
  check('Tuần chỉ lịch hủy được coi là trống, vẫn giữ phòng', () => {
    assert.deepEqual(empty.body.totals, {activeCount:0, bookedMinutes:0});
    assert.equal(empty.body.bookings.length, 0);
    assert.equal(empty.body.rooms.length, 3);
  });
  const cap = await get('?from=2027-02-01&to=2027-02-01');
  check('Giới hạn tỷ lệ tối đa 1 với dữ liệu cũ bất thường', () => assert.equal(cap.body.rooms[0].utilization, 1));
  for (const query of ['', '?from=2026-02-30&to=2026-03-01', '?from=14-12-2026&to=2026-12-20', '?from=2026-12-20&to=2026-12-14', '?from=2026-12-01&to=2027-01-01']) {
    const bad = await get(query);
    check(`Từ chối đầu vào sai: ${query || 'thiếu tham số'}`, () => {
      assert.equal(bad.status, 400);
      assert.deepEqual(bad.body, {error:'Thông tin chưa hợp lệ'});
    });
  }
  const max = await get('?from=2026-12-01&to=2026-12-31');
  const leap = await get('?from=2028-02-29&to=2028-02-29');
  check('Chấp nhận đúng 31 ngày và ngày nhuận hợp lệ', () => {
    assert.equal(max.status, 200); assert.equal(max.body.days.length, 31); assert.equal(leap.status, 200);
  });
  check('GET không thay đổi bất kỳ bản ghi nào', () => assert.equal(snapshot(), before));
  console.log(`Hoàn tất ${checks} kiểm tra. DB thật không bị chạm tới.`);
} finally {
  if (child && child.exitCode === null) {const exited = once(child, 'exit'); child.kill(); await exited;}
  db?.close();
  // Chỉ dọn thư mục tạm do lần chạy này tạo, nằm trong tmpdir.
  if (resolve(temp).startsWith(resolve(tmpdir()) + sep) && temp.includes('booking-overview-')) await rm(temp, {recursive:true, force:true});
}
