# Quy ước dự án đặt phòng

Chỉ dùng file trong `starter-booking-app-14`, không cần và không đọc hội thoại cũ. Đọc theo thứ tự: file này → `docs/design/README.md` → `docs/handoff.md`. Người giao việc: chị Linh. Lời giao mẫu Bài 14 nằm ở `docs/newcomer-task.md`; không cần đọc nhật ký `docs/ai-log.md` hoặc `docs/bai14-log.md` để nhận việc.

## Chạy và cấu trúc

- Node >=22.13 (`node:sqlite`). `npm install` nếu thiếu dependencies; PowerShell dùng `npm.cmd` nếu cần.
- Hai terminal: `npm run server` (API 5191), `npm run dev` (web 5190, proxy `/api`). Build: `npm run build`.
- `server/db.js`: SQLite, seed; `server/index.js`: API thuần Node.
- `src/main.jsx`: điều hướng state `screen`, `TITLES`, `.nav-btn`; mỗi màn một component default export.
- `src/styles.css`: CSS chung, dùng biến màu hiện có; class Tổng quan tiền tố `.overview-`.

## Quy tắc bắt buộc

- **Không làm mất thông tin:** không DELETE bản ghi, không reset/xóa DB, không DROP bảng/cột, không ghi đè lịch cũ. Hủy giữ bản ghi với `cancelled_at`; đổi giờ giữ bản cũ đã hủy và tạo bản mới bằng transaction (đã có).
- Tổng quan chỉ đọc: thêm GET, không thay schema hay nghiệp vụ đặt/hủy/đổi giờ. Tính thống kê từ SQLite thật, chỉ lịch `cancelled_at IS NULL`; lịch hủy vẫn lưu DB nhưng không xuất hiện trên Tổng quan.
- Không thêm dependencies. Không hardcode số mockup trong UI, không dùng mock data khi API lỗi.
- UI/lỗi tiếng Việt có dấu; API camelCase, DB snake_case. Ngày ISO `YYYY-MM-DD`, giờ `HH:MM`. UI dùng ngày địa phương, không lấy ngày từ `toISOString()`.
- Fetch có cleanup/AbortController hoặc cờ `active` tránh phản hồi cũ ghi đè sau đổi tuần/unmount. Có tải/lỗi/thử lại/trống.
- Ưu tiên yêu cầu trực tiếp > AGENTS > đặc tả > ảnh mockup; ghi nhận lệch và sửa theo đặc tả.

## Hoàn thành

Build qua, API khớp thiết kế, không thay đổi dữ liệu sau GET; kiểm tra tuần trống, lịch hủy/đổi giờ, ngày sai. Báo kiểm tra thực sự đã chạy và phần chưa kiểm, không nhận đã xem browser khi chỉ build.
