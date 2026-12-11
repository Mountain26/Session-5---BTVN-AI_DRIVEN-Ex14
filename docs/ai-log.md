# Nhật ký giao dựng màn ở hội thoại mới

> Bản sao tham khảo từ bài dựng màn trước. Đường dẫn thực tế trong lời giao gốc là `starter-booking-app`; bản sao đã thay đường dẫn cho dễ mở. Nhật ký Bài 14 thực tế nằm ở `docs/bai14-log.md`.

## Lời giao thực tế

```text
Làm trong `starter-booking-app-14`. Hãy dựng màn Tổng quan theo `AGENTS.md` và `docs/design/README.md`, chỉ dựa vào file trong dự án, không đọc hội thoại cũ. Tự đọc mã hiện có rồi triển khai API, component và điều hướng/CSS theo phương án đã chọn. Không làm mất thông tin, không reset DB hay thêm thư viện. Chạy build và kiểm tra khả dụng; báo file thay đổi, câu hỏi còn thiếu, điểm làm lệch và kết quả kiểm. Ghi rõ phần chưa kiểm bằng trình duyệt.
```

## Cách cô lập ngữ cảnh

Giao nguyên văn lời trên cho agent `build_from_project` với `fork_turns="none"`: không kế thừa hội thoại trước, cùng truy cập mã và tài liệu dự án. Đây là phiên agent mới thực tế, không phải tự viết lại lời đáp giả lập. Không gửi bổ sung quy tắc nghiệp vụ ngoài file.

## Kiểm và sửa

Agent đọc tài liệu và dựng `server/overview.js`, route GET trong `server/index.js`, `src/Overview.jsx`, tab trong `src/main.jsx` và CSS. Không cần hỏi thêm nghiệp vụ. API chỉ SELECT, giữ nguyên luồng hủy/đổi giờ và schema.

| Chỗ lệch/thiếu phát hiện | Cách kiểm | Sửa và kiểm lại |
|---|---|---|
| Nhãn tỷ lệ chỉ có chữ, chưa phân biệt màu như wireframe | Review `Overview.jsx` và CSS với ảnh A | Thêm ba class đỏ/xanh/xám, giữ chữ để không phụ thuộc màu; ghi rõ màu vào R6 tránh ảnh/đặc tả thiếu nhất quán |
| API ban đầu cố định cổng, không chạy fixture tách biệt được | Đọc script kiểm thử và server | Cho phép `PORT`, mặc định vẫn 5191, log cổng thực; dùng `PORT=0` trong test |
| Script kiểm thử có 9 placeholder trong khi bookings có 8 cột | Chạy `npm test`, SQLite báo sai số cột | Sửa về 8, chạy lại qua 13 kiểm tra |

## Bằng chứng kiểm tra

- Node v22.18.0; `npm ci --no-audit --no-fund` thành công, không thêm dependency.
- `npm run build` thành công. Lần chạy sandbox ban đầu esbuild không đọc được thư mục cha; chạy lại theo quyền build đã có thì qua.
- `npm test`: **13/13 kiểm tra đạt**, dùng chính HTTP API và SQLite fixture trong thư mục tạm, không dùng dữ liệu giả trong UI.
- Bao phủ: loại lịch hủy/bản cũ đổi giờ; 4 lịch hiệu lực = 420 phút trong fixture; tỷ lệ giờ hành chính; đủ 3 phòng × 7 ngày; cuối tuần tỷ lệ 0; tuần chỉ lịch hủy bằng 0; clamp tỷ lệ 1; đầu vào sai; giới hạn 31 ngày; ngày nhuận; so toàn bộ bản ghi trước/sau GET không đổi.
- Không reset hay xóa DB người dùng. Fixture được dọn sau chạy.
- Chạy API thật trên 5191 sau khi dựng; checkout ban đầu chưa có DB nên ứng dụng tạo seed theo luồng khởi động có sẵn. GET tuần 14–20/12/2026 trả 3 lịch, 210 phút; mở SQLite read-only so toàn bộ bookings trước/sau GET không đổi.
- Chưa thao tác UI bằng trình duyệt; responsive, điều hướng và trạng thái được review mã/build, không coi đó là bằng chứng kiểm trực quan.

## Tự xem lại

Từ thư mục dự án, chạy hai terminal `npm.cmd run server` và `npm.cmd run dev`, mở `http://localhost:5190`, chọn Tổng quan. Nếu ngày máy là 11/12/2026, bấm Tuần sau để xem seed 14–20/12. Kiểm chuyển tuần, tuần trống, màn 375px; dừng API rồi đổi tuần để xem lỗi, bật API và bấm Thử lại. Không tạo/hủy lịch thật chỉ để kiểm thử.
