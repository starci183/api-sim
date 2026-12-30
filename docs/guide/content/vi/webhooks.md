# Webhook

## Đặt địa chỉ

Lời gọi này cần `$TOKEN`, xem [đăng nhập từ script](./control-api.md#đăng-nhập-từ-script).

Mỗi hãng có một địa chỉ webhook, đặt ở tab **Cấu hình** trên trang của hãng (ô **Địa chỉ webhook**) hoặc:

```sh
curl -H "Authorization: Bearer $TOKEN" -X PUT http://127.0.0.1:4901/_sim/app/sepay \
  -H 'content-type: application/json' \
  -d '{"webhookUrl":"http://127.0.0.1:3000/webhooks/sepay"}'
```

Khi có nhiều [cửa hàng](./shops.md), mỗi cửa hàng có địa chỉ riêng: thêm `?shop=<id>`, ở SePay thêm `&account=<id tài khoản ngân hàng>`.

Gửi chuỗi rỗng để xoá. Không có địa chỉ thì không có lần gửi nào.

Nếu bạn chạy api-sim bằng Docker (cách 1), `127.0.0.1` là chính container. Hãy dùng `http://host.docker.internal:3000/...`.

Google là ngoại lệ: thông báo đi đến `address` mà ứng dụng khai khi tạo kênh watch.

## Nơi nào được nhận

- Tên máy thật của các hãng không bao giờ được nhận.
- Tên máy phân giải ra địa chỉ loopback được nhận.
- Tên máy khác phải nằm trong `SIM_WEBHOOK_HOSTS` (danh sách cách nhau bằng dấu phẩy).
- Khi đặt `SIM_VENDOR_DOMAIN` (bản chạy công khai), **chỉ** các tên máy trong danh sách được nhận, kể cả loopback. Máy chủ không tự gửi cho chính nó, trừ khi người vận hành liệt kê nó.

Địa chỉ được kiểm tra khi lưu và lại lần nữa khi gửi. Chuyển hướng không được theo. Địa chỉ phải là `http://` hoặc `https://`, không kèm tên người dùng.

## Cách ký

Chữ ký tính trên **đúng các byte** của thân request. Hãy kiểm tra trên thân thô, trước khi parse JSON.

| Hãng     | Header                                                   | Cách tính                                                                                                  |
| -------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| SePay    | `authorization: Apikey <webhookApiKey>`                  | Mặc định (`authMode=apikey`). Không ký thân.                                                               |
| SePay    | `x-sepay-signature: sha256=<hex>` và `x-sepay-timestamp` | Khi `authMode=hmac`: HMAC-SHA256(`webhookSecret`, `<timestamp>.` + thân). Timestamp tính bằng giây.        |
| Meta     | `x-hub-signature-256: sha256=<hex>`                      | HMAC-SHA256(`appSecret`, thân). Ký tự ngoài ASCII trong thân viết dạng `\uXXXX`.                           |
| TikTok   | `tiktok-signature: t=<giây>,s=<hex>`                     | HMAC-SHA256(`clientSecret`, `<giây>.` + thân).                                                             |
| Zalo     | `x-zevent-signature: mac=<hex>`                          | SHA-256 thường (không HMAC) của `appId` + thân + `timestamp` trong thân + `oaSecretKey`.                   |
| Booking.com | `authorization: Bearer <token>` hoặc `authorization: Basic ...` | Xem [Booking.com](./vendors/booking.md). Thân không được ký. |
| Telegram | `x-telegram-bot-api-secret-token: <webhookSecretToken>`  | Không phải chữ ký: là giá trị app đưa ở `secret_token` khi gọi `setWebhook`. Để trống thì không có header. |
| Agoda    | không có chữ ký; `authorization: Bearer <token>` khi có `hookTokenUrl` | Xem [Agoda](./vendors/agoda.md). |
| Expedia  | HMAC-SHA256: `x-eg-notification-signature-v2` | Xem [Expedia](./vendors/expedia.md). |
| Traveloka | `authorization: Basic ...` nếu có đặt | Xem [Traveloka](./vendors/traveloka.md). Thân không được ký. |
| Trip.com | `code: <partnerCode>`, `Basic` hoặc không gửi | Xem [Trip.com](./vendors/trip.md). Thân không được ký. |
| KiotViet | `x-hub-signature: sha256=<hex>` | HMAC-SHA256 của thân với `Secret` của đăng ký. Khoá, cách viết và tiền tố là giả định, đổi được ở Cấu hình. |
| Haravan | `x-haravan-hmacsha256` | base64 của HMAC-SHA256 trên body, bằng `webhookSecret`, hoặc `appSecret` sau khi app đăng ký. |
| Sapo | Không ký | Sapo không công bố chữ ký. Bật `signWebhooks` để thử chữ ký theo giả định. |
| Dynamics 365 | header hoặc tham số bạn đặt (`webhookAuth`) | Không phải chữ ký: Dataverse không ký, chỉ gửi khoá hoặc header đã đăng ký |
| Google   | Không ký                                                 | Không có thân. Nhận biết bằng `x-goog-channel-token`.                                                      |

SePay `authMode=none` không gửi header xác thực nào. Zalo đặt `signaturePrefix=false` thì bỏ phần `mac=`.

Meta không gửi header SHA-1 cũ.

Thân được dựng một lần và giữ nguyên khi gửi lại. Thời gian trong chữ ký là thời gian thật của lúc gửi, không phải đồng hồ giả lập.

Ví dụ kiểm chữ ký Meta bằng Node:

```js
const mac = createHmac("sha256", appSecret).update(rawBody).digest("hex")
const ok = request.headers["x-hub-signature-256"] === `sha256=${mac}`
```

## Gửi lại

Ứng dụng trả sai thì giả lập gửi lại theo lịch của hãng. Lịch của Meta, TikTok, Google, Telegram và Haravan là **suy đoán**.

| Hãng     | Được coi là nhận                          | Chờ tối đa | Lịch gửi lại                                           |
| -------- | ----------------------------------------- | ---------- | ------------------------------------------------------ |
| SePay    | 200 hoặc 201 kèm JSON `{"success": true}` | 30 giây    | 1, 1, 2, 3, 5, 8, 13 phút (hãng công bố)               |
| Meta     | 200                                       | 5 giây     | 1s, 1 phút, 5 phút, 15 phút, 1h, 4h, 10h, 20h          |
| Google   | 102, 200, 201, 202, 204                   | 10 giây    | 10s, 1 phút, 5 phút, 30 phút, 1h                       |
| TikTok   | 200                                       | 10 giây    | 1, 5, 30, 120, 360, 720, 1440, 1440 phút               |
| Zalo     | Mã 2xx                                    | 2 giây     | 30s, 5 phút, 15 phút, 30 phút, 1h                      |
| Booking.com | 200 | 10 giây | 1, 5, 30 phút |
| Telegram | Mã 2xx                                    | 60 giây    | 10s, 30s, 1 phút, 2 phút, 5 phút, 10 phút, 30 phút, 1h |
| Agoda    | Mã 2xx, không có `<errors`               | 5 giây     | 15s, 30s, 45s |
| Expedia  | `200`                                    | 10 giây    | 60 giây, rồi gấp đôi đến 3840 giây |
| Traveloka | 200 kèm XML `Success` hoặc `Errors` | 10 giây | 1, 5 phút (suy đoán) |
| Trip.com | 200 kèm JSON có `status` | 10 giây | 1, 5, 15 phút (suy đoán) |
| KiotViet | 200 | 5 giây | 1 phút, 10 phút (phỏng đoán); 400, 401, 403, 404, 405 thì ngừng |
| Haravan | 200 | 5 giây | 19 lần gửi lại (khoảng cách do trình giả lập đặt) |
| Sapo | 2xx | 5 giây | Không gửi lại |
| Dynamics 365 | Mã 2xx | 60 giây | một lần, sau 60s, chỉ khi 502, 503 hoặc 504 |

Ghi chú:

- SePay: lỗi kết nối và quá hạn luôn được gửi lại. Mã khác 2xx chỉ gửi lại khi `retryOnServerError=true`. 200 với thân sai là lỗi và không gửi lại.
- Google: chỉ gửi lại khi trả 500, 502, 503, 504, lỗi kết nối hoặc quá hạn.
- Zalo: chỉ gửi lại khi lỗi kết nối hoặc quá hạn. Lần gửi lại có header `num_retry`.
- Telegram: gửi lại khi app không trả mã 2xx, khi lỗi kết nối hoặc quá hạn. Phương thức app ghi trong câu trả lời 2xx được thực hiện ([chi tiết](./vendors/telegram.md#update)).
- Giả lập không tự huỷ đăng ký webhook sau nhiều lần lỗi.

Đổi tốc độ sang nhanh (mọi độ trễ chia 60):

```sh
curl -H "Authorization: Bearer $TOKEN" -X PUT http://127.0.0.1:4901/_sim/retry-speed/sepay \
  -H 'content-type: application/json' -d '{"speed":"fast"}'
```

## Đồng hồ giả lập

Lịch gửi lại chạy theo đồng hồ giả lập. Tua tới để không phải chờ:

```sh
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/clock \
  -H 'content-type: application/json' -d '{"forwardMs":3600000}'
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/clock \
  -H 'content-type: application/json' -d '{"reset":true}'
```

## Gửi lại bằng tay và gửi hai bản

- Mỗi lần gửi có id `dlv_...`. Xem ở `GET /_sim/state/<hãng>`. Mỗi hãng giữ 200 lần gửi gần nhất.
- Gửi lại: `POST /_sim/deliveries/<id>/replay`. Cùng byte, chữ ký tính lại.
- Muốn thử chống xử lý trùng: dùng chế độ [`duplicate`](./modes.md), webhook được gửi hai lần.
- Hàng đợi gửi lại không được lưu. Khởi động lại thì lần gửi chưa xong chuyển sang `failed`.
