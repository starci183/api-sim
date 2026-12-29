# Máy chủ công khai

Một bản chạy công khai cho nhóm phát triển dùng chung. Bản này chạy trên Docker Swarm, chỉ có môi trường prod; bản dev chạy trên máy của bạn ([bắt đầu](./start.md)).

| Cái gì        | Địa chỉ                               |
| ------------- | ------------------------------------- |
| Màn hình      | `https://api-sim.starci.org`          |
| API đăng nhập | `https://api.api-sim.starci.org`      |
| Hộp thư       | `https://mail.api-sim.starci.org`     |
| Tài liệu này  | `https://doc.api-sim.starci.org`      |
| SePay         | `https://sepay.api-sim.starci.org`    |
| Meta          | `https://meta.api-sim.starci.org`     |
| Google        | `https://google.api-sim.starci.org`   |
| TikTok        | `https://tiktok.api-sim.starci.org`   |
| Zalo          | `https://zalo.api-sim.starci.org`     |
| Telegram      | `https://telegram.api-sim.starci.org` |

Các địa chỉ hãng được tạo từ `SIM_VENDOR_DOMAIN=api-sim.starci.org`.

## Đọc trước khi dùng

- **Mọi người trên máy chủ đó dùng chung một bộ dữ liệu giả lập.** Người khác có thể thấy dữ liệu bạn tạo, đổi chế độ hoặc reset.
- **Không bao giờ nhập khoá thật hay dữ liệu khách hàng.**
- Tài khoản mới phải xác nhận qua thư trong hộp thư của máy chủ, hộp này có mật khẩu. Người vận hành quyết định ai được vào.
- Script đăng nhập tại `https://api.api-sim.starci.org/auth/login` với `Origin: https://api-sim.starci.org`, rồi gọi `https://api-sim.starci.org/_sim/...` kèm token ([cách làm](./control-api.md#đăng-nhập-từ-script)).
- Ai được đăng ký do `AUTH_SIGNUP_ALLOWED` quyết định.
- Endpoint của các hãng chỉ kiểm token giả của hãng, không cần tài khoản api-sim.
- Webhook chỉ đến các tên máy người vận hành liệt kê. Xem [webhook](./webhooks.md#nơi-nào-được-nhận).

## Tự dựng trên tên miền của bạn

1. Đặt `SIM_VENDOR_DOMAIN=<tên-miền>`. Mỗi hãng sẽ ở `https://<hãng>.<tên-miền>`.
2. Trỏ DNS của `sepay`, `meta`, `google`, `tiktok`, `zalo`, `telegram` và của web về máy chủ.
3. Đặt trước các cổng 4911 đến 4916 một proxy lo HTTPS, giữ nguyên header `Host`.
4. Đặt `SIM_PUBLIC_HOST` là tên máy của web, `SIM_UI_ORIGIN` là địa chỉ web và `SIM_LISTEN=0.0.0.0` khi chạy trong container.
5. Liệt kê các máy được nhận webhook trong `SIM_WEBHOOK_HOSTS`.
6. Giới hạn đăng ký bằng `AUTH_SIGNUP_ALLOWED`: danh sách email cách nhau bằng dấu phẩy, hoặc `none` để đóng. Để trống là ai cũng đăng ký được.

Lưu ý: `/_sim` đòi token của một tài khoản, nên ai đăng ký được là điều khiển được giả lập.

Mẫu khai báo cho Docker Swarm nằm ở `.starcistacks/prod/app/infra/swarm/stack.yaml`. Xem [biến môi trường](./env.md).
