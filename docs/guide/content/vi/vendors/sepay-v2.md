# SePay API v2

API đọc đời mới của SePay, chạy song song với [v1](./sepay.md): cùng cổng, cùng token, cùng dữ liệu. v1 giữ nguyên.

Địa chỉ trên máy: `http://127.0.0.1:4911/v2/`. Công khai: `https://sepay.api-sim.starci.org/v2/`. Máy thật: `https://userapi.sepay.vn/v2`. Gửi header `Authorization: Bearer <API token>`.

| Đường dẫn                        | Việc làm                                             |
| -------------------------------- | ---------------------------------------------------- |
| `GET /v2/transactions`           | Danh sách giao dịch, có lọc, sắp xếp và phân trang   |
| `GET /v2/transactions/{id}`      | Một giao dịch                                        |
| `GET /v2/bank-accounts`          | Danh sách tài khoản ngân hàng                        |
| `GET /v2/bank-accounts/{id}`     | Một tài khoản                                        |

Khác v1: id là UUID, số tiền là số nguyên, phân trang bằng `page` và `per_page` (mặc định 20, tối đa 100) với `meta.pagination`, lỗi có `error_code` và mã HTTP thật (401, 404, 422, 429). Giới hạn 3 lượt gọi mỗi giây; quá thì 429 kèm `Retry-After`.

## Giả định

SePay không công bố các điểm sau, api-sim tự chọn:

- Webhook của một khách dùng v2 vẫn mang `id` là số nguyên như v1. Đừng so nó với UUID của v2.
- `webhook_success` là 1 khi app đã nhận webhook thành công, 0 khi có địa chỉ webhook nhưng chưa có lần nào thành công, `null` khi chưa có địa chỉ.
- UUID được sinh ổn định từ dữ liệu giả, nên không đổi giữa các lần khởi động.
- Đường dẫn lạ dưới `/v2/` trả 404 bằng JSON.

## Chưa có

Tài khoản ảo (`/bank-accounts/{id}/va`), đơn BIDV và thiết bị.
