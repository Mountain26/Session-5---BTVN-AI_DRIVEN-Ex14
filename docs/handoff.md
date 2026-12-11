# Bàn giao ngày đầu — nhóm đặt phòng (Bài 14)

## Nhận việc không cần hội thoại cũ

Mở đúng thư mục `starter-booking-app-14`. Đọc `AGENTS.md` rồi `docs/design/README.md`. Thiết kế đã chốt: Tổng quan tuần với số lịch hiệu lực, tổng giờ, phòng có lịch/tổng phòng, bảng mức sử dụng, lưới ngày và danh sách. Lý do của từng mục nằm ở phần 1 của đặc tả; không cần hỏi lại chị Linh về bố cục.

Ứng dụng đã có màn Tổng quan từ bài trước. Bạn tiếp nhận bằng cách kiểm tra và hoàn thiện phần còn thiếu, không dựng màn thứ hai. Nếu nhận bản starter chưa có màn, dựng theo cùng hợp đồng trong thiết kế. CSS đơn giản, dùng lại quy ước có sẵn.

## Bản đồ công việc

| Nơi | Vai trò |
|---|---|
| `src/main.jsx` | Tab và tiêu đề màn, điều hướng bằng state |
| `src/Overview.jsx` | Fetch, tuần địa phương, hiển thị và các trạng thái |
| `src/styles.css` | CSS chung; class Tổng quan có tiền tố `overview-` |
| `server/index.js` | Route GET `/api/overview` |
| `server/overview.js` | Tổng hợp SQLite, chỉ SELECT |
| `server/db.js` | DB và seed có sẵn, không sửa/reset |
| `scripts/check-overview.mjs` | Kiểm API với SQLite tạm |
| `scripts/check-data.mjs` | Đối chiếu hàm tổng hợp với SQL trên DB thật, mở read-only |

## Chạy trong ngày đầu

Node >=22.13. Từ thư mục dự án, chạy `npm.cmd install` nếu chưa có `node_modules`. Mở hai terminal riêng:

```powershell
npm.cmd run server
```

```powershell
npm.cmd run dev
```

Web `http://localhost:5190`, API `http://localhost:5191`, Vite proxy `/api`. Nếu cổng bận, kiểm tra terminal cũ trước, không tắt tiến trình không rõ nguồn. Mặc định giữ API 5191 khi chạy web; `PORT=0` chỉ dành cho test tách biệt.

DB là `server/data.db`, tạo seed tự động khi chạy server lần đầu. Lượt “chỉ kiểm tra” không sửa mã nguồn/tài liệu nhưng được chạy install/build/test và server, sinh node_modules/dist; nếu DB chưa tồn tại thì được để server khởi tạo theo luồng có sẵn. Không xóa/reset hay sửa DB đã có để kiểm thử. Seed 14–20/12/2026 chỉ có giá trị tham khảo khi chưa ai đổi dữ liệu. Ngày máy 11/12/2026 mặc định xem tuần 07–13/12, bấm Tuần sau để thấy tuần seed.

## Kiểm tra trước khi bàn giao

```powershell
npm.cmd run build
npm.cmd test
node scripts/check-data.mjs
npm.cmd run show:bookings
Invoke-RestMethod 'http://localhost:5191/api/overview?from=2026-12-14&to=2026-12-20' | ConvertTo-Json -Depth 8
```

- Build qua, `npm test` qua 13 kiểm tra. Test tự chạy server/cổng riêng, SQLite tạm; không thay DB người dùng. Fixture có sẵn bản ghi hủy/bản cũ đổi giờ để kiểm quy tắc lọc; test này không thực hiện luồng PATCH hủy/đổi giờ và không được báo là đã kiểm trọn các luồng đó.
- Đối chiếu API với SQLite thật trong cùng khoảng ngày; chỉ `cancelled_at IS NULL`. Không cố định kết quả bằng số seed nếu DB đã thay đổi.
- Mọi thống kê, ô lưới, danh sách đều bỏ lịch hủy và bản cũ đổi giờ. Bản ghi hủy vẫn giữ trong DB.
- So bản ghi trước/sau GET: không đổi. Không hủy/đổi giờ trên DB thật chỉ để thử; dùng fixture.

### Đối chiếu DB thật mà không phải tự viết lệnh SQL

`node scripts/check-data.mjs` chạy độc lập, không cần API đang chạy, mặc định kiểm tuần 14–20/12/2026. Script gọi chính hàm tổng hợp của API bằng kết nối SQLite read-only, so số lịch/phút/ID trong tổng/phòng/ngày/danh sách với truy vấn SQL độc lập và so bản ghi trước/sau; chưa đối chiếu độc lập utilization trên DB thật. `npm test` kiểm tỷ lệ và lớp HTTP bằng DB tạm. Đổi khoảng bằng `node scripts/check-data.mjs 2026-12-07 2026-12-13`. Không coi kết quả fixture là bằng chứng DB đang dùng có cùng số liệu.

Nếu chưa có DB, chạy `npm.cmd run server` để ứng dụng khởi tạo theo luồng bình thường, rồi chạy lại; không tự tạo/xóa/reset dữ liệu. `show:bookings` dùng module khởi tạo DB, chỉ chạy sau bước khởi động. Không đưa `server/data.db` vào bài nộp Git.

### Khi lệnh không chạy được

- `npm.ps1` bị PowerShell chặn: dùng `npm.cmd` như các ví dụ trên.
- `node:sqlite` không có: kiểm `node --version`, dùng Node >=22.13; không cài thư viện SQLite khác.
- Build hoặc dev báo esbuild `Access is denied` khi đọc thư mục cha trong sandbox: chạy lại lệnh tương ứng với quyền công cụ cho phép hoặc terminal dự án thông thường. Không sửa CSS/cấu hình để né lỗi quyền; nếu vẫn bị chặn, báo đúng lỗi môi trường.
- API chưa chạy/trùng cổng: kiểm tra terminal của chính dự án, giữ cổng 5191 cho web; không tắt tiến trình lạ. Test tự dùng cổng ngẫu nhiên nên không cần đổi Vite proxy.

## Checklist xem trực tiếp

- [ ] Có Tổng quan, ba màn cũ vẫn hoạt động.
- [ ] Tuần mặc định T2–CN, chuyển tuần qua tháng/năm đúng; bấm nhanh không hiện nhầm dữ liệu tuần cũ.
- [ ] Tuần trống hoặc chỉ có lịch hủy: số 0, đủ phòng/ngày, có thông báo trống.
- [ ] Loading có chữ; dừng API rồi chuyển tuần thấy lỗi; bật lại API, Thử lại khôi phục đúng tuần.
- [ ] 375px/desktop: nav xuống dòng, thẻ dọc khi hẹp, bảng cuộn trong khung. Không cần trang trí thêm.

## Báo cáo cuối

Nêu câu hỏi còn thiếu, giả định, file thay đổi (hoặc không cần sửa), lệnh và kết quả thực tế; ghi rõ phần chưa kiểm trình duyệt. Nếu tài liệu chưa đủ, chỉ rõ đoạn khiến phải hỏi, đề xuất sửa tài liệu để người sau không hỏi lại. Không cần đọc `docs/ai-log.md` hay hội thoại nào để làm được việc.
