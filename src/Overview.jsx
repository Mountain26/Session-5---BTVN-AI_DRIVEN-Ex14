import {useEffect, useState} from 'react';

const localISO = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const fromISO = (value) => new Date(`${value}T12:00:00`);
const shift = (value, count) => {
  const date = fromISO(value);
  date.setDate(date.getDate() + count);
  return localISO(date);
};
const currentMonday = () => {
  const date = new Date();
  date.setDate(date.getDate() - (date.getDay() + 6) % 7);
  return localISO(date);
};
const fullDate = (value) => fromISO(value).toLocaleDateString('vi-VN');
const shortDate = (value) => {
  const date = fromISO(value);
  return `${date.getDay() === 0 ? 'CN' : `T${date.getDay() + 1}`} ${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
};
const hours = (value) => (value / 60).toLocaleString('vi-VN', {minimumFractionDigits: 1, maximumFractionDigits: 1});
const usage = (ratio) => ratio >= 0.7 ? 'Quá tải' : ratio >= 0.3 ? 'Vừa' : 'Ít dùng';
const usageClass = (ratio) => ratio >= 0.7 ? 'high' : ratio >= 0.3 ? 'medium' : 'low';

export default function Overview() {
  const [from, setFrom] = useState(currentMonday);
  const to = shift(from, 6);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setResult(null);
    setError(false);
    fetch(`/api/overview?from=${from}&to=${to}`, {signal: controller.signal})
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data) => { if (active) setResult(data); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; controller.abort(); };
  }, [from, to, retry]);
  // Match the response range even during the render before the effect clears old data.
  const data = result?.from === from && result?.to === to ? result : null;

  return <section className="overview-screen" aria-label="Tổng quan tuần">
    <div className="overview-week">
      <h2>{fullDate(from)} – {fullDate(to)}</h2>
      <div className="overview-week-actions">
        <button className="btn-secondary" onClick={() => setFrom(shift(from, -7))}>Tuần trước</button>
        <button className="btn-secondary" onClick={() => setFrom(currentMonday())}>Tuần này</button>
        <button className="btn-secondary" onClick={() => setFrom(shift(from, 7))}>Tuần sau</button>
      </div>
    </div>
    <p className="overview-note">Chỉ gồm lịch còn hiệu lực, không gồm lịch hủy. Tỷ lệ sử dụng tính T2–T6, 08:00–18:00; không thể hiện phòng đang trống.</p>
    {error ? <div role="alert" className="overview-panel"><p className="error-text">Không tải được tổng quan</p><button className="btn-secondary" onClick={() => setRetry(retry + 1)}>Thử lại</button></div> : !data ? <p role="status" className="status-text">Đang tải tổng quan…</p> : <>
      <div className="overview-stats">
        <article className="overview-stat"><h3>Lịch còn hiệu lực</h3><strong>{data.totals.activeCount}</strong></article>
        <article className="overview-stat"><h3>Tổng giờ đã đặt</h3><strong>{hours(data.totals.bookedMinutes)} <small>giờ</small></strong></article>
        <article className="overview-stat"><h3>Phòng có lịch / tổng phòng</h3><strong>{data.rooms.filter((room) => room.activeCount > 0).length}/{data.rooms.length}</strong></article>
      </div>
      {data.totals.activeCount === 0 && <p className="overview-empty" role="status">Tuần này chưa có lịch nào.</p>}
      <section className="overview-panel"><h2>Phân bổ theo phòng</h2>
        <div className="overview-scroll" role="region" aria-label="Bảng phân bổ phòng, có thể cuộn ngang" tabIndex={0}><table className="overview-table"><caption>Số lịch, thời lượng và tỷ lệ sử dụng mỗi phòng</caption>
          <thead><tr><th scope="col">Phòng</th><th scope="col">Sức chứa</th><th scope="col">Số lịch</th><th scope="col">Giờ đặt</th><th scope="col">Tỷ lệ sử dụng</th></tr></thead>
          <tbody>{data.rooms.map((room) => <tr key={room.id}><th scope="row">{room.name}</th><td>{room.capacity} người</td><td>{room.activeCount}</td><td>{hours(room.bookedMinutes)}</td><td><span className={`overview-usage overview-usage-${usageClass(room.utilization)}`}>{Math.round(room.utilization * 100)}% · {usage(room.utilization)}</span></td></tr>)}</tbody>
        </table></div>
        {!data.rooms.length && <p>Chưa có phòng họp nào.</p>}
        <p className="overview-note">Nhãn tham khảo: Quá tải ≥70%, Vừa ≥30%, Ít dùng &lt;30%. Không giới hạn việc đặt phòng.</p>
      </section>
      <section className="overview-panel"><h2>Mật độ lịch theo ngày</h2><p className="overview-note">Số lịch mỗi phòng mỗi ngày, gồm cả ngoài giờ và cuối tuần.</p>
        <div className="overview-legend" aria-label="Chú giải mật độ">{['0 lịch', '1 lịch', '2 lịch', '≥3 lịch'].map((label, index) => <span key={label} className={`overview-density overview-density-${index}`}>{label}</span>)}</div>
        <div className="overview-scroll" role="region" aria-label="Lưới lịch theo ngày, có thể cuộn ngang" tabIndex={0}><table className="overview-table overview-grid"><caption>Số lịch theo phòng và ngày</caption><thead><tr><th scope="col">Phòng</th>{data.days.map((day) => <th key={day.date} scope="col">{shortDate(day.date)}</th>)}</tr></thead>
          <tbody>{data.rooms.map((room) => <tr key={room.id}><th scope="row">{room.name}</th>{data.days.map((day) => { const count = day.rooms.find((item) => item.roomId === room.id).activeCount; return <td key={day.date}><span className={`overview-density overview-density-${Math.min(3, count)}`} aria-label={`${room.name}, ${shortDate(day.date)}: ${count} lịch`}>{count}</span></td>; })}</tr>)}</tbody>
        </table></div>
      </section>
      <section className="overview-panel"><h2>Chi tiết lịch trong tuần</h2>
        {data.bookings.length ? <div className="overview-scroll" role="region" aria-label="Chi tiết lịch, có thể cuộn ngang" tabIndex={0}><table className="overview-table"><caption>Các lịch còn hiệu lực theo ngày và giờ</caption><thead><tr><th scope="col">Ngày</th><th scope="col">Giờ</th><th scope="col">Phòng</th><th scope="col">Nội dung</th><th scope="col">Người đặt</th></tr></thead><tbody>{data.bookings.map((booking) => <tr key={booking.id}><td>{shortDate(booking.date)}</td><td>{booking.startTime}–{booking.endTime}</td><td>{booking.roomName}</td><td>{booking.title}</td><td>{booking.owner}</td></tr>)}</tbody></table></div> : <p>Không có lịch chi tiết trong tuần này.</p>}
      </section>
    </>}
  </section>;
}
