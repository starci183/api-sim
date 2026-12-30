# Booking.com

Giả lập một phần Booking.com Connectivity API: token, tin nhắn của khách, đánh giá kèm trả lời, đặt phòng kèm xác nhận đã nhận, và dịch vụ thông báo của Booking.com. Dữ liệu mẫu có một chỗ nghỉ với ba đơn đặt phòng, hai đánh giá cũ và một tin nhắn chưa được trả lời.

Địa chỉ trên máy bạn: `http://127.0.0.1:4922`. Bản công khai: `https://booking.api-sim.starci.org`.

API thật nằm trên ba tên miền; ở đây cả ba dùng chung một địa chỉ và giữ nguyên đường dẫn:

| Tên miền thật                              | Đường dẫn                                       |
| ------------------------------------------ | ----------------------------------------------- |
| `connectivity-authentication.booking.com`  | `/token-based-authentication/exchange`          |
| `supply-xml.booking.com`                   | `/messaging/...`, `/review-api/...`             |
| `secure-supply-xml.booking.com`            | `/hotels/ota/...`, `/hotels/xml/reservations`   |

## Khoá thật

Muốn nối với Booking.com thật, bạn phải được Booking.com nhận làm nhà cung cấp kết nối và phải qua chứng nhận cho từng API. Ngày 30/12/2026, Booking.com cho biết đang tạm không nhận thêm nhà cung cấp mới. Bản giả lập không cần những bước đó: khoá ở đây là khoá tự sinh, không mở được gì bên ngoài.

## Cấu hình

Mở **Booking.com** trên thanh bên, chọn tab **Cấu hình**, sửa giá trị rồi lưu.

| Khoá                                               | Mặc định  | Ý nghĩa                                                                        |
| -------------------------------------------------- | --------- | ------------------------------------------------------------------------------ |
| `clientId`, `clientSecret`                         | tự sinh   | Dùng để đổi lấy token                                                          |
| `webhookUrl`                                       | để trống  | Nơi nhận thông báo                                                             |
| `notificationAuth`                                 | `oauth`   | `oauth`: bản giả lập xin token ở token URL của bạn trước; `basic`: gửi Basic   |
| `tokenUrl`                                         | để trống  | Token URL của bạn, dùng với `oauth`                                            |
| `notificationClientId`, `notificationClientSecret` | tự sinh   | Bản giả lập gửi đến token URL, hoặc đặt trong header Basic                     |
| `strictAck`                                        | `false`   | Xác nhận đã nhận phải kèm cả mã phản hồi                                       |

Mã chỗ nghỉ có trong mọi câu trả lời và trên trang. Mỗi cửa hàng có chỗ nghỉ, khoá và dữ liệu riêng.

## Token

```sh
curl http://127.0.0.1:4922/token-based-authentication/exchange \
  -H 'content-type: application/json' -d '{"client_id":"<clientId>","client_secret":"<clientSecret>"}'
```

Câu trả lời là `{"jwt","ruid"}`; gửi `application/xml` cũng được. Token sống một giờ, không có refresh token, mỗi giờ xin được tối đa 30 lần. Gửi kèm `Authorization: Bearer <jwt>`.

## Các lời gọi

| Lời gọi                                                              | Ghi chú                                                        |
| -------------------------------------------------------------------- | -------------------------------------------------------------- |
| `GET /messaging/properties/{property}/conversations`                 | Mỗi trang 50 (`page_id`), mỗi hội thoại kèm tin mới nhất       |
| `GET .../conversations/{id}`, `GET .../conversations/type/{type}`    | Lời gọi sau nhận `conversation_reference`                      |
| `POST .../conversations/{id}`                                        | `{"message":{"content":"..."}}`                                |
| `GET /messaging/messages/latest`, `PUT /messaging/messages`          | Hàng đợi tin của khách; `number_of_messages` để bỏ ra          |
| `GET /review-api/properties/{property}/reviews`                      | `from_date`, `limit`, `cursor` trong `meta.next_page`          |
| `GET` và `POST .../reviews/{id}`, `GET .../score`                    | `POST` nhận `{"reply":"..."}`                                  |
| `GET` và `POST /hotels/ota/OTA_HotelResNotif`                        | Đơn đặt phòng mới, và xác nhận đã nhận                         |
| `GET` và `POST /hotels/ota/OTA_HotelResModifyNotif`                  | Đơn thay đổi hoặc huỷ, và xác nhận đã nhận                     |
| `POST /hotels/xml/reservations`                                      | Kéo đơn dạng B.XML, không cần xác nhận                         |

`Accept-Version` `1.2` thêm loại tin, thuộc tính và tên khách; `1.3` thêm dấu tin đã bị ẩn. XML tự khai báo DOCTYPE hay entity bị từ chối.

