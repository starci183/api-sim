# api-sim

api-sim giả lập API, webhook và màn hình của SePay, Meta (Facebook và Instagram), Google, TikTok, Zalo, Telegram, KiotViet, Haravan, Sapo, MISA AMIS, Dynamics 365, Booking.com, Agoda, Expedia, Trip.com và Traveloka. Bạn dùng nó để thử tích hợp mà không cần tài khoản thật.

## Bạn nhận được gì

- Mỗi hãng nghe ở một cổng riêng và giữ đúng đường dẫn của hãng. Ứng dụng của bạn chỉ đổi địa chỉ gốc.
- Khoá và token thử, sinh riêng cho mỗi bản chạy.
- Webhook gửi đến ứng dụng của bạn, ký theo cách của từng hãng.
- [API điều khiển](./control-api.md) (cần tài khoản) để bài kiểm thử tự động tạo sự kiện, đổi chế độ, tua đồng hồ và đọc nhật ký.
- Màn hình web để làm thử, đổi cấu hình và xem nhật ký ([trên web](#trên-web)).

## Trên web

Đăng nhập, rồi chọn một người bịa ra để đóng vai (**Đóng vai** ở trang **Người đóng vai**). Menu có:

- **Tổng quan**: việc cần xem, các bước nối app, địa chỉ gọi và webhook của từng hãng, bảng đổi tên miền.
- Trang của từng hãng, có **Địa chỉ gọi** và hai tab, **Làm thử** và **Cấu hình**.
- **Nhật ký** (`/logs`): lọc theo loại (**Mọi loại**, **API**, **Webhook**, **Điều khiển**), **Tìm theo đích**, **Hãng** và **Chỉ lỗi**. Bấm một dòng để xem chi tiết; dòng webhook có nút **Gửi lại ngay**.
- **Kết nối AI** (`/connect`): **Tạo khoá** cho trợ lý AI ([MCP](./mcp.md)).

Tab **Làm thử**:

- Bên trái: chọn việc, điền biểu mẫu, bấm nút của việc đó. Việc do một người làm thì bấm **Đổi** để đóng vai người khác. **Cấp quyền app** chỉ làm được sau khi app đã mở trang đăng nhập của hãng.
- Hãng chưa có địa chỉ webhook thì trang hỏi ngay tại chỗ (**Lưu địa chỉ**). Google không có ô này.
- Bên phải: chọn cách hãng trả lời ([chế độ](./modes.md)): **Bình thường**, **Gửi trùng**, **Chậm 10 giây**, **Lỗi 500**, **Hết hạn token**.
- Dưới đó là **App của bạn nhận được**: header, **Thân**, **App trả về** và **Chuỗi đã ký, để so với app**. Khi app trả sai, trang nói lý do, lịch gửi lại và có nút **Gửi lại ngay**.
- Khi một việc không gửi webhook, dưới nút vừa bấm hiện **Đã xong, không có webhook nào được gửi** kèm lý do, ví dụ chưa có địa chỉ webhook hoặc app chưa đăng ký nhận.
- **Giờ giả lập và dữ liệu**: **Tốc độ gửi lại**, **Tua 1 giờ**, **Tua 24 giờ**, **Về giờ thật** và nút xoá dữ liệu (ví dụ **Xoá dữ liệu SePay**). Đồng hồ chung cho mọi hãng.

Ứng dụng của bạn mở trang đăng nhập của một hãng thì thấy trang xin quyền giả lập, với **Cho phép** và **Từ chối**.

## Những gì nó không làm

- Nó không phải dịch vụ của hãng và không gọi đến hãng. Không có giao dịch, tin nhắn hay video thật.
- Nó không thay cho bước kiểm tra cuối với tài khoản thật. Một số hành vi là **suy đoán**, vì hãng không công bố. Mỗi trang hãng ghi rõ.
- Nó chỉ có các endpoint ghi trong trang của từng hãng.
- Dữ liệu giả lập không nằm trong cơ sở dữ liệu. Nó nằm trong bộ nhớ và thư mục `.sim/`. PostgreSQL chỉ giữ tài khoản đăng nhập của chính api-sim. Redis giữ các sự kiện mới nhất của [luồng trực tiếp](./control-api.md#luồng-trực-tiếp) trong ít phút.

## Dữ liệu là bịa

Mọi tên, số điện thoại, email (`@example.test`), số tài khoản và giao dịch đều bịa. Đừng bao giờ nhập khoá thật hay dữ liệu khách hàng vào đây.

Các tên SePay, Meta, Google, TikTok, Zalo, Telegram, KiotViet, Haravan, Sapo, MISA AMIS, Dynamics 365, Booking.com, Agoda, Expedia, Trip.com, Traveloka, ezCloud và iPOS.vn thuộc về chủ của chúng. Logo của các hãng cũng vậy, và chỉ được dùng để bạn nhận ra hãng nào đang được giả lập. Dự án này không chính thức: api-sim không liên kết với họ.

Traveloka, Trip.com và logo của họ thuộc về chủ của chúng: logo là biểu tượng hãng công bố (`traveloka.com/favicon.ico`, `vn.trip.com/favicon64.png`), giữ nguyên, chỉ để nhận ra hãng nào đang được giả lập.

## Giấy phép

[MIT](https://github.com/starci183/api-sim/blob/main/LICENSE).

## Đọc tiếp

1. [Chạy trên máy](./start.md)
2. [Trỏ ứng dụng vào giả lập](./connect.md)
3. [Webhook](./webhooks.md) và [các chế độ](./modes.md)
4. Trang của hãng: [SePay](./vendors/sepay.md), [Meta](./vendors/facebook.md), [Google](./vendors/google.md), [TikTok](./vendors/tiktok.md), [Zalo](./vendors/zalo.md), [Agoda](./vendors/agoda.md), [Expedia](./vendors/expedia.md), [Booking.com](./vendors/booking.md), [Dynamics 365](./vendors/dynamics365.md)
5. [Kế hoạch](./plan.md)
