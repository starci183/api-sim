# Tổng quan  (gallery: overview/home, route /overview)
Mục tiêu: trả lời "app của tôi nối được chưa, và cái gì đang hỏng?" ngay khi mở.
Thao tác: GET /_sim/vendors, GET /_sim/log, GET /_sim/origins, GET /_sim/clock (có sẵn).
Dữ liệu: năm hãng với chế độ, địa chỉ webhook, lần gửi gần nhất và mã app trả về, đọc từ nhật ký. Mẫu: SePay, http://host.docker.internal:4777/hook, 200 lúc 14:02; Facebook & Instagram chưa điền; Google chưa điền; TikTok https://shop.example.test/tiktok, 500 lúc 13:40, còn gửi lại 3 lần; Zalo đang ở chế độ "Lỗi 500".
Trạng thái, mỗi cái một section: overview/home; overview/home-first-visit (chưa hãng nào có webhook); overview/home-loading; overview/home-error.
Quyền: người đã đăng nhập. Dữ liệu giả lập dùng chung cho mọi người trên bản cài này: nói một lần, ngắn, ở chỗ người ta cần biết.
Bố cục: khung WorkspaceShell (xem mục Khung). Một khối trắng giữa giữ việc chính, theo thứ tự: (1) việc cần xem, chỉ khi có: webhook không tới, hãng đang bị đặt lỗi, mỗi dòng một câu và một nút; (2) các hãng, mỗi nhóm một danh sách: logo, tên, chế độ khi khác bình thường, app trả gì lần gần nhất, địa chỉ webhook, địa chỉ gọi chép được, nút Mở. Cột phải đứng trên nền xám: (3) nối AI: một dòng dẫn tới /connect; (4) hàng gập "Bảng đổi tên miền", câu trả lời ngay trên hàng là số tên miền. Lần đầu: ba bước nối app đứng thay phần (1), mỗi bước có nút làm luôn; xong bước nào bước đó tự đánh dấu theo dữ liệu thật.
Khung (dùng chung cho mọi trang trong, thầy đổi ngày 2026-12-30): vùng ngăn nhau bằng nền, không bằng đường kẻ; nền xám, đúng một khối trắng giữ việc.
Thanh trên: api-sim; câu giả lập (Badge cảnh báo); cửa hàng đang xem (logo, tên, mũi xuống); người đang đóng vai (tên trên, "Đang đóng vai" dưới, mũi xuống). Menu người đóng vai có đổi người, Tài liệu, ngôn ngữ, tài khoản thật và Đăng xuất. Menu cửa hàng do nhánh lane/sim-shops làm; tới lúc đó chỗ này chỉ hiện cửa hàng mẫu, không bấm.
Thanh bên: nút thu nhỏ ở đầu (nhớ trên máy, mặc định mở, thu lại còn một cột icon có tên khi rê chuột); Tổng quan, Nhật ký; các nhóm hãng; cuối thanh là Kết nối AI. Nhóm hãng: "Nhắn tin và mạng xã hội": Zalo, Facebook & Instagram, Telegram, TikTok, Google; "Bán hàng và thanh toán": SePay, KiotViet, Haravan, Sapo, iPOS.vn; "Khách sạn": Booking.com, Agoda, Traveloka, Trip.com, ezCloud; "Kế toán và CRM": MISA AMIS, Dynamics 365. Chỉ hiện hãng đã có và nhóm có hãng; hiện nay là Zalo, Facebook & Instagram, TikTok, Google, SePay. Cửa sổ thấp thì cả danh sách cuộn trong thanh, Kết nối AI ở cuối danh sách; chỉ nút thu nhỏ đứng yên.
Ở 390: thanh trên có tên trang, dưới tên là câu giả lập, bên phải hai ảnh cửa hàng và người; khối trắng chạm hai mép, không bo góc, lề trong 16; BottomNav bốn chỗ Tổng quan, Hãng, Nhật ký, Thêm; tờ Hãng xếp theo cùng các nhóm.
Câu "GIẢ LẬP: không phải trang thật của hãng" (luật 1, mục 7 của docs/guide/content/vi/plan.md) đứng trên thanh trên của mọi trang trừ các trang Preview, không đóng được; trang công khai, đăng nhập và cấp quyền giữ dải riêng của chúng.
Tên hãng đi kèm logo của hãng, đúng màu của chủ nó (luật 3, thầy đổi ngày 2026-12-29; TikTok có xanh và đỏ sau nốt đen).
Grammar: WorkspaceShell, Sidebar, TopBar, BottomNav, Page chrome="panes", PaneGrid, Pane, PaneSection, Section kind="list", Badge, Avatar, Popover, IconButton, Accordion, EmptyNotice.
Hành động chính: không có nút chính khi mọi thứ yên; khi có việc cần xem thì nút của việc gấp nhất.
Lọc: không (năm dòng).
Việc đổi: khung mới; danh sách theo nhóm thay bảng năm cột để khối trắng còn chỗ cho cột phải; ba bước chỉ hiện ở lần đầu.
Xung đột: không.
