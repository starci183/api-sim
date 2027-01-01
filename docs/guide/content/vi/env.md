# Biến môi trường

Biến `SIM_*` điều khiển phần giả lập. Trang này không ghi giá trị bí mật.

| Biến                   | Mặc định                | Ý nghĩa                                                                                                                                         |
| ---------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `SIM_LISTEN`           | `127.0.0.1`             | Địa chỉ API và các cổng hãng lắng nghe. Khác `127.0.0.1` thì máy khác vào được, giả lập ghi cảnh báo.                                           |
| `SIM_PUBLIC_HOST`      | `127.0.0.1`             | Tên máy dùng trong địa chỉ giả lập và được chấp nhận ở header `Host`. Web cũng đọc biến này.                                                    |
| `SIM_VENDOR_BASE_PORT` | `4911` | Cổng của SePay; các hãng sau ở những cổng kế tiếp, theo [bảng cổng](./start.md#các-cổng). `0` là chọn cổng trống. |
| `SIM_VENDOR_DOMAIN`    | không đặt               | Tên miền trần (ví dụ `example.com`). Hãng ở `https://<hãng>.<tên miền>`; webhook chỉ đến máy được liệt kê. Giá trị sai thì API không khởi động. |
| `SIM_CONTROL_HOSTS`    | trống                   | Tên máy khác được gọi API điều khiển, cách nhau bằng dấu phẩy.                                                                                  |
| `SIM_UI_ORIGIN`        | `http://127.0.0.1:4900` | Địa chỉ web. Trang đăng nhập của hãng chuyển đến đây; trình duyệt từ địa chỉ này được gọi API điều khiển.                                       |
| `SIM_OPERATORS`        | trống                   | Ai được đổi những gì chung cho mọi người: các id tài khoản, cách nhau bằng dấu phẩy. Trống: không ai, và mỗi người có cửa hàng riêng. `everyone`: mọi người dùng chung một bộ cửa hàng; bản chạy trên máy bạn đặt như vậy. Xem [ai thấy gì](./server.md#ai-thấy-gì). |
| `SIM_WEBHOOK_HOSTS`    | trống                   | Máy được nhận webhook ngoài loopback, cách nhau bằng dấu phẩy.                                                                                  |
| `SIM_DATA_DIR`         | `.sim` ở gốc kho        | Nơi lưu dữ liệu giả lập (`state.json`).                                                                                                         |
| `REALTIME_REDIS_URL`   | không có, bắt buộc      | Redis mang các sự kiện của luồng trực tiếp tới mọi bản API, ví dụ `redis://127.0.0.1:4995`. Mật khẩu đặt riêng ở `REALTIME_REDIS_PASSWORD`.      |
| `REALTIME_HUB`         | `redis`                 | `memory` chỉ dùng khi chạy đúng một tiến trình API; khi đó không cần Redis.                                                                     |
| `SIM_API_ORIGIN`       | `http://127.0.0.1:4901` | Của web: nơi chuyển tiếp `/_sim`.                                                                                                               |

Như mọi biến của API, `<TÊN>_FILE` đọc giá trị từ tệp.

## Biến khác hay gặp

| Biến                  | Ý nghĩa                                                                                                                                       |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`                | Cổng API: `4901`, theo `.starcistacks/application-stacks.yaml` khi chạy bằng `starci app stack up`.                                           |
| `AUTH_SIGNUP_ALLOWED` | Trống: ai cũng đăng ký được. `none`: đóng. Danh sách email cách nhau bằng dấu phẩy: chỉ các địa chỉ đó, kể cả khi vào bằng Google hay GitHub. |

Các biến còn lại (cơ sở dữ liệu, kho tệp, khoá ký) ghi trong `.starcistacks/dev/app/runtime/env/KEYS.md`.

Độ trễ 10 giây của chế độ `slow` là cố định, không chỉnh được.
