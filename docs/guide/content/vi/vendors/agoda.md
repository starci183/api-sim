# Agoda

Giả lập một phần API của Agoda cho nhà cung cấp kết nối: token OAuth, tin nhắn của khách kèm thông báo, ba lời gọi lấy đơn đặt phòng dạng XML và lời báo đơn thay đổi. Dữ liệu mẫu có một khách sạn (Property ID `5550001`) với một đơn đặt phòng và một tin nhắn chưa đọc.

Địa chỉ trên máy bạn: `http://127.0.0.1:4923`. Bản công khai: `https://agoda.api-sim.starci.org`. API thật nằm ở `supply.agoda.com`; đường dẫn ở đây giữ nguyên.

## Khoá thật

Muốn nối với Agoda thật, bạn phải được Agoda chấp nhận làm đối tác công nghệ và qua chứng nhận. Bản giả lập không cần những bước đó: khoá ở đây là khoá tự sinh, không mở được gì bên ngoài. Agoda còn cách đăng nhập cũ bằng API key; api-sim chỉ làm OAuth.

## Cấu hình

Mở **Agoda** trên thanh bên, chọn tab **Cấu hình**, sửa giá trị rồi lưu.

| Khoá                            | Mặc định  | Ý nghĩa                                                             |
| ------------------------------- | --------- | ------------------------------------------------------------------- |
| `clientId`, `clientSecret`      | tự sinh   | Dùng để đổi lấy token                                               |
| `webhookUrl`                    | để trống  | Nơi nhận thông báo tin nhắn                                         |
| `hookTokenUrl`                  | để trống  | Token URL của app; bản giả lập xin token ở đây trước khi gửi tin    |
| `hookClientId`, `hookClientSecret` | để trống | Bản giả lập gửi đến token URL của app                               |
| `bookingHintUrl`                | để trống  | Nơi nhận XML báo đơn đặt phòng thay đổi                             |

Mỗi cửa hàng có khách sạn, khoá và dữ liệu riêng. Tên, ảnh, địa chỉ và mã khách sạn (`propertyId`, mặc định `5550001` ở tiệm mẫu; dùng trong đường dẫn và trong XML) là tài khoản của cửa hàng tại Agoda: đặt ở tab **Cấu hình**, API cửa hàng hoặc tệp cửa hàng (`places.agoda`).

## Token

```sh
curl http://127.0.0.1:4923/token-based-authentication/v2/exchange \
  -d grant_type=client_credentials -d client_id=<clientId> -d client_secret=<clientSecret>
```

Gửi kèm `Authorization: Bearer <access_token>`. Token sống một giờ.

## Tin nhắn

Đường dẫn bắt đầu bằng `/api/v1/messaging/properties/{propertyId}`.

| Lời gọi                                                    | Ghi chú                                  |
| ---------------------------------------------------------- | ---------------------------------------- |
| `GET /conversations`                                       | Mỗi trang 50 (`page_id`)                 |
| `GET /conversations/{id}`                                  | Tin trong hội thoại, có phân trang       |
| `GET /conversations/type/reservation?conversation_reference=` | Hội thoại theo mã đơn đặt phòng       |
| `POST /conversations/{id}`                                 | `{"message":{"content":"..."}}`, trả 202 |
| `PUT /conversations/{id}/read`                             | Đánh dấu đã đọc, trả 204                 |

Hết 14 ngày sau ngày trả phòng, hội thoại thành `read_only`.

## Đơn đặt phòng

`POST /api` với thân XML và Bearer token.

| `<request type>` | Lời gọi             | Giới hạn                                   |
| ---------------- | ------------------- | ------------------------------------------ |
| `3`              | GetBookingList      | 90 ngày mỗi lần, không cũ hơn 740 ngày     |
| `9`              | GetBookingList V2   | 60 phút mỗi lần                            |
| `4`              | GetBookingDetail    | Một khách sạn, tối đa 50 mã đơn            |

API không có lời gọi xác nhận đơn: khách sạn làm trên trang đối tác, ở đây là hành động `acknowledge`.

## Thông báo

Hai loại, cả hai đều không có chữ ký:

- Tin nhắn mới của khách hoặc Agoda: JSON, `metadata.type` là `MESSAGING_API_NEW_MESSAGE`, gửi đến `webhookUrl`. Có `hookTokenUrl` thì bản giả lập xin token trước rồi gửi kèm `Authorization: Bearer`.
- Đơn đặt phòng mới, đổi hoặc huỷ: XML, gửi đến `bookingHintUrl`. App trả `<result><success/></result>`.

Trả mã 2xx và không có `<errors` là đã nhận. Không thì gửi lại sau 15, 30 và 45 giây kể từ lần đầu.

## Hành động

Mở **Agoda**, tab **Preview**: ứng dụng dành cho khách sạn (YCS) trong điện thoại, gồm trang chủ, danh sách và chi tiết đơn đặt phòng, tin nhắn của khách. Đơn đặt phòng, đổi, huỷ và tin khách viết làm ở cột bên cạnh; xác nhận đơn (acknowledge), nhắn cho khách và lọc danh sách đơn làm ngay trong điện thoại. Phần chưa mô phỏng hiện màu xám. Màn hội thoại, chi tiết đơn và trạng thái trống được dựng theo các màn bên cạnh và bản web. Script thì gọi `POST /_sim/agoda/<tên>`:

| Tên           | Body                                             | Việc xảy ra                 |
| ------------- | ------------------------------------------------ | --------------------------- |
| `book`        | `{"profileId", "arrival"?, "nights"?, "adults"?}` | Khách đặt phòng             |
| `change`      | `{"bookingId", "arrival"?, "nights"?, "adults"?}` | Khách đổi đơn               |
| `cancel`      | `{"bookingId"}`                                  | Khách huỷ                   |
| `acknowledge` | `{"bookingId"}`                                  | Khách sạn xác nhận đơn      |
| `messages`    | `{"bookingId", "text", "sender"?}`               | Khách, Agoda hoặc người của khách sạn nhắn |

## Nguồn

Tài liệu dành cho đối tác của Agoda, đọc ngày 30/12/2026. Chưa có phần nào được đối chiếu với Agoda thật.

## Giả định

Tài liệu không nói rõ các điểm sau, api-sim chọn một cách xử lý. Đừng dựa vào đó:

- Tin do người của khách sạn gõ trong ứng dụng có trong hội thoại mà app của bạn đọc về. Agoda không nói tin đó có được đẩy webhook hay không; api-sim không đẩy.
- Lời xin token theo dạng form của RFC 6749; thân lỗi của nó.
- Token hết hạn: tin nhắn trả 401, XML trả 403. Tin nhắn và XML dùng chung một token.
- Hình dạng thân lỗi XML và mã `9001` cho các lỗi tài liệu không đánh số; thuộc tính `status` khi lọc danh sách đơn.
- Lịch gửi lại tin nhắn (lấy theo lịch của lời báo đơn) và thời gian chờ 5 giây.
- Giá phòng, loại phòng và loại giá trong dữ liệu mẫu là bịa.

## Còn thiếu

Tệp đính kèm, đăng nhập bằng API key, giới hạn tần suất, danh sách IP, phòng, giá, lịch trống, nội dung, khuyến mãi và thanh toán. Không có đánh giá của khách vì không thấy tài liệu. Không có màn hình nào bắt chước Agoda.
