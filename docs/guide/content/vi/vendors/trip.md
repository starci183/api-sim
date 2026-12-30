# Trip.com

Giả lập phần kết nối khách sạn của Trip.com, bản JSON "Trip.com API" 2.1: khách đặt, đổi, huỷ phòng, nhắn tin, và khách sạn trả lời, báo xác nhận, báo nhận phòng. Khách sạn mẫu `SIM-H1` mang tên cửa hàng, có hai loại phòng `DLX` và `TWN`, một đặt phòng đã xác nhận `880000100` và tài khoản trả lời `frontdesk.sim`.

Địa chỉ trên máy: `http://127.0.0.1:4924`. Công khai: `https://trip.api-sim.starci.org`.

Đối tác thật phải ký hợp đồng và được Trip.com cấp quyền. Không có đăng ký tự phục vụ.

## Cài đặt

Mở **Trip.com** trên menu, tab **Cấu hình**. **Địa chỉ webhook** là địa chỉ app nhận mọi lời gọi của Trip.com. Muốn mỗi loại một địa chỉ thì điền thêm các ô địa chỉ riêng.

| Khoá                                                 | Ý nghĩa                                                                  |
| ---------------------------------------------------- | ------------------------------------------------------------------------ |
| `partnerCode`                                        | `Code` của đối tác, quyết định lời gọi thuộc cửa hàng nào                |
| `accountName`, `accountPassword`                     | App gửi `Authorization` là SHA-256 hex của `accountName:accountPassword` |
| `callbackAuth`                                       | Trip.com tự xưng danh với app bằng `code`, `basic` hay `none`            |
| `appUsername`, `appPassword`                         | Thông tin app đưa cho Trip.com                                           |
| `bookingUrl`, `modifyUrl`, `cancelUrl`, `messageUrl` | Địa chỉ riêng của từng loại; để trống thì dùng địa chỉ webhook           |

## App gọi giả lập

Mọi lời gọi là `POST`, JSON, kèm header `Code` và `Authorization`.

| Đường dẫn                                 | Việc làm                                         |
| ----------------------------------------- | ------------------------------------------------ |
| `/static/im/v2/sendHotelInstantMessage`   | Trả lời khách (chữ, ảnh, thẻ)                    |
| `/static/im/v2/createImChatGroup`         | Khách sạn mở cuộc trò chuyện theo đặt phòng      |
| `/static/im/v2/setHotelImAccounts`        | Gắn hoặc gỡ tài khoản trả lời (tối đa 10)        |
| `/order/v2/json/reservationInfoNotify`    | Báo kết quả đặt phòng, số xác nhận               |
| `/order/v2/json/bookingAuditNotify`       | Báo nhận phòng, trả phòng (tối đa 5 dòng)        |

Lỗi trả về `status: "Failed"` kèm `code` (`CB0001`, `CB1001`, `CB1005`, `CB1007`, `CB1008`, `BM000007`, `BM000010`, `BM000012`, `BM000015`, `BM000018`, `BM000020`, `BM000021`), HTTP 200.

## Giả lập gọi app

`bookingCreateRQ`, `bookingModifyRQ` (`SoftModify`, `HardModify`), `bookingCancelRQ`, `sendGuestInstantMessage`. Đơn đặt phòng mang số điện thoại và email của khách (`guestPhone`, `guestEmail`) ở dạng mã hoá, đúng như Trip.com gửi. Giả lập không gửi số thẻ hay số giấy tờ tuỳ thân.

Khách huỷ mới là yêu cầu: đơn vẫn giữ cho tới khi app trả `Cancelled` (trả ngay, hoặc trả `Pending` rồi báo sau bằng `reservationInfoNotify` với `requestType` 2); trả `Failed` hay `Rejected` thì đơn giữ nguyên.

Cách đọc: lấy MD5 của tên tài khoản API (**Tên tài khoản** trong phần cấu hình), viết thành 32 ký tự hex chữ thường. Dùng các ký tự đó làm khoá AES-256 (mỗi ký tự một byte), 16 ký tự cuối làm IV. Giải mã base64 rồi giải mã AES-CBC, padding PKCS5. Khoá lấy từ tên tài khoản nên cách mã hoá này không giữ kín được gì: hãy coi hai trường là dữ liệu cá nhân. Nhật ký của giả lập che cả hai.

App trả lời HTTP 200 với JSON có `status` thì giả lập coi là đã nhận. Câu trả lời hiện ở **App của bạn nhận được**.

## Hành động

| Hành động `POST /_sim/trip/<tên>` | Thân                                                            |
| --------------------------------- | --------------------------------------------------------------- |
| `book`                            | `{"profileId", "roomTypeCode"?, "nights"?, "rooms"?, "adults"?, "remark"?}` |
| `change`                          | `{"reservationId", "hard"?, "nights"?, "remark"?}`               |
| `cancel`                          | `{"reservationId", "penalty"?, "outsidePolicy"?}`                |
| `repeat`                          | `{"reservationId"}`                                              |
| `messages`                        | `{"profileId", "text"?, "reservationId"?}`                       |
| `close-chat`                      | `{"chatGroupId"}`                                                |

## Giả định

Tài liệu của Trip.com không nói những điểm sau, giả lập tự chọn:

- Số điện thoại và email của khách được đọc theo UTF-8 trước khi mã hoá.
- `Authorization` viết hex thường, không có tiền tố.
- Cách Trip.com xưng danh với app không được mô tả; vì vậy có `callbackAuth`. Không có chữ ký.
- Thời hạn chờ, lịch gửi lại (1, 5, 15 phút) và mã HTTP.
- Cuộc trò chuyện do khách sạn mở hết hạn sau 24 giờ; hạn mở chat tính 18:00 giờ Việt Nam ngày thứ ba sau khi trả phòng.

## Chưa có

- Câu trả lời của app cho đặt, đổi, huỷ phòng được ghi vào đặt phòng (trạng thái, `supplierReservationId`, `hotelConfirmationNo`); `reservationInfoNotify` sửa lại về sau.
- Khách gửi ảnh, luồng `OnHold` và `Commit`.
- Tin khách sạn tự gõ trong eBooking: các trang đã đọc không nói app được báo, nên ô soạn tin trên Preview để mờ.
- Đánh giá của khách: API này không có lời gọi đọc hay trả lời.
- Không có lời gọi liệt kê đặt phòng hay tin nhắn: tài liệu không có.
- Nội dung, giá, tồn phòng, khuyến mãi, hợp đồng và các API XML.
