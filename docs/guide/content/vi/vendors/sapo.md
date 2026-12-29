# Sapo

Giả lập admin API của một cửa hàng Sapo (ngoài đời là `https://<cửa hàng>.mysapo.net/admin/...`): cửa hàng, đơn hàng, giao dịch, sản phẩm, khách hàng, ứng dụng riêng, OAuth và webhook đăng ký bằng lời gọi.

Địa chỉ trên máy: `http://127.0.0.1:4919`. Công khai: `https://sapo.api-sim.starci.org`.

## Địa chỉ gốc của từng cửa hàng

Ngoài đời mỗi cửa hàng có tên miền riêng. Ở đây mỗi cửa hàng có địa chỉ gốc là **địa chỉ của Sapo cộng mã cửa hàng**, ví dụ `http://127.0.0.1:4919/tiem-mau`. Ứng dụng lưu địa chỉ này thay cho `https://<cửa hàng>.mysapo.net` rồi gọi `/admin/...` như thường. Gọi thẳng `/admin/...` không có mã cũng được, khoá trong lời gọi đã cho biết cửa hàng. Đường dẫn có mã của cửa hàng này mà dùng khoá của cửa hàng khác thì bị từ chối.

Mỗi cửa hàng có tài khoản riêng ở đây: tên, logo, số điện thoại và tên miền `<mã cửa hàng>.mysapo.net`. Tên miền là cái phân biệt cửa hàng, hai cửa hàng không trùng nhau. Lời gọi đọc cửa hàng trả đúng những giá trị này; đó không phải địa chỉ để gọi.

## Cài đặt

| Khoá           | Ý nghĩa                                                     |
| -------------- | ----------------------------------------------------------- |
| `apiKey`       | API key của ứng dụng riêng                                  |
| `apiSecret`    | API secret của ứng dụng riêng (HTTP Basic `key:secret`)     |
| `clientId`     | Client id của ứng dụng OAuth                                |
| `clientSecret` | Secret của ứng dụng OAuth                                   |
| `signWebhooks` | Ký webhook theo giả định (mặc định **tắt**, xem dưới)        |

Sapo không cần duyệt gì cho ứng dụng riêng. Đăng ký ứng dụng OAuth làm ở cổng đối tác; tài liệu không nói có duyệt hay không. Sapo không ghi môi trường thử.

## Đăng nhập và cấp quyền

- **Ứng dụng riêng:** `Authorization: Basic base64(apiKey:apiSecret)`, hoặc `http://apiKey:apiSecret@127.0.0.1:4919/admin/orders.json`.
- **OAuth:** mở `GET /tiem-mau/admin/oauth/authorize?client_id=<clientId>&scope=read_orders,write_orders&redirect_uri=<url>`. Bấm cho phép thì quay về `redirect_uri` với `code`, `store`, `timestamp`, `hmac`. `hmac` là base64 của HMAC-SHA256 (khoá là `clientSecret`) trên các tham số còn lại dạng `key=value`, sắp xếp, nối bằng `&`. Đổi mã ở `POST /admin/oauth/access_token` với `client_id`, `client_secret`, `code` (form hoặc JSON); nhận `access_token` không hết hạn, gọi bằng `X-Sapo-Access-Token`.

Quyền: `read_orders`, `write_orders`, `read_customers`, `write_customers`, `read_products`. `write_x` bao gồm `read_x`.

## Lời gọi

