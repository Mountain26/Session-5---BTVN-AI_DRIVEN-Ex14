# Thiết kế màn Tổng quan tuần

## 1. Nhu cầu tự định nghĩa

**Người dùng:** chị Linh, quản lý nhóm đặt phòng. Mỗi đầu tuần cần quyết định phòng nào nên được phân bổ thêm, ngày nào nhiều lịch để phối hợp lịch họp. Đây là giả định thiết kế của bài tập, không phải kết quả phỏng vấn thực tế.

**Cần thấy:** số lịch còn hiệu lực (khối lượng việc), tổng giờ đã đặt (thời lượng), phòng có lịch/tổng phòng (mức phân bổ), tỷ lệ sử dụng từng phòng (so sánh), lưới phòng × ngày (ngày dày lịch), danh sách chi tiết (đối chiếu ai đặt). Không suy ra phòng đang trống từ tỷ lệ cả tuần; không có chức năng sửa/hủy ở màn này.

## 2. Hai phương án và lựa chọn

| Tiêu chí | A — Bảng điều khiển tuần | B — Timeline từng ngày |
|---|---|---|
| Bố cục | 3 thẻ số, bảng phòng, lưới ngày, chi tiết | Trục giờ 08–18, mỗi phòng một làn |
| So sánh cả tuần | Nhìn ngay | Phải cuộn 7 ngày |
| Xem giờ cụ thể | Qua danh sách | Rõ hơn |
| Dựng bằng React/CSS hiện có | Dễ, không thư viện | Phải tính tọa độ/khối chồng |
| Màn hẹp | Bảng cuộn trong khung | Trục giờ khó đọc |

**Chọn A:** giải quyết nhu cầu “tình hình chung” nhanh hơn và triển khai vừa phạm vi bài tập. B phù hợp câu hỏi “giờ nào còn phòng” hơn. Hai ảnh dưới là wireframe, số chỉ minh họa, không làm nguồn dữ liệu ứng dụng.

![Phương án A được chọn](./option-a.svg)

![Phương án B không chọn](./option-b.svg)

## 3. Quy tắc dữ liệu

| Mã | Quy tắc |
|---|---|
| R1 | Không làm mất thông tin: màn chỉ GET; không xóa, sửa bản ghi hay schema. Hủy/đổi giờ giữ lịch sử trong DB theo luồng có sẵn. |
| R2 | Toàn bộ số liệu, lưới, danh sách Tổng quan chỉ tính `cancelled_at IS NULL`. Đổi giờ chỉ tính bản mới. Không có thống kê lịch hủy ở màn này. |
| R3 | Mặc định tuần chứa hôm nay theo ngày địa phương máy người dùng, thứ Hai–Chủ Nhật, gồm hai đầu. Tuần trước/sau dịch đúng 7 ngày kể cả giao tháng/năm. |
| R4 | `bookedMinutes` là tổng thời lượng thực lịch hiệu lực, gồm cuối tuần/ngoài giờ. UI đổi sang giờ, làm tròn 1 chữ số thập phân, dấu phẩy. |
| R5 | `utilization` mỗi phòng = phút hiệu lực thuộc T2–T6 08:00–18:00 / (600 × số ngày làm việc trong khoảng). Cắt phần ngoài giờ, không tính cuối tuần. Không có ngày làm việc → 0. API làm tròn 2 chữ số, giới hạn 0–1. |
| R6 | UI tỷ lệ ×100: >=70% “Quá tải” màu đỏ, >=30% “Vừa” màu xanh, còn lại “Ít dùng” màu xám. Nhãn tham khảo, không chặn đặt. Lưới 4 mức 0,1,2,>=3 lịch, luôn hiện số; không nhầm mật độ số lịch với % thời gian. |
| R7 | Luôn trả mọi phòng và mọi ngày trong khoảng, kể cả 0. Phòng có lịch = `activeCount > 0`. Không có phòng hiển thị 0/0. Tuần chỉ có lịch hủy cũng là tuần trống. |

Giả định DB có ngày/giờ hợp lệ, lịch cùng một ngày, kết thúc sau bắt đầu. Luồng đặt phòng hiện có ngăn chồng lịch. Màn không tự sửa dữ liệu cũ.

## 4. Sơ đồ dữ liệu — giữ schema

```mermaid
erDiagram
  rooms ||--o{ bookings : contains
  rooms {
    INTEGER id PK
    TEXT name
    INTEGER capacity
  }
  bookings {
    INTEGER id PK
    INTEGER room_id FK
    TEXT owner
    TEXT title
    TEXT date
    TEXT start_time
    TEXT end_time
    TEXT cancelled_at "NULL = hiệu lực; khác NULL = lịch sử hủy"
  }
```

