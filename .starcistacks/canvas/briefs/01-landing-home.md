# Trang giới thiệu (gallery: landing/home, route /)

Mục tiêu: người tích hợp biết cách thử một webhook trước khi đăng nhập.
Thao tác: đọc SAMPLE_TAB_NAMES, WEBHOOK_SAMPLES và vendorPublicUrl. Đổi hãng tại chỗ, chép địa chỉ, mở công cụ hoặc tài liệu. Không gửi yêu cầu thử từ trang này.
Dữ liệu: 15 hãng theo samples.ts. SePay báo tiền vào, Google báo lịch đổi, Facebook báo tin nhắn, Zalo nhận tin, Telegram báo update, Haravan báo đơn đổi. Dùng đúng tên và biểu tượng từng hãng.
Trạng thái: landing/home (SePay) và landing/home-google (chỉ có header). Nội dung tĩnh, không có tải hoặc lỗi đọc.
Quyền: công khai. Mở công cụ đến đăng nhập hoặc Tổng quan theo phiên.
Bố cục: Hero có tranh khối xanh hiện có. Tiêu đề “Thử API và webhook” và mô tả “Dùng dữ liệu mẫu của 15 hãng để thử thanh toán, tin nhắn và đặt phòng ngay trong ứng dụng của bạn.” Hai nút “Mở công cụ” và “Xem mẫu webhook”. Tài liệu trên thanh đầu. Phần “Mẫu webhook của 15 hãng” có tab logo và tên, menu “Hãng khác” cho phần không vừa, hãng đang chọn luôn hiện. Trong thẻ của mẫu, bên trái “Bạn có thể thử” và “Địa chỉ API”, bên phải “Webhook ứng dụng nhận được”. 390 xếp dọc. Cuối trang “Thử với AI qua MCP” với ba câu mẫu và địa chỉ MCP có nhãn.
Grammar: Hero primaryAction có mũi tên cuối, secondaryAction tới #webhook-samples, Illustration, Section, Tabs views secondary ngoài SurfaceCard của một mẫu, Grid pair, DescriptionList, CopyField, CodeBlock.
Hành động chính: Mở công cụ.
Lọc: không có. Chọn hãng đổi toàn bộ mẫu.
Việc đổi: xem mẫu ngay từ đầu trang và chọn cả các hãng cuối danh sách qua menu.
Xung đột: số hãng trong bản vẽ cũ đã lỗi thời, dùng danh sách hiện hành trong mã.