| Lời gọi                                                                                               | Ghi chú                                                                                                                                                                                                                             |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /admin/store.json`                                                                               |                                                                                                                                                                                                                                     |
| `GET /admin/orders.json`, `/count.json`, `/{id}.json`, `/{id}/transactions.json`                      | `status` mặc định **open**, còn `closed`, `cancelled`, `any`; `financial_status`, `fulfillment_status`, `customer_id`, `ids`, `since_id`, `created_on_min/max`, `modified_on_min/max`, `processed_on_min/max`, `limit` (mặc định 50, tối đa 250), `page`, `fields` |
| `POST /admin/orders/{id}/close.json`, `/open.json`, `/cancel.json`                                    | hủy nhận `reason`, `restock`                                                                                                                                                                                                        |
| `GET /admin/products.json`, `/count.json`, `/{id}.json`, `/{id}/variants.json`, `/admin/variants/{id}.json` |                                                                                                                                                                                                                                     |
| `GET /admin/customers.json`, `/count.json`, `/{id}.json`; `POST`, `PUT`                               | tạo khách cần tên hoặc email                                                                                                                                                                                                        |
| `GET`, `POST`, `PUT`, `DELETE /admin/webhooks.json`, `/{id}.json`; `GET /count.json`                  |                                                                                                                                                                                                                                     |

Đơn bán tại quầy có `source_name` là `pos`, đã thu tiền, đã giao và đã đóng: xem bằng `status=any`. Tiền là chuỗi (`"320000.00"`). Sapo không nêu giới hạn tốc độ nên giả lập không có.

## Webhook

Tạo webhook bằng lời gọi: `POST /admin/webhooks.json` với `{"webhook":{"topic":"orders/create","address":"https://...","format":"json"}}`. Chỉ `json`. Mỗi webhook nhận sự kiện của đúng chủ đề đó. Địa chỉ phải thuộc máy này hoặc nằm trong `SIM_WEBHOOK_HOSTS`, nếu không thì lần gửi bị chặn và ghi trong nhật ký. Ô **Địa chỉ webhook** trên trang cấu hình không dùng cho Sapo.

Thân là chính tài nguyên, không bọc. Giả lập chờ 2xx trong 5 giây và không gửi lại.

**Chữ ký: Sapo không ghi trong tài liệu**, nên mặc định giả lập **không ký** và không gửi header nào của riêng nó. Bật `signWebhooks` thì có thêm `X-Sapo-Hmac-Sha256` (base64 HMAC-SHA256 trên thân, khoá là secret của ứng dụng đã tạo webhook) và `X-Sapo-Topic`. Đây là giả định, đừng để ứng dụng bắt buộc phải có.

Chủ đề giả lập gửi: `orders/create`, `orders/paid`, `orders/updated`, `orders/cancelled`, `orders/fulfilled`, `order_transactions/create`, `customers/create`, `customers/update`, `products/update`, `app/uninstalled`. Đăng ký được mọi chủ đề mà trang của Sapo liệt kê.

## Hành động

Tab **Preview**, hoặc `POST /_sim/sapo/<tên>`: `web-order`, `pos-sale`, `payment`, `approve`, `ship`, `cancel`, `refund`, `customer`, `product`, `sign-in`, `uninstall` (gỡ ứng dụng OAuth: token và webhook của nó mất; khoá ứng dụng riêng vẫn dùng được).

## Năm chế độ

`duplicate`, `slow`, `error`, và `expired`: Sapo không có cách làm mới nên mọi lời gọi trả 401 đến khi đổi chế độ.

## Giả định và chỗ còn thiếu

- Chữ ký, header, thân và gửi lại của webhook không có trong tài liệu.
- Dùng khoá ứng dụng riêng để tạo webhook: tài liệu chỉ mô tả cho ứng dụng đã cài.
- Mã và thân lỗi khi sai khoá, thiếu quyền, không thấy (401, 403, 404) và dạng `{"errors":"..."}`.
- Đơn bán tại quầy có nằm trong `GET /admin/orders.json` với `source_name` `pos`.
- Token đổi được bằng cả form lẫn JSON; tham số `signature` của OAuth bị bỏ qua và không gửi.
- Tiệm lấy tên đang đặt trong menu cửa hàng.
- Hoàn tiền (`refund`): đơn đã trả chuyển sang `refunded` và gửi `order_transactions/create` và `orders/updated`.
- [assumed] Duyệt đơn (`approve`): trường `confirmed` thành `true` và app nhận đúng `orders/updated`.

Chưa làm: tạo và xoá đơn, sản phẩm; hoàn tiền qua API; giao hàng qua API; nội dung, giao diện, mã giảm giá, đơn nháp; XML.

## Ví dụ

```sh
curl -u <apiKey>:<apiSecret> "http://127.0.0.1:4919/tiem-mau/admin/orders.json?status=any"
curl -u <apiKey>:<apiSecret> -H 'content-type: application/json' http://127.0.0.1:4919/admin/webhooks.json \
  -d '{"webhook":{"topic":"orders/create","address":"http://127.0.0.1:3000/webhooks/sapo","format":"json"}}'
```