## 5. Hợp đồng API

`GET /api/overview?from=2026-12-14&to=2026-12-20`

Thiếu/sai định dạng ISO, ngày không có thật, `from > to`, khoảng trên 31 ngày (gồm hai đầu): `400 {"error":"Thông tin chưa hợp lệ"}`.

Thành công 200, ví dụ rút gọn một phòng/một ngày (phản hồi thật phải đủ mọi phòng và ngày):

```json
{
  "from":"2026-12-14", "to":"2026-12-20", "workdays":5,
  "totals":{"activeCount":1,"bookedMinutes":60},
  "rooms":[{"id":1,"name":"Phòng Sen","capacity":6,"activeCount":1,"bookedMinutes":60,"utilization":0.02}],
  "days":[{"date":"2026-12-14","rooms":[{"roomId":1,"activeCount":1,"bookedMinutes":60}]}],
  "bookings":[{"id":1,"roomId":1,"roomName":"Phòng Sen","owner":"Nam","title":"Họp nhóm tuần","date":"2026-12-14","startTime":"09:00","endTime":"10:00","cancelledAt":null}]
}
```

Phòng theo id, ngày tăng dần; lịch theo `date,startTime,id`. `cancelledAt` trong danh sách luôn null. Không có `cancelledCount`. Mọi thống kê dùng cùng tập lịch hiệu lực trong khoảng. UI suy ra số phòng có lịch từ `rooms`.

## 6. Luồng dữ liệu

```mermaid
sequenceDiagram
  actor Linh as Chị Linh
  participant UI as Overview.jsx
  participant API as GET /api/overview
  participant DB as SQLite
  Linh->>UI: Mở Tổng quan / đổi tuần
  UI->>API: from, to của tuần địa phương
  API->>DB: SELECT rooms
  API->>DB: SELECT bookings JOIN rooms, lọc ngày và cancelled_at IS NULL
  API->>API: Gom phòng/ngày, tính phút và tỷ lệ
  API-->>UI: JSON dữ liệu thật
  UI-->>Linh: Thẻ số, bảng phòng, lưới ngày, chi tiết
```

```mermaid
flowchart LR
  B[(bookings)] --> F{cancelled_at IS NULL?}
  F -->|Có| A[Hiệu lực trong khoảng ngày] --> S[Thống kê và danh sách]
  F -->|Không| H[Giữ lịch sử trong DB, loại khỏi Tổng quan]
  R[(rooms)] --> Z[Bổ sung phòng và ngày số 0] --> S
```

## 7. Giao diện và nghiệm thu

- Tab Tổng quan dùng điều hướng state hiện có. Thứ tự: tuần → 3 thẻ → bảng phòng → lưới 7 ngày → chi tiết.
- Ngày bảng dạng `T2 14/12`, thanh tuần hiện đủ năm. Chú thích tỷ lệ chỉ tính T2–T6 08:00–18:00 và không gồm lịch hủy.
- Loading “Đang tải tổng quan…”, không hiện dữ liệu tuần cũ dưới nhãn tuần mới. Lỗi “Không tải được tổng quan” và nút “Thử lại” đúng tuần hiện tại. Không fallback dữ liệu giả.
- Trống “Tuần này chưa có lịch nào.”, vẫn có bảng/lưới phòng số 0.
- Desktop và 375px: nav xuống dòng khi cần, thẻ xếp dọc, bảng cuộn trong khung; màu luôn kèm chữ/số.
- Kiểm build; đối chiếu API với DB thật; kiểm lịch hủy/đổi giờ, cuối tuần, ngày sai, tuần trống, bản ghi trước/sau GET không đổi. Với seed nguyên bản tuần 14–20/12/2026: 3 lịch, 210 phút; đây chỉ là mốc tham khảo khi DB chưa thay đổi.
- Ngày 11/12/2026 thuộc tuần 07–13/12: phải bấm Tuần sau để xem seed. Không cố định UI vào tuần có dữ liệu.

Lời giao thành viên mới Bài 14: `docs/newcomer-task.md`. Nhật ký thử/sửa/thử lại: `docs/bai14-log.md`. `docs/task-prompt.md` và `docs/ai-log.md` là tham khảo bài dựng màn trước.

Lệnh kiểm tra tự động: `npm test` (SQLite tạm, không sửa DB người dùng). API mặc định cổng 5191; cho phép biến môi trường `PORT` để chạy kiểm thử tách biệt, `PORT=0` chọn cổng ngẫu nhiên và in cổng thực trong log `API: http://localhost:<port>`.
