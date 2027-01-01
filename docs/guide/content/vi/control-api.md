# API điều khiển

Mọi đường dẫn bắt đầu bằng `/_sim`, ở cổng API (`http://127.0.0.1:4901`) và cả qua web (`http://127.0.0.1:4900`). Mọi lời gọi trừ `GET /_sim/health` và `GET /_sim/pictures/<id>` cần `Authorization: Bearer <access token>`. Ở những cửa một bài kiểm thử cần, có thể dùng [khóa truy cập](./mcp.md) thay cho token; khóa chỉ mở cửa hàng do nó tạo ([kiểm thử đầu cuối](./end-to-end.md)). Gửi JSON kèm `content-type: application/json`. `<vendor>` là `sepay`, `meta`, `google`, `tiktok`, `zalo` hoặc `telegram`.

| Phương thức và đường dẫn            | Thân hoặc tham số                                      | Tác dụng                                                                                                                |
| ----------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `GET /_sim/health`                  |                                                        | `{"status":"ok","version":...}` (không cần token)                                                                       |
| `GET /_sim/origins`                 |                                                        | Bảng địa chỉ thật sang giả lập                                                                                          |
| `GET /_sim/vendors`                 |                                                        | Các hãng: địa chỉ, chế độ, tốc độ, webhook, và hãng có những gì: `hasApi`, `hasWebhook`, `webhookBy`, `accountForm`                                                                              |
| `GET /_sim/state/<vendor>`          |                                                        | Cài đặt (khoá hiện rõ), `fields`, dữ liệu, `deliveries`                                                                 |
| `PUT /_sim/app/<vendor>`            | `{"webhookUrl"?, "values"?}`                           | Đổi địa chỉ webhook và cài đặt. Mọi giá trị là chuỗi                                                                    |
| `PUT /_sim/mode/<vendor>`           | `{"mode", "times"?, "errorKind"?}`                     | Đổi [chế độ](./modes.md)                                                                                                |
| `PUT /_sim/retry-speed/<vendor>`    | `{"speed": "real" \| "fast"}`                          | Tốc độ gửi lại                                                                                                          |
| `POST /_sim/reset`                  | `{"vendor"?, "shop"?}`                                        | Về tệp đã nạp hoặc dữ liệu mẫu, giữ cài đặt, token và webhook; xoá nhật ký của hãng đó. Không có `vendor` thì xoá cả nhật ký, hồ sơ và đồng hồ |
| `GET /_sim/me`                      |                                                        | `{id, isOperator, isShared}`: id tài khoản của bạn, bạn có đổi được những gì chung không, và mọi người có dùng chung cửa hàng không |
| `GET /_sim/clock`                   |                                                        | `{now, offsetMs}`                                                                                                       |
| `POST /_sim/clock`                  | `{"forwardMs": 0..31622400000}` hoặc `{"reset": true}` | Tua đồng hồ, chạy việc đến hạn                                                                                          |
| `GET /_sim/log`                     | bộ lọc: [Nhật ký](#nhật-ký)                            | Nhật ký; khoá được che, `limit` mặc định 100, tối đa 2000                                                               |
| `GET /_sim/stream` | `only`: [Luồng trực tiếp](#luồng-trực-tiếp) | Những gì vừa thay đổi, ngay khi xảy ra |
| `POST /_sim/deliveries/<id>/replay` |                                                        | Gửi lại một lần gửi                                                                                                     |
| `GET /_sim/profiles`                |                                                        | Danh sách hồ sơ                                                                                                         |
| `POST /_sim/profiles`               | `{"name", "email"?, "phone"?, "color"?}`               | Tạo hồ sơ                                                                                                               |
| `PATCH /_sim/profiles/<id>`         | như trên                                               | Sửa hồ sơ                                                                                                               |
| `DELETE /_sim/profiles/<id>`        |                                                        | Xoá hồ sơ (phải còn ít nhất một)                                                                                        |
| `POST /_sim/<vendor>/<action>`      | theo hành động                                         | Làm việc người dùng làm ở hãng; trả `{deliveryIds, result}`                                                             |

Danh sách hành động nằm ở trang của từng hãng. Các lời gọi `/_sim/scenarios` nằm ở trang [Tình huống](./scenarios.md#chạy-từ-script).

## Cửa hàng

Lời gọi về một hãng nhận thêm `?shop=<id>`, và ở SePay thêm `&account=<id tài khoản ngân hàng>`. Không ghi thì hiểu là cửa hàng đầu tiên, nếu mọi người dùng chung cửa hàng; nếu [mỗi người có cửa hàng riêng](./server.md#ai-thấy-gì) thì phải ghi. Áp dụng cho `state`, `app`, `mode`, `retry-speed` và các hành động; `vendors` và `log` nhận `shop`. Cửa hàng là gì và tệp dữ liệu trông thế nào: xem [cửa hàng](./shops.md).

| Phương thức và đường dẫn  | Thân hoặc tham số                                                                    | Tác dụng                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `GET /_sim/shops`         | `only`                                                                               | Các cửa hàng của bạn, cửa hàng đầu tiên đứng trước; có `only` thì chỉ cửa hàng đó         |
| `POST /_sim/shops`        | `{"name", "places"?, "bankAccounts"?}` | Thêm cửa hàng: tối đa 10 cho cả bản cài, hoặc 6 cho mỗi người khi ai có cửa hàng nấy                                                          |
| `PATCH /_sim/shops/<id>`  | như trên, trường nào cũng không bắt buộc                                             | Chỉ đổi trường được gửi. `bankAccounts` là cả danh sách                           |
| `DELETE /_sim/shops/<id>` |                                                                                      | Xoá cửa hàng cùng dữ liệu và khoá (phải còn ít nhất một)                          |
| `GET /_sim/pictures/<id>` |                                                                                      | Ảnh có id nằm ở `logo` hoặc `cover` (không cần token: ai có địa chỉ đều xem được; id là ngẫu nhiên)                                               |
| `GET /_sim/world`         | `keys`                                                                               | Dữ liệu hiện tại ra [tệp dữ liệu](./shops.md#tệp-dữ-liệu); `keys=true` thêm khoá  |
| `POST /_sim/world`        | tệp; `check=true` thì chỉ đọc thử                                                    | Thay mọi thứ bằng tệp, hoặc từ chối cả tệp và liệt kê lỗi                         |
| `POST /_sim/world/sample` |                                                                                      | Về dữ liệu mẫu có sẵn                                                             |

## Nhật ký

`GET /_sim/log` trả `{run, entries, last}`: các dòng xếp cũ trước và số thứ tự để gửi làm `after` ở lần đọc sau. Máy chủ giữ 2000 dòng gần nhất trong bộ nhớ. `run` là một chuỗi đổi mỗi lần API khởi động, lúc số thứ tự đếm lại từ 1: khi thấy nó khác chuỗi đang có, hãy bỏ các dòng cũ và đọc lại không kèm `after`. Tham số nào cũng không bắt buộc, gửi nhiều thì lọc đồng thời.

| Tham số  | Tác dụng                                                                                                                                           |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `vendor` | Chỉ dòng của một hãng                                                                                                                              |
| `shop`   | Chỉ dòng của một cửa hàng. Mỗi dòng ghi cửa hàng của nó; `""` nếu không thuộc cửa hàng nào. Khi đó số thứ tự chỉ đếm dòng của cửa hàng ấy: đọc theo `shop` nào thì giữ `last` riêng cho `shop` đó |
| `kind`   | Chỉ dòng `api`, `webhook` hoặc `control`                                                                                                           |
| `q`      | Chỉ dòng có `target` chứa đoạn chữ này, tối đa 200 ký tự. Không phân biệt hoa thường, dấu và khoảng trắng hai đầu; `%`, `_` và `\` là ký tự thường |
| `failed` | `true`: chỉ dòng lỗi, tức là có `failure`, không có phản hồi (`status` là null) hoặc status từ 400 trở lên                                         |
| `after`  | Chỉ các dòng sau số thứ tự này, cũ trước                                                                                                           |
| `before` | Chỉ các dòng trước số thứ tự này                                                                                                                   |
| `limit`  | Tối đa bấy nhiêu dòng, mặc định 100                                                                                                                |

Không gửi `after` thì nhận các dòng khớp mới nhất. Muốn đọc dòng cũ hơn, gửi `before` bằng số thứ tự của dòng đầu tiên đang có, đến khi `entries` rỗng. Muốn đọc dòng mới hơn, gửi `after` bằng `last`. Dòng mới luôn có số thứ tự lớn hơn, kể cả sau khi reset, nên cả hai cách đều không sót và không lặp. Chỉ tìm trong `target`, không tìm trong header hay nội dung.

```sh
curl -H "Authorization: Bearer $TOKEN" "http://127.0.0.1:4901/_sim/log?q=transfers&failed=true&limit=50"
```

## Luồng trực tiếp

`GET /_sim/stream` giữ kết nối mở và gửi một sự kiện (server-sent events) cho mỗi thay đổi, nên script không phải hỏi đi hỏi lại. Mỗi sự kiện chỉ nói cái gì vừa thay đổi, không kèm nội dung: muốn xem nội dung thì đọc trạng thái hoặc nhật ký.

```sh
curl -N -H "Authorization: Bearer $TOKEN" "http://127.0.0.1:4901/_sim/stream?only=tiem-mau"
```

```text
id: 6f1c.12
data: {"type":"delivery","id":"dlv_1","vendor":"zalo","shop":"tiem-mau","stage":"sending","status":null,"durationMs":null,"attempt":1}
```

| `type`                      | Khi nào                                                                                            |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| `call`                      | App của bạn gọi hãng: `method`, `path`, `status`                                                   |
| `delivery`                  | Một webhook sang bước mới. `stage` là `sending` (trước khi gửi đi), `answered`, `failed` hoặc `waiting` (chờ gửi lại) |
| `state`                     | Dữ liệu của một cửa hàng ở một hãng thay đổi; `what` là tên hành động                               |
| `clock`, `shops`, `settings` | Đồng hồ, cửa hàng và hồ sơ, hoặc cài đặt của hãng thay đổi                                          |

- Sự kiện nào cũng có `vendor` và `shop`; để trống nghĩa là tất cả. Riêng với `call`, `shop` trống nghĩa là khoá không thuộc cửa hàng nào.
- `only` là id của một cửa hàng: khi đó luồng chỉ có sự kiện của cửa hàng ấy và sự kiện chung, không có gì của cửa hàng khác.
- Mất kết nối thì gửi `id` cuối cùng trong header `Last-Event-ID` để nhận phần bị lỡ. Redis giữ 500 sự kiện gần nhất, trong năm phút sau khi bạn rời đi, kể cả khi API khởi động lại hoặc bạn nối vào bản API khác. Vẫn hãy đọc lại trạng thái mỗi khi nối lại.
- Khi Redis tạm mất, API vẫn trả lời như thường và luồng đang mở vẫn mở; có Redis lại thì luồng nhận tiếp. Nếu có sự kiện không gửi được, máy chủ đóng luồng để bạn nối lại và đọc trạng thái.
- Cứ 15 giây có một sự kiện tên `heartbeat`. Hãy bỏ qua nó.
- Mỗi tài khoản mở được 50 luồng; mở thêm thì luồng cũ nhất bị đóng.
- Proxy đặt trước máy giả lập không được nén hay đệm câu trả lời này.

## Đăng nhập từ script

Bạn cần một tài khoản ([cách tạo](./start.md#đăng-ký-và-đăng-nhập)). Đặt email và mật khẩu vào biến môi trường `SIM_EMAIL`, `SIM_PASSWORD` (tên do bạn chọn), đừng ghi vào kho mã.

```sh
TOKEN=$(curl -s -X POST http://127.0.0.1:4901/auth/login \
  -H 'Origin: http://localhost:4900' -H 'content-type: application/json' \
  -d "{\"email\":\"$SIM_EMAIL\",\"password\":\"$SIM_PASSWORD\"}" \
  | node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8")).accessToken')
```

- Header `Origin` là bắt buộc ở `/auth/login` và phải là địa chỉ web. Các lời gọi `/_sim` có Bearer thì không cần.
- Token sống 15 phút (`expiresIn` trong câu trả lời). Hết hạn thì đăng nhập lại.
- Đăng nhập bị giới hạn 30 lần mỗi phút, nên hãy dùng lại token.

## Hồ sơ

- `name` từ 1 đến 60 ký tự.
- `email`: chỉ giữ phần trước `@`, tên miền luôn là `@example.test`.
- `phone`: số Việt Nam; `0900000009` thành `84900000009`.
- `color`: `red`, `orange`, `amber`, `green`, `teal`, `blue`, `violet`, `pink`.

## Dùng trong bài kiểm thử

```sh
# 1. Bắt đầu sạch
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/reset -H 'content-type: application/json' -d '{}'
# 2. Gây sự kiện
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/sepay/transfers -H 'content-type: application/json' \
  -d '{"amount":150000,"content":"DH1003 thanh toan"}'
# 3. Đọc trạng thái lần gửi
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/sepay
```

Đừng chạy song song các bài kiểm thử trên cùng một cửa hàng ở cùng một hãng: hãy tạo [mỗi bài một cửa hàng](./end-to-end.md).

## Chặn gọi từ trình duyệt

Lời gọi không có `Origin` vẫn cần token. Trình duyệt từ trang khác bị từ chối (xem [lỗi thường gặp](./trouble.md)).
