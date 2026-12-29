# Trang giới thiệu  (gallery: landing/home, route /)
Mục tiêu: lời thầy ngày 2026-12-29 (tối): "redesign ux ui và có gg auth, có thêm 1 phần là mcp ... kiểu cho user xài, cần illustrate". Một lập trình viên lạ hiểu trong ba giây đây là bản đóng thế của năm hãng, rồi vào dùng hoặc nối AI vào.
Thao tác: không gọi máy chủ. Năm mẫu webhook viết sẵn trong trang, đúng tên trường của be/src/modules/domain/<hãng>.
Dữ liệu: như bản cũ (năm hãng, việc làm được, địa chỉ công khai, một webhook mẫu mỗi hãng: xem fe/apps/web/src/modules/config/samples.ts và vendors.ts). Phần AI: địa chỉ https://api.api-sim.starci.org/mcp và ba câu mẫu người dùng nói với AI: "Giả lập khách chuyển 250.000 đ, nội dung DH1042", "Cho SePay gửi trùng webhook một lần", "Vì sao webhook vừa rồi không tới app của tôi?".
Trạng thái: landing/home (SePay đang chọn), landing/home-google (Google không gửi thân, chỉ có header). Trang tĩnh nên không có tải, trống, lỗi.
Quyền: ai cũng xem được. "Mở công cụ" đưa người chưa đăng nhập tới /auth/signin, người đã đăng nhập tới /overview.
Bố cục: (1) SiteHeader: api-sim, Tài liệu, GitHub, Đăng nhập; (2) Hero hai nửa: chữ bên trái, tranh illustrations/landing-hero bên phải, ở 390 tranh nằm dưới hai nút; (3) khối chọn hãng: việc test được, địa chỉ, webhook mẫu, là phần chỉ sản phẩm này có nên đứng ngay sau hero; (4) phần "Để AI bấm giúp": ba câu mẫu bên trái, địa chỉ MCP chép được bên phải, một liên kết tới /connect; (5) Footer. Không có khẩu hiệu, không lời khen, không dải logo.
Grammar: SiteHeader, Hero (media: Illustration 4:3, assetSlot), SurfaceCard, Tabs (panels), DescriptionList, CodeBlock, CopyField, Footer.
Hành động chính: "Mở công cụ".
Lọc: không có.
Việc đổi: thêm tranh, thêm phần MCP, thêm Đăng nhập trên đầu trang.
Xung đột: không.
