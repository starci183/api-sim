# api-sim

api-sim giả lập API, webhook và màn hình của năm hãng: SePay, Meta (Facebook và Instagram), Google, TikTok và Zalo. Bạn dùng nó để thử tích hợp mà không cần tài khoản thật.

## Bạn nhận được gì

- Mỗi hãng nghe ở một cổng riêng và giữ đúng đường dẫn của hãng. Ứng dụng của bạn chỉ đổi địa chỉ gốc.
- Khoá và token thử, sinh riêng cho mỗi bản chạy.
- Webhook gửi đến ứng dụng của bạn, ký theo cách của từng hãng.
- [API điều khiển](./control-api.md) (cần tài khoản) để bài kiểm thử tự động tạo sự kiện, đổi chế độ, tua đồng hồ và đọc nhật ký.
- Màn hình web để đổi cấu hình và xem nhật ký.

## Những gì nó không làm

- Nó không phải dịch vụ của hãng và không gọi đến hãng. Không có giao dịch, tin nhắn hay video thật.
- Nó không thay cho bước kiểm tra cuối với tài khoản thật. Một số hành vi là **suy đoán**, vì hãng không công bố. Mỗi trang hãng ghi rõ.
- Nó chỉ có các endpoint ghi trong trang của từng hãng.
- Màn hình của các hãng chưa hoàn chỉnh. Ở thời điểm viết, chỉ tab cài đặt có nội dung. Việc còn lại làm qua [API điều khiển](./control-api.md).
- Dữ liệu giả lập không nằm trong cơ sở dữ liệu. Nó nằm trong bộ nhớ và thư mục `.sim/`. PostgreSQL chỉ giữ tài khoản đăng nhập của chính api-sim.

## Dữ liệu là bịa

Mọi tên, số điện thoại, email (`@example.test`), số tài khoản và giao dịch đều bịa. Đừng bao giờ nhập khoá thật hay dữ liệu khách hàng vào đây.

Các tên SePay, Meta, Google, TikTok và Zalo thuộc về chủ của chúng. Logo của các hãng cũng vậy, và chỉ được dùng để bạn nhận ra hãng nào đang được giả lập. Dự án này không chính thức: api-sim không liên kết với họ.

## Giấy phép

[MIT](https://github.com/starci183/api-sim/blob/main/LICENSE).

## Đọc tiếp

1. [Chạy trên máy](./start.md)
2. [Trỏ ứng dụng vào giả lập](./connect.md)
3. [Webhook](./webhooks.md) và [các chế độ](./modes.md)
4. Trang của hãng: [SePay](./vendors/sepay.md), [Meta](./vendors/facebook.md), [Google](./vendors/google.md), [TikTok](./vendors/tiktok.md), [Zalo](./vendors/zalo.md)
5. [Kế hoạch](./plan.md)
