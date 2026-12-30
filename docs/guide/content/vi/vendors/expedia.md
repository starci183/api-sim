# Expedia

Mô phỏng phần Expedia Group công bố cho đối tác kết nối chỗ nghỉ (Expedia, Hotels.com và các thương hiệu khác): token OAuth, các phần đặt phòng, tin nhắn, đánh giá và thông báo của Lodging Supply GraphQL API, cùng thông báo có chữ ký. Booking Retrieval XML cũ không được mô phỏng: nó đã đóng với đối tác mới. Dữ liệu mẫu có một khách sạn (mã chỗ nghỉ `12345678`) với sáu đơn đặt phòng, một cuộc trò chuyện và ba đánh giá.

Địa chỉ trên máy bạn: `http://127.0.0.1:4926`. Bản công khai: `https://expedia.api-sim.starci.org`. API thật ở `api.expediagroup.com` (sandbox: `api.sandbox.expediagroup.com`); đường dẫn ở đây giống hệt.

## Khoá thật

Muốn nối với Expedia thật bạn phải được nhận làm đối tác kết nối. Trình mô phỏng không cần điều đó: khoá của nó được sinh ra và không mở được gì bên ngoài.

## Cấu hình

Mở **Expedia** ở thanh bên, chọn **Cấu hình**, đổi giá trị rồi lưu.

| Khoá            | Mặc định | Ý nghĩa                                                            |
| --------------- | -------- | ------------------------------------------------------------------ |
| `clientId`      | tự sinh  | API key, dùng đổi lấy token                                        |
| `clientSecret`  | tự sinh  | API secret                                                         |
| `webhookUrl`    | trống    | Nhận mọi thông báo khi app chưa đăng ký callback nào               |
| `apiKey`        | tự sinh  | Header `api-key` của các thông báo đó                              |
| `signingSecret` | tự sinh  | Khoá ký các thông báo đó                                           |

Tên, ảnh, địa chỉ và mã (`propertyId`) của khách sạn là tài khoản của cửa hàng tại Expedia: đặt trong tab **Cấu hình**, API cửa hàng hoặc tệp world (`places.expedia`).

## Token

