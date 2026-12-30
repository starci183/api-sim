# SePay

Giả lập cổng báo số dư ngân hàng của SePay: danh sách giao dịch, tài khoản và webhook khi có tiền vào hoặc ra.

Địa chỉ trên máy: `http://127.0.0.1:4911`. Công khai: `https://sepay.api-sim.starci.org`.

Mỗi [cửa hàng](../shops.md) thêm vào có khoá, địa chỉ webhook và dữ liệu riêng ở đây; thêm `?shop=<id>` vào các lời gọi `/_sim` bên dưới. Mỗi tài khoản ngân hàng có token, địa chỉ webhook và khoá riêng: thêm `&account=<id>`. Hai tài khoản mẫu dùng chung một bộ.

## Cài đặt

Mở **SePay** trên menu, chọn tab **Cấu hình**, sửa rồi bấm **Lưu cấu hình**. Địa chỉ nhận webhook nằm ở ô **Địa chỉ webhook**; để trống thì không gửi gì.

| Khoá                 | Trên màn hình                         | Mặc định | Ý nghĩa                                             |
| -------------------- | ------------------------------------- | -------- | --------------------------------------------------- |
| `apiToken`           | **API Token**                         | sinh sẵn | Token Bearer để gọi API (`sim_sepay_...`)           |
| `authMode`           | **Kiểu xác thực webhook**             | `apikey` | `none`, `apikey` hoặc `hmac`: cách xác thực webhook |
| `webhookApiKey`      | **API Key của webhook**               | sinh sẵn | Dùng khi `apikey`                                   |
| `webhookSecret`      | **Secret Key của webhook**            | sinh sẵn | Dùng khi `hmac`                                     |
| `eventType`          | **Loại giao dịch gửi về**             | `all`    | `all`, `in`, `out`: loại giao dịch được báo         |
| `codePrefix`         | **Tiền tố mã thanh toán**             | `DH`     | Tiền tố mã thanh toán tìm trong nội dung            |
| `skipWithoutCode`    | **Bỏ qua khi không có mã thanh toán** | `false`  | Không báo nếu không có mã                           |
| `retryOnServerError` | **Gửi lại khi app trả lỗi**           | `false`  | Gửi lại khi trả mã khác 2xx                         |

## Đăng nhập và cấp quyền

SePay không có bước đăng nhập. Gọi API với `Authorization: Bearer <apiToken>`. Quá 2 lần mỗi giây thì trả 429 với header `x-sepay-userapi-retry-after: 1`.

## Endpoint

| Phương thức và đường dẫn                | Việc làm                                                                                                                                                                     |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /userapi/transactions/list`        | Danh sách giao dịch. Lọc: `account_number`, `transaction_date_min`, `transaction_date_max`, `since_id`, `limit` (tối đa 5000), `reference_number`, `amount_in`, `amount_out` |
| `GET /userapi/transactions/count`       | Đếm giao dịch                                                                                                                                                                |
| `GET /userapi/transactions/details/:id` | Một giao dịch                                                                                                                                                                |
| `GET /userapi/bankaccounts/list`        | Danh sách tài khoản                                                                                                                                                          |
| `GET /userapi/bankaccounts/count`       | Đếm tài khoản                                                                                                                                                                |
| `GET /userapi/bankaccounts/details/:id` | Một tài khoản                                                                                                                                                                |

## Sự kiện webhook

| Sự kiện        | Khi nào  |
| -------------- | -------- |
| `transfer.in`  | Tiền vào |
| `transfer.out` | Tiền ra  |

Thân có `id`, `gateway`, `transactionDate` (giờ Việt Nam), `accountNumber`, `subAccount`, `code`, `content`, `transferType`, `description`, `transferAmount`, `accumulated`, `referenceCode`. Số là số, còn trong API chúng là chuỗi như `"150000.00"`.

## Hành động

Mở **SePay** trên menu, tab **Làm thử**: điền biểu mẫu chuyển khoản rồi bấm **Chuyển khoản**. Bên phải là **App của bạn nhận được** ([cách đọc](../index.md#trên-web)). Script thì dùng API:

| Nút trên màn hình | Hành động `POST /_sim/sepay/<tên>` | Thân                                                             | Việc làm                                                               |
| ----------------- | ---------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------- |
| **Chuyển khoản**  | `transfers`                        | `{"amount", "content", "accountId"?, "direction"?: "in"\|"out"}` | Tạo một giao dịch. Tài khoản mẫu: id `1` (Vietcombank) và `2` (MBBank) |

Khi chưa có **Địa chỉ webhook**, trang SePay hỏi địa chỉ ngay tại chỗ (**Lưu địa chỉ**). Các lần chuyển khoản vẫn được ghi và nằm ở **Giao dịch gần đây**.

## Ví dụ từ token đến webhook

Các lời gọi `/_sim` cần `$TOKEN`: xem [đăng nhập từ script](../control-api.md#đăng-nhập-từ-script). Endpoint của hãng chỉ dùng token của hãng.

Đặt địa chỉ webhook của ứng dụng bạn trước (ở đây là cổng 3000; với Docker dùng `host.docker.internal`).

```sh
# 1. webhook
curl -H "Authorization: Bearer $TOKEN" -X PUT http://127.0.0.1:4901/_sim/app/sepay -H 'content-type: application/json' \
  -d '{"webhookUrl":"http://127.0.0.1:3000/webhooks/sepay"}'

# 2. apiToken, webhookApiKey: settings.values
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/sepay

# 3. tiền vào: giả lập gửi webhook
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/sepay/transfers -H 'content-type: application/json' \
  -d '{"amount":150000,"content":"DH1003 thanh toan"}'

# 4. đọc giao dịch bằng API
curl "http://127.0.0.1:4911/userapi/transactions/list?limit=1" -H 'Authorization: Bearer <apiToken>'
```

## Giới hạn đã biết

- `code` và `description` theo cách **suy đoán**: `code` là từ đầu tiên bắt đầu bằng `codePrefix`, `description` bằng `content`.
- Các mã lỗi API (401, 404, 500) là **suy đoán**.
- Chưa làm xác thực webhook bằng OAuth2.
