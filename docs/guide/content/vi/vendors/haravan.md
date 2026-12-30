# Haravan

Giả lập API bán hàng của Haravan (commerce API): cửa hàng, đơn hàng, khách hàng, sản phẩm, token, đăng nhập OAuth và webhook có chữ ký.

Địa chỉ trên máy: `http://127.0.0.1:4918`. Công khai: `https://haravan.api-sim.starci.org`. Đường dẫn gốc: `/com` (dữ liệu), `/connect` (đăng nhập), `/api/subscribe` (đăng ký webhook). Ngoài đời đó là ba địa chỉ `apis.haravan.com`, `accounts.haravan.com` và `webhook.haravan.com`; ở đây trỏ cả ba về cùng một cổng.

Haravan không có môi trường thử riêng; cửa hàng phát triển chạy trên máy chủ thật. Token riêng do chủ cửa hàng tự tạo, không cần Haravan duyệt. Ứng dụng đưa lên kho ứng dụng thì Haravan có yêu cầu riêng, tài liệu không nói rõ việc cài bằng liên kết có cần duyệt trước hay không.

## Cài đặt

Mở **Haravan** trên menu, chọn tab **Cấu hình**. Địa chỉ nhận webhook nằm ở ô **Địa chỉ webhook**.

| Khoá            | Ý nghĩa                                                             |
| --------------- | ------------------------------------------------------------------- |
| `accessToken`   | Token riêng của cửa hàng: gọi API với `Authorization: Bearer <token>` |
| `webhookSecret` | Khoá ký webhook do cửa hàng tự đặt                                  |
| `appId`         | Client id của ứng dụng OAuth                                        |
| `appSecret`     | Client secret; cũng là khoá ký webhook sau khi ứng dụng đăng ký      |
| `verifyToken`   | Token xác minh khi đăng ký webhook cho ứng dụng                     |

Mỗi cửa hàng có token, khoá, webhook và dữ liệu riêng. Token trong lời gọi quyết định đó là cửa hàng nào.

Mỗi cửa hàng có tài khoản riêng ở đây: tên, logo, số điện thoại và tên miền `<mã cửa hàng>.myharavan.com`. Tên miền là cái phân biệt cửa hàng, hai cửa hàng không trùng nhau. Lời gọi đọc cửa hàng trả đúng những giá trị này; đó không phải địa chỉ để gọi.

## Đăng nhập và cấp quyền

**Token riêng:** dùng ngay `accessToken` ở trên.

**OAuth:** mở `GET /connect/authorize?response_type=code&client_id=<appId>&redirect_uri=<url>&scope=<các quyền, cách nhau bằng dấu cách>&state=<tuỳ ý>`. Trang cấp quyền của giả lập hiện ra; bấm cho phép thì trình duyệt quay về `redirect_uri` kèm `code` (sống 10 phút, dùng một lần). Đổi mã bằng `POST /connect/token` (form: `grant_type=authorization_code`, `client_id`, `client_secret`, `code`, `redirect_uri`). Có `offline_access` thì có `refresh_token`; có `grant_service` thì token sống rất lâu; có `openid` thì có `id_token`. `GET /connect/userinfo` và `POST /connect/revocation` cũng có.

Quyền: `com.read_orders`, `com.write_orders`, `com.read_customers`, `com.read_products`, `wh_api`. Thiếu quyền thì 403.

## Lời gọi