Nguồn: [Getting started](https://connectivityportal.expediagroup.com/documentation/expedia/getting_started).

```sh
curl http://127.0.0.1:4926/identity/oauth2/v3/token \
  -u <clientId>:<clientSecret> -d grant_type=client_credentials
```

Câu trả lời gồm `access_token`, `token_type` `bearer`, `expires_in` `1799` và `scope`. Gửi `Authorization: Bearer <access_token>`.

## GraphQL

`POST /supply/lodging/graphql` với `{"query", "variables", "operationName"}`; mỗi câu trả lời của một yêu cầu đã chạy có header `transaction-id`. Nguồn: [Getting started](https://connectivityportal.expediagroup.com/documentation/expedia/getting_started).

Yêu cầu không có token còn hạn nhận `401` không có thân. Lỗi cú pháp nhận `400` và `GRAPHQL_PARSE_FAILED`; truy vấn bị schema từ chối nhận `200` và `GRAPHQL_VALIDATION_FAILED`; thao tác bị từ chối nhận `200` kèm `errors[].extensions.code`. Nguồn: [Error handling](https://connectivityportal.expediagroup.com/documentation/expedia/booking_apis/reservations/lsgql_reference/error_handling).

### Đặt phòng

Nguồn: [giới thiệu](https://connectivityportal.expediagroup.com/documentation/expedia/booking_apis/reservations/intro), [`property`](https://connectivityportal.expediagroup.com/documentation/expedia/booking_apis/reservations/lsgql_reference/property_query), [`reservations`](https://connectivityportal.expediagroup.com/documentation/expedia/booking_apis/reservations/lsgql_reference/reservations_query), [`reservation`](https://connectivityportal.expediagroup.com/documentation/expedia/booking_apis/reservations/lsgql_reference/reservation_query); mỗi mutation có trang riêng bên cạnh.

- `property(id, idSource)` với `reservations(filter, pageSize, after)`, và `reservation(id)`.
- Các bộ lọc cùng thu hẹp kết quả. Trang xếp theo thời điểm tạo; hỏi theo mã thì mỗi trang tối đa 25 đơn.
- Đơn được giữ từ 465 ngày trước đến 500 ngày sau.
- Mutation: `confirmReservationNotification`, `cancelReservation`, `cancelReservationReconciliation`, `changeReservationReconciliation`, `refundReservation`, `markTravelerAsCheckedIn`, `markGuestCreditCardAsInvalid`, `resolveTravelerCancellationWaiverRequest`, `replayUndeliveredNotifications`.

### Tin nhắn

Nguồn: [Messaging](https://connectivityportal.expediagroup.com/documentation/expedia/property_mgmt_apis/messaging/intro) và các trang tham chiếu của nó.

- `message`, `messageThread`, `property.messageThreads` và `property.messages` (mỗi khoảng tối đa 30 ngày, lùi tối đa một năm).
- `sendMessage`. Tin của chỗ nghỉ ở trạng thái `IN_REVIEW`, sau đó `ACCEPTED`.

### Đánh giá

Nguồn: [Reviews](https://connectivityportal.expediagroup.com/documentation/expedia/property_mgmt_apis/reviews/intro), [`reviews`](https://connectivityportal.expediagroup.com/documentation/expedia/property_mgmt_apis/reviews/reference/reviews_query), [`aggregatedReviews`](https://connectivityportal.expediagroup.com/documentation/expedia/property_mgmt_apis/reviews/reference/aggregatedReviews_query), [`setReviewResponse`](https://connectivityportal.expediagroup.com/documentation/expedia/property_mgmt_apis/reviews/reference/setReviewResponse_mutation).

- `property.reviews` chỉ trả đánh giá đã duyệt; `property.aggregatedReviews` trả điểm theo thương hiệu.
- `setReviewResponse` nhận một lần, hoặc lại sau khi bị từ chối.

## Thông báo

Nguồn: [Notification service](https://connectivityportal.expediagroup.com/documentation/expedia/property_mgmt_apis/notifications/intro) và các trang tham chiếu của nó.

Đăng ký bằng `createNotificationCallbackConfig` và `subscribeNotificationEventType`; `update…`, `delete…`, `unsubscribe…`, `refreshNotificationCallbackConfigSecret`, `sendTestNotification`, `notificationProfile`, `notificationEventTypes` và `undeliveredNotifications` cũng chạy. App chưa đăng ký gì thì nhận mọi sự kiện tại `webhookUrl`.

Thân là `{"event_name", "creation_time", "notification_id", "payload"}`. Header:

| Header                             | Giá trị                                                    |
| ---------------------------------- | ---------------------------------------------------------- |
| `api-key`                          | Khoá của cấu hình callback                                 |
| `x-eg-notification-timestamp`      | Số mili giây từ 1970                                       |
| `x-eg-notification-signature-v2`   | `sha256=` và HMAC-SHA256 dạng Base64 của `timestamp.body`  |

Khi khoá cũ còn hiệu lực, chữ ký gồm giá trị mới và cũ, cách nhau bằng dấu phẩy. Trả `200` trong `requestTimeoutSeconds` của cấu hình callback (1 đến 10; không ghi thì 10, `webhookUrl` cũng 10).

Sự kiện được gửi: `ReservationNotificationEvent` (kèm `confirmation_token` và `action_type` `BOOKED`, `MODIFIED` hoặc `CANCELLED`), `ReservationCancelWaiverRequested`, `ReservationCancelWaiverResolved`, `MessageThreadCreated`, `MessageReceived`, `MessageAttributesUpdated`, `GuestReviewSubmitted`, `ReviewsApproved`, `ReviewsManagementResponseApproved`, `ReviewsManagementResponseRejected`.

## Hành động

Mở **Expedia**, tab **Làm thử**: đơn đặt phòng, tin nhắn khách và đánh giá của chỗ nghỉ, mỗi mục kèm việc làm được. Đây là màn trung tính, không vẽ lại công cụ của Expedia. Script gọi `POST /_sim/expedia/<tên>`:

| Tên                                           | Thân                                                                  | Điều xảy ra                             |
| --------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------- |
| `book`                                        | `{"profileId", "arrival"?, "nights"?, "adults"?, "businessModel"?}`   | Khách đặt phòng                         |
| `modify`                                      | `{"reservationId", "arrival"?, "nights"?, "adults"?}`                 | Khách đổi đơn                           |
| `cancel`, `request-waiver`                    | `{"reservationId"}`                                                   | Khách huỷ, hoặc xin miễn phí huỷ        |
| `confirm`, `check-in`                         | `{"reservationId"}`                                                   | Người của khách sạn làm                 |
| `message`                                     | `{"reservationId", "text", "sender"?}` (`traveler`, `property`)       | Có người viết                           |
| `review`                                      | `{"reservationId", "rating", "title", "text"}`                        | Khách đánh giá kỳ lưu trú đã xong       |
| `approve-review`, `respond`                   | `{"reviewId"}`, `{"reviewId", "text"}`                                | Expedia duyệt; khách sạn trả lời        |
| `moderate-response`                           | `{"reviewId", "decision"}` (`approve`, `reject`)                      | Expedia quyết định về câu trả lời       |

## Nguồn

Các trang nêu trên, trong tài liệu đối tác của Expedia Group, đọc ngày 30 tháng 12 năm 2026. Chưa có gì ở đây được so với Expedia thật hay sandbox của họ.

## Giả định

Tài liệu không nói rõ các điểm sau và api-sim chọn một cách. Đừng dựa vào chúng:

- Dạng lỗi của dịch vụ token theo RFC 6749.
- Khoá ký được dùng như chuỗi UTF-8, và `sha256=` đứng trước cả danh sách giá trị.
- Mọi sự kiện dùng chung một lịch gửi lại: 60, 120, 240 và tiếp đến 3840 giây. Tài liệu cho mỗi nhóm sự kiện một lịch riêng.
- Lời gọi `GET` kiểm tra kết nối sau khi tạo callback không được gửi.
- `supplierId` và mã đặt phòng `SUPPLIER` là mã xác nhận của bạn khi đã gửi, chưa gửi thì là mã của Expedia.
- Chỗ nghỉ chỉ được gọi bằng mã Expedia; `idSource` `SUPPLIER` bị từ chối đúng như tài liệu.
- Thông báo thử được ký bằng khoá của callback đã đăng ký; kết quả chỉ là `SUCCESS` khi trả `200`.
- Giá, hoa hồng, thuế, chính sách huỷ và token thanh toán của dữ liệu mẫu là bịa ra.
- Mã chỗ nghỉ được coi là 3 đến 10 chữ số.
- Mỗi đánh giá có một điểm, `overall`, và thuộc thương hiệu `EXPEDIA`.

## Chưa có

Booking Retrieval XML, tệp đính kèm (một dịch vụ REST riêng), giới hạn tần suất, dữ liệu thử của sandbox, giá, phòng trống, nội dung, khuyến mãi và hình ảnh. Chỉ những trường của schema mà các trang trên nêu mới được trả lời; hỏi trường khác sẽ bị schema từ chối.
