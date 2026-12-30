# Nhật ký  (gallery: logs/list, route /logs)
Mục tiêu: tìm một lần gọi hay một webhook và hiểu vì sao nó hỏng.
Thao tác: GET /_sim/log, POST replay (có sẵn). Khung và dữ liệu thật của một dòng: be/src/modules/platform/simulation/simulation.contracts.ts (SimulationLogEntry, SimulationDelivery).
Dữ liệu: 8 dòng của năm hãng, cả ba loại API, Webhook, Điều khiển; một dòng app trả 500 đang chờ gửi lại, một dòng không kết nối được.
Trạng thái, mỗi cái một section: logs/list; logs/list-detail (một dòng mở: ngăn bên phải ở 1440, màn riêng ở 390); logs/list-empty; logs/list-no-match; logs/list-loading; logs/list-error.
Quyền: người đã đăng nhập.
Bố cục: khung như 03. Bảng: Giờ, Hãng, Loại, Việc (phương thức và đích), Kết quả (mã hoặc lý do bằng chữ), Thời gian. Dòng hỏng nhận ra được mà không cần đọc mã. Chi tiết: kết luận một câu trước ("App trả lời quá chậm, còn gửi lại 3 lần, lần tới 14:35"), nút "Gửi lại ngay", rồi yêu cầu, chữ ký, trả lời trong các hàng gập.
Grammar: Page, DataTable (search, filters), Drawer, CodeBlock, Accordion, Chip, EmptyNotice.
Hành động chính: không có; trong chi tiết là "Gửi lại ngay" khi gửi lại được.
Lọc: tìm theo đích, lọc hãng, lọc loại, "chỉ lỗi".
Việc đổi: danh sách thành bảng; thêm lọc "chỉ lỗi"; nếu GET /_sim/log chưa lọc được thì lọc ở màn hình, ghi rõ trong note.
Xung đột: không.
