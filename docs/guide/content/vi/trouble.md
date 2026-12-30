# Lỗi thường gặp

Lỗi của API điều khiển có dạng `{"code": ..., "kind": ..., "message": ..., "params": ...}`.

| Thông báo                                                                                | Nguyên nhân                                   | Cách sửa                                                    |
| ---------------------------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------- |
| `Forbidden: unknown Host`                                                                | Gọi cổng hãng bằng tên máy lạ                 | Dùng `127.0.0.1`, hoặc đặt `SIM_PUBLIC_HOST`                |
| `You need to sign in to do this.` / `Bạn cần đăng nhập để thực hiện thao tác này.` (401) | Gọi `/_sim` không có token hoặc token hết hạn | [Đăng nhập lại](./control-api.md#đăng-nhập-từ-script)       |
| `The origin of the request is not allowed.`                                              | `POST /auth/login` thiếu `Origin`             | Thêm `-H 'Origin: http://localhost:4900'`                   |
| `Địa chỉ này chưa được phép đăng ký.` / `This address may not sign up.`                  | `AUTH_SIGNUP_ALLOWED` không có email này      | Thêm email, hoặc bỏ biến                                    |
| `Email này đã có tài khoản. Hãy đăng nhập, hoặc dùng email khác.` / `This email already has an account. Sign in, or use another email.` | Email đã được đăng ký | Đăng nhập, hoặc đăng ký bằng email khác |
| `Unknown Host.`                                                                          | Gọi `/_sim` bằng tên máy lạ                   | Thêm tên vào `SIM_CONTROL_HOSTS`                            |
| `Calls from another site are refused.`                                                   | Trang web khác gọi `/_sim` từ trình duyệt     | Gọi từ máy chủ hoặc dòng lệnh                               |
| `This Origin may not call the control API.`                                              | `Origin` không phải địa chỉ web               | Đặt `SIM_UI_ORIGIN`                                         |
| `This is a host of a real vendor; the simulator never sends a webhook there.`            | Webhook trỏ về hãng thật                      | Trỏ về ứng dụng của bạn                                     |
| `This host may not receive webhooks; list it in SIM_WEBHOOK_HOSTS to allow it.`          | Máy chưa được liệt kê                         | Thêm vào `SIM_WEBHOOK_HOSTS`                                |
| `The host of the webhook address cannot be resolved.`                                    | Tên máy không phân giải được                  | Kiểm tra địa chỉ (trong Docker dùng `host.docker.internal`) |
| `The webhook address must start with http:// or https:// and carry no user name.`        | Sai dạng địa chỉ                              | Sửa địa chỉ                                                 |
| `There is no setting "key".`                                                             | Tên cài đặt sai                               | Xem `fields` ở `GET /_sim/state/<hãng>`                     |
| `No action "x" at "sepay".`                                                              | Tên hành động sai                             | Xem trang của hãng                                          |
| `No vendor "x".`                                                                         | Id hãng sai                                   | `sepay`, `meta`, `google`, `tiktok`, `zalo`, `telegram`, `haravan`, `sapo`     |
| `At least one profile must remain.`                                                      | Xoá hồ sơ cuối                                | Tạo hồ sơ khác trước                                        |

## Không khởi động được

Cổng bận hoặc thiếu công cụ: chạy `npx starci app stack doctor --env dev/app` (cách 2), hoặc kiểm tra Docker đang chạy và các cổng 4900 đến 4994 còn trống (cách 1).

## Không thấy webhook

Trên web, làm lại việc đó ở tab **Làm thử**: dưới nút hiện **Đã xong, không có webhook nào được gửi** kèm lý do. Hoặc kiểm tra lần lượt:

1. Địa chỉ đã đặt chưa? Không có địa chỉ thì `deliveryIds` là `[]`.
2. Meta: ứng dụng đã gọi `POST /{page}/subscribed_apps` chưa? Chưa đăng ký trường thì không gửi gì.
3. SePay: `eventType` hoặc `skipWithoutCode` có thể bỏ qua giao dịch; xem `skipped` trong dữ liệu.
4. Google: ứng dụng đã tạo kênh watch chưa?
5. Đọc nhật ký: `curl -H "Authorization: Bearer $TOKEN" "http://127.0.0.1:4901/_sim/log?vendor=meta&kind=webhook"`.

## Ứng dụng trong Docker không nhận được

Trong container, `127.0.0.1` là chính container. Khi api-sim chạy bằng Compose, dùng `http://host.docker.internal:<cổng>/...`.
