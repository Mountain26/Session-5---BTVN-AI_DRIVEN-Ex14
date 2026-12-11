# Bài 14 — Bộ khởi động cho thành viên mới

Bản riêng của Bài 14, kế thừa ứng dụng đặt phòng và màn Tổng quan đã dựng. Không cần đọc hội thoại cũ.

- Bắt đầu: [AGENTS.md](./AGENTS.md).
- Hiện gì, vì sao, mockup và API: [docs/design/README.md](./docs/design/README.md).
- Bàn giao ngày đầu: [docs/handoff.md](./docs/handoff.md).
- Lời giao cho hội thoại mới: [docs/newcomer-task.md](./docs/newcomer-task.md).
- Bằng chứng thử, sửa tài liệu và thử lại: [docs/bai14-log.md](./docs/bai14-log.md).

Từ thư mục này: `npm.cmd install`, rồi chạy `npm.cmd run server` và `npm.cmd run dev` trong hai terminal. Mở `http://localhost:5190`. Chỉ chạy một bản ứng dụng tại một thời điểm vì dùng chung cổng 5190/5191. DB của bản này nằm riêng ở `server/data.db`, được khởi tạo khi chạy server lần đầu; không sao chép hay xóa DB bản khác.
