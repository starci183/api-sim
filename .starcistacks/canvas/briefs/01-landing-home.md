# Trang giới thiệu  (gallery: landing/home, route /)
Mục tiêu: lời thầy ngày 2026-12-29: "ghi đơn giản là công cụ test thôi, landing làm kiểu khác". Một màn: nói đây là công cụ test, cho xem mỗi hãng gửi gì, rồi vào dùng.
Thao tác: không gọi máy chủ. Năm mẫu webhook viết sẵn trong trang, đúng tên trường của be/src/modules/domain/<hãng>.
Dữ liệu: năm hãng, việc làm được, địa chỉ công khai (docs/guide/content/vi/connect.md), một webhook mẫu rút gọn của mỗi hãng.
Trạng thái: landing/home (SePay đang chọn), landing/home-google (Google không gửi thân, chỉ có header). Ba hãng còn lại cùng dạng với SePay. Không có tải, trống, lỗi: trang tĩnh.
Quyền: ai cũng xem được. "Mở công cụ" đưa người chưa đăng nhập tới /auth/signin, người đã đăng nhập tới /overview.
Grammar: SiteHeader, Hero, SurfaceCard, Tabs (panels), DescriptionList, CodeBlock, Footer.
Hành động chính: "Mở công cụ".
Lọc: không có.
Việc đổi: "/" thành trang giới thiệu; màn đăng nhập đang ở "/" chuyển nguyên sang /auth/signin.
Xung đột: plan.md đặt đăng nhập ở "/"; lời thầy ngày 2026-12-29 đặt trang giới thiệu ở đó. Theo lời thầy.