| Lời gọi                                                                                              | Ghi chú                                                                                                                                                                                   |
| ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /com/shop.json`                                                                                 |                                                                                                                                                                                           |
| `GET /com/orders.json`, `/count.json`, `/{id}.json`                                                  | `ids`, `limit` (tối đa 50), `page`, `since_id`, `created_at_min/max`, `updated_at_min/max`, `processed_at_min/max`, `financial_status`, `fulfillment_status`, `status`, `fields`, `order` |
| `POST /com/orders/{id}/confirm.json`, `/cancel.json`, `/close.json`, `/open.json`; `PUT /{id}.json` | hủy nhận `reason`, `note`, `restock`; sửa đơn đổi `note`, `tags`                                                                                                                          |
| `GET /com/customers.json`, `/count.json`, `/search.json`, `/{id}.json`                               |                                                                                                                                                                                           |
| `GET /com/products.json`, `/count.json`, `/{id}.json`, `/{id}/variants.json`, `/com/variants/{id}.json` |                                                                                                                                                                                           |
| `GET`, `POST`, `DELETE /api/subscribe`                                                               | cần quyền `wh_api`                                                                                                                                                                        |

Giới hạn tốc độ: xô 80 lời gọi cho mỗi cửa hàng, chảy 4 lời gọi một giây, header `X-Haravan-Api-Call-Limit`. Quá thì 429 với `Retry-After: 2.0`. Lỗi có dạng `{"errors":{"base":["..."]}}`.

## Webhook

Thân là chính tài nguyên (đơn hàng, khách hàng, sản phẩm), không bọc. Header: `X-Haravan-Hmacsha256` (base64 của HMAC-SHA256 trên đúng các byte của thân), `X-Haravan-Topic`, `X-Haravan-Org-Id`.

- Chưa đăng ký ứng dụng: khoá ký là `webhookSecret`.
- Đã gọi `POST /api/subscribe`: khoá ký là `appSecret`. Trước khi nhận, giả lập gọi `GET <địa chỉ>?hub.mode=subscribe&hub.verify_token=<verifyToken>&hub.challenge=<chuỗi>`; app trả 200 với đúng chuỗi challenge thì đăng ký xong, token sai thì app trả 401.

Chỉ 200 trong 5 giây là thành công. Ngoài ra gửi lại 19 lần trong khoảng 48 giờ; một thông báo của ứng dụng lỗi hết 19 lần gửi lại thì đăng ký bị xoá.

| Chủ đề                                                              | Khi nào                    |
| ------------------------------------------------------------------- | -------------------------- |
| `orders/create`, `orders/paid`, `orders/updated`, `orders/cancelled`, `orders/fulfilled` | đơn hàng |
| `customers/create`, `customers/update`, `products/update`           | khách hàng, sản phẩm       |
| `app/uninstalled`                                                   | chủ cửa hàng gỡ ứng dụng   |

## Hành động

Tab **Preview**, hoặc `POST /_sim/haravan/<tên>`: `web-order` (khách đặt trên web), `pos-sale` (thu ngân bán tại quầy, đơn `source_name` là `pos`, có thể không có khách), `payment`, `confirm`, `ship`, `cancel`, `refund`, `customer`, `product`, `sign-in`, `uninstall`.

## Năm chế độ

`duplicate` gửi webhook hai lần, `slow` trả chậm, `error` trả 500, `expired` làm token OAuth hết hạn (có refresh token thì ứng dụng làm mới được; chỉ có token riêng thì mọi lời gọi trả 401 đến khi đổi chế độ).

## Giả định và chỗ còn thiếu

Haravan không ghi những điều sau, giả lập chọn như dưới; đừng viết app dựa hẳn vào chúng:

- Tên chủ đề về đơn hàng và khách hàng (`orders/create`, `orders/paid`, ...) lấy theo mã của bên thứ ba; tài liệu chỉ nêu `app/uninstalled`, `products/update`, `shop/update`.
- Thân webhook và việc mọi chủ đề đều có `X-Haravan-Topic`, `X-Haravan-Org-Id`.
- Khoảng cách giữa các lần gửi lại.
- [assumed] Đơn bán tại quầy (`pos-sale`) được trả tiền, `fulfilled` và xác thực ngay, rồi gửi `orders/create`, `orders/paid`, `orders/fulfilled`.
- `status` mặc định của danh sách đơn là `any`; `limit` tối đa của khách và sản phẩm là 50; thứ tự mặc định là mới nhất trước.
- `id_token` được ký HS256 bằng `appSecret`; bản thật ký bằng cặp khoá.
- Tiệm trong giả lập lấy tên đang đặt trong menu cửa hàng.
- Hoàn tiền (`refund`): đơn đã trả chuyển sang `refunded` và gửi `orders/updated`.

Chưa làm: tạo và xoá đơn, ghi khách và sản phẩm qua API, tồn kho, hoàn tiền qua API, giao dịch riêng, giao diện cửa hàng, phí ứng dụng.

## Ví dụ

```sh
# token riêng: settings.values.accessToken
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/haravan
curl -H "Authorization: Bearer <accessToken>" "http://127.0.0.1:4918/com/orders.json?status=any"
```
