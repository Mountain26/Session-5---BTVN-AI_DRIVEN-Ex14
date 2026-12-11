# Nhật ký Bài 14 — Tiếp nhận không có hội thoại cũ

## Bộ tài liệu và phạm vi

`AGENTS.md`, `docs/design/` (nhu cầu, lý do chọn, ảnh A/B, API, Mermaid), `docs/handoff.md` và `docs/newcomer-task.md`. Giữ CSS đơn giản, số liệu lấy SQLite, loại lịch hủy khỏi mọi chỉ số và danh sách. Vì Tổng quan đã được dựng ở bài trước, người mới kiểm tra và hoàn thiện bản có sẵn, không dựng lại màn thứ hai.

## Lần 1

Giao nguyên lời mẫu trong `docs/newcomer-task.md` cho agent `b14_first`, `fork_turns="none"`, không truyền lịch sử hội thoại. Lần này chạy trên thư mục nguồn trước khi tách bản Bài 14; đường dẫn trong lời giao khi đó là `starter-booking-app`. Không cung cấp thêm nghiệp vụ ngoài file.

Kết quả thực tế: build qua, 13 kiểm tra qua, API với DB thật trả tuần 14–20/12/2026 có 3 lịch/210 phút, 3 phòng/7 ngày; snapshot rooms+bookings trước/sau GET giống nhau. Không có câu hỏi nghiệp vụ, không thấy mã lệch đặc tả, không sửa file.

**Chỗ tài liệu còn thiếu do agent chỉ ra:** yêu cầu so bản ghi trước/sau nhưng không có lệnh sẵn, khiến người mới phải tự viết Node/SQLite read-only qua stdin. Cần phân biệt kiểm fixture có sẵn trạng thái hủy/đổi giờ với thực hiện PATCH thật.

## Sửa bộ tài liệu

- Thêm `scripts/check-data.mjs`: mở DB thật read-only, đối chiếu hàm tổng hợp dùng bởi API với SQL độc lập, so tổng/phòng/ngày/danh sách và snapshot bản ghi. Không cần API chạy.
- Handoff thêm lệnh đối chiếu, cách chọn tuần, xử lý DB chưa tồn tại và lỗi quyền build/PowerShell/cổng bận.
- Giữ `npm test` kiểm HTTP với fixture tạm; không dùng fixture thay dữ liệu UI. Không thực hiện PATCH trên DB thật chỉ để kiểm.
- Tách bản nộp riêng thành `starter-booking-app-14`, không mang theo DB/node_modules/dist của bản nguồn.

## Lần 2

Chạy lại bằng agent `b14_separate_second` không kế thừa hội thoại, cùng lời mẫu đổi đường dẫn sang bản Bài 14. Build và 13 test qua; `check-data` báo thiếu DB vì bản riêng không mang DB từ bản gốc. Agent hỏi liệu “chưa sửa file” có cho phép server tạo DB seed hay không; chưa khởi tạo để tránh hiểu sai. Không có lệch nghiệp vụ hay UI cần sửa qua đọc mã.

**Sửa sau lần 2:** lời mẫu và handoff phân biệt rõ không sửa source/tài liệu với việc cho phép chạy install/build/test/server, sinh thư mục build và DB mới nếu chưa tồn tại. Cấm reset/sửa DB đã có. Làm rõ giới hạn kiểm utilization/fixture/PATCH để không báo quá mức đã kiểm.

## Xác nhận sau sửa

Giao nguyên lời mẫu mới cho agent `b14_confirm`, `fork_turns="none"`. Agent chỉ đọc AGENTS → thiết kế → handoff và mã, không đọc nhật ký; không cần hỏi lại về quyền khởi tạo DB.

Kết quả thực chạy: build qua, `npm test` 13/13 qua. Agent khởi động server tạo `server/data.db` vì trước đó chưa tồn tại, đúng phạm vi lời mẫu; không reset DB nào. `check-data` qua cả tuần 14–20/12 và tuần trống 07–13/12. Tuần seed có 3 lịch, 210 phút, 3 phòng, tỷ lệ 0.02/0.02/0.03; số liệu tổng/phòng/ngày/danh sách khớp SQL và snapshot bản ghi trước/sau hàm tổng hợp không đổi.

Không phát hiện lệch đặc tả qua đọc mã/API. Không sửa mã nguồn hay CSS trong Bài 14; các sửa tập trung vào tài liệu nhận việc và script kiểm read-only. Chưa kiểm UI bằng browser hay thực hiện PATCH hủy/đổi giờ, đúng giới hạn đã ghi trong handoff.

Agent xác nhận thêm HTTP GET cho cả hai tuần khớp SQLite read-only, bản ghi trước/sau không đổi. API và Vite khởi động thành công, đã dừng các server kiểm thử. Dev gặp cùng lỗi quyền esbuild như build nên handoff được bổ sung rõ lỗi quyền áp dụng cả build/dev. Kết luận của agent: không còn câu hỏi bắt buộc, tài liệu đủ để nhận việc.

## Giới hạn kiểm chứng

Chưa thao tác trực tiếp trong trình duyệt: desktop/375px, trạng thái mạng, chuyển tuần nhanh. Các kiểm tra đó có checklist trong handoff; không đánh dấu là đã đạt chỉ dựa vào build.
