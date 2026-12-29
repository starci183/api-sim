# Tổng quan  (gallery: overview/home, route /overview)
Mục tiêu: trả lời "app của tôi nối được chưa, và cái gì đang hỏng?" ngay khi mở.
Thao tác: GET /_sim/vendors, GET /_sim/log, GET /_sim/origins, GET /_sim/clock (có sẵn).
Dữ liệu: năm hãng với chế độ, địa chỉ webhook, lần gửi gần nhất và mã app trả về, đọc từ nhật ký. Mẫu: SePay, http://host.docker.internal:4777/hook, 200 lúc 14:02; Facebook & Instagram chưa điền; Google chưa điền; TikTok https://shop.example.test/tiktok, 500 lúc 13:40, còn gửi lại 3 lần; Zalo đang ở chế độ "Lỗi 500".
Trạng thái, mỗi cái một section: overview/home; overview/home-first-visit (chưa hãng nào có webhook); overview/home-loading; overview/home-error.
Quyền: người đã đăng nhập. Dữ liệu giả lập dùng chung cho mọi người trên bản cài này: nói một lần, ngắn, ở chỗ người ta cần biết.
Bố cục: khung WorkspaceShell với Sidebar (xem mục Khung). Trong trang, theo thứ tự: (1) việc cần xem, chỉ khi có: webhook không tới, hãng đang bị đặt lỗi, mỗi dòng một câu và một nút; (2) bảng năm hãng: Hãng, Địa chỉ gọi (chép được), Webhook về app, Lần gần nhất, Chế độ; bấm dòng mở trang hãng; (3) nối AI: một dòng dẫn tới /connect; (4) hàng gập cuối trang: "Bảng đổi tên miền", câu trả lời ngay trên hàng là số tên miền. Lần đầu: ba bước nối app đứng thay phần (1), mỗi bước có nút làm luôn; xong bước nào bước đó tự đánh dấu theo dữ liệu thật.
Khung (dùng chung cho mọi trang trong): Sidebar ba nhóm: không tên: Tổng quan, Nhật ký; "Hãng": SePay, Facebook & Instagram, Google, TikTok, Zalo; "Nối": Kết nối AI. Cuối thanh: Hồ sơ đang đóng vai (tên giả) và tài khoản thật trong một menu, có Đăng xuất. Thanh trên: api-sim, giờ giả lập (chỉ hiện khi đã tua, có nút về giờ thật), liên kết Tài liệu. Ở 390: BottomNav bốn chỗ Tổng quan, Hãng, Nhật ký, Thêm. Hiện nay thanh trên cắt mất Zalo và mọi mục sau nó ở 1280 đến 1440: đây là lỗi phải hết.
Trên cùng luôn có dải "GIẢ LẬP: không phải trang thật của hãng" (luật 1, mục 7 của docs/guide/content/vi/plan.md), mỏng một dòng, ở mọi trang trừ các trang Preview.
Tên hãng đi kèm logo của hãng (luật 3, thầy đổi ngày 2026-12-29).
Grammar: WorkspaceShell, Sidebar, TopBar, BottomNav, Page, Section, DataTable, Chip, CopyField, Accordion, EmptyNotice.
Hành động chính: không có nút chính khi mọi thứ yên; khi có việc cần xem thì nút của việc gấp nhất.
Lọc: không (năm dòng).
Việc đổi: bảng thay danh sách dài; ba bước chỉ hiện ở lần đầu; thanh bên thay thanh trên.
Xung đột: không.