Đơn đặt phòng nằm trong hàng đợi đến khi được xác nhận. Quá 30 phút thì coi như email dự phòng đã gửi cho chỗ nghỉ.

## Thông báo

`MESSAGING_API_NEW_MESSAGE` và `ACCSEC_PARTNER_PHISHING`, gửi JSON bằng POST. Đơn đặt phòng và đánh giá không có thông báo: ứng dụng của bạn phải tự hỏi định kỳ.

Với `oauth`, bản giả lập gửi `grant_type=client_credentials` cùng hai giá trị thông báo đến token URL của bạn, lấy `access_token` trong câu trả lời rồi gửi thông báo kèm Bearer đó. Chỉ mã 200 mới tính là đã nhận.

## Preview

Mở **Booking.com**, tab **Preview**: app khách sạn trong khung điện thoại, và phía **Khách** ở nút chuyển. Cột bên có nút đặt phòng; đổi số đêm, huỷ, viết đánh giá và duyệt câu trả lời nằm ở mục **Việc khác** của đơn hay đánh giá đang mở. Ứng dụng bạn đang thử trả lời qua lời gọi; người của chỗ nghỉ cũng nhắn khách hay trả lời đánh giá ngay trên điện thoại, và ứng dụng đọc lại được. Mục bị làm mờ là mục chưa có trong bản mô phỏng.

## Hành động

Script gọi `POST /_sim/booking/<tên>`:

| Tên             | Body                                                                | Việc xảy ra                           |
| --------------- | ------------------------------------------------------------------- | ------------------------------------- |
| `book`          | `{"profileId", "daysAhead"?, "nights"?}`                            | Khách đặt phòng                       |
| `change`        | `{"reservationId", "nights"}`                                       | Khách đổi số đêm                      |
| `cancel`        | `{"reservationId"}`                                                 | Khách huỷ                             |
| `messages`      | `{"reservationId", "text", "topic"?}`                               | Khách nhắn tin                        |
| `flag-phishing` | `{"messageId"}`                                                     | Tin bị gắn cờ lừa đảo và bị xoá nội dung   |
| `reviews`       | `{"reservationId", "score", "headline"?, "positive"?, "negative"?}` | Khách đánh giá                        |
| `approve-reply` | `{"reviewId"}`                                                      | Câu trả lời của chỗ nghỉ được duyệt   |
| `answer-guest`  | `{"reservationId", "text"}`                                        | Người của chỗ nghỉ nhắn tay trong app |
| `answer-review` | `{"reviewId", "text"}`                                              | Người của chỗ nghỉ trả lời đánh giá   |

## Nguồn của từng phần

Đọc ngày 30/12/2026 tại [developers.booking.com](https://developers.booking.com/connectivity/docs): xác thực bằng token, Messaging API, Review API, Reservations API và Connectivity Notification Service. Chưa có phần nào được đối chiếu với Booking.com thật.

## Giả định

Tài liệu không nói hoặc tự mâu thuẫn ở các điểm sau, api-sim chọn một cách xử lý. Đừng dựa vào đó:

- Thân lỗi của tin nhắn và đánh giá: phong bì thường dùng, có mục `errors`.
- Câu trả lời đánh giá nằm ở trường `reply`, hiện ra sau hành động `approve-reply`; đánh giá chỉ có điểm thì trả 400.
- Trong OTA XML, `ResStatus` `Modified` hay `Cancelled` cho biết đổi hay huỷ; hàng đợi trống là phần tử gốc với danh sách trống.
- `last_change` được hiểu là giờ UTC.
- Hết hạn gửi tin thì hội thoại thành `read_only`, gửi thêm sẽ bị 403.
- Lịch gửi lại thông báo (sau 1, 5 và 30 phút) và thời gian chờ 10 giây.
- Token không được ký thật, không có danh sách khoá để kiểm.
- Email của khách kết thúc bằng `guest.example.test`.
- Trên Preview, giá tính bằng VND; lịch mở ở ngày hôm nay (giờ Việt Nam), ba ô "Check-ins", "Stay-overs", "Check-outs" đếm đơn chưa huỷ của ngày đang chọn.
- Tin nhắn và câu trả lời đánh giá gõ tay trên điện thoại: `/messages/latest` trả cả tin của chỗ nghỉ, không gửi thông báo cho tin đó.
- Form đổi số đêm và viết đánh giá là form của api-sim đặt trong khung app, không phải màn hình của Booking.com.

## Còn thiếu

Namespace XML: câu trả lời do api-sim tự tạo không có namespace; câu trả lời cho xác nhận đã nhận lặp lại đúng namespace ứng dụng đã gửi.

Tìm tin nhắn, gắn nhãn và tệp đính kèm, tổng hợp đơn đặt phòng, chữ ký của thông báo (dự kiến từ 2027), thông báo thanh toán, dữ liệu thẻ, phòng, giá, lịch trống, nội dung và khuyến mãi.
