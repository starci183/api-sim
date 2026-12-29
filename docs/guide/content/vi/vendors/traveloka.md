# Traveloka

Giả lập phần kết nối khách sạn của Traveloka ("Traveloka Connect"), XML OpenTravel: app đẩy tồn phòng, Traveloka gửi đặt phòng, đổi, huỷ và hỏi còn phòng. Khách sạn mẫu `SIM-H1` mang tên cửa hàng, có phòng `501` (giá `9001`) và `502` (giá `9002`).

Địa chỉ trên máy: `http://127.0.0.1:4925`. Công khai: `https://traveloka.api-sim.starci.org`.

Đối tác thật phải gửi đơn, được Traveloka duyệt, ký NDA rồi mới được cấp tài khoản thử.

## Cài đặt

Mở **Traveloka** trên menu, tab **Cấu hình**. **Địa chỉ webhook** là nơi app nhận đặt phòng.

| Khoá                         | Ý nghĩa                                                             |
| ---------------------------- | ------------------------------------------------------------------- |
| `username`, `password`       | Basic mà app gửi; quyết định lời gọi thuộc cửa hàng nào             |
| `providerId`                 | `{provider}` trong đường dẫn                                        |
| `appUsername`, `appPassword` | Basic mà Traveloka gửi cho app; để trống tên thì không gửi          |
| `availabilityUrl`            | Địa chỉ riêng cho câu hỏi còn phòng; để trống thì dùng địa chỉ webhook |

## App gọi giả lập

`POST` XML, `Authorization: Basic`, dưới `/accom/v1/xml/opentravel/{provider}/`.

| Đường dẫn                                    | Gốc                      | Việc làm                        |
| -------------------------------------------- | ------------------------ | ------------------------------- |
| `ari/:ping`                                  | `OTA_PingRQ`             | Thử kết nối                     |
| `ari/accom-rooms/:get`                       | `OTA_HotelAvailRQ`       | Phòng và gói giá của khách sạn  |
| `ari/accom-availability-restrictions/:push`  | `OTA_HotelAvailNotifRQ`  | Đẩy số phòng còn, đóng bán      |

Lỗi nằm trong `<Errors>` với `Type` và `Code` (`13/15`, `13/135`, `13/249`, `13/320`, `13/321`, `13/392`, `13/402`, `13/404`, `4/175`, `12/448`), HTTP 200; sai tài khoản thì 401. Một lời đẩy có một dòng sai thì không dòng nào được lưu. Sau khi đẩy, khách không đặt được đêm đã đóng hoặc nhiều phòng hơn số còn. `RestrictionStatus` phải có đủ `Restriction` (`Master`, `Arrival` hoặc `Departure`) và `Status` (`Open` hoặc `Close`), thiếu thì lần đẩy bị từ chối với `13/320`.

## Giả lập gọi app

`OTA_HotelResNotifRQ` với `ResStatus` `Commit`, `Modify`, `Cancel`, và `OTA_HotelAvailRQ` khi khách xem phòng. App trả lời HTTP 200 với XML có `Success` hoặc `Errors`; giả lập ghi vào đặt phòng việc app nhận hay từ chối, mã lỗi và mã đặt phòng của app.

## Hành động

| Hành động `POST /_sim/traveloka/<tên>` | Thân                                                            |
| -------------------------------------- | --------------------------------------------------------------- |
| `book`, `check-availability`           | `{"profileId", "roomTypeCode"?, "nights"?, "rooms"?, "adults"?, "request"?}` |
| `change`                               | `{"bookingId", "nights"?, "request"?}`                           |
| `cancel`, `repeat`                     | `{"bookingId"}`                                                  |

## Giả định

- Phương thức `POST`; mã HTTP (200 kèm `Errors`, 401 khi sai Basic).
- Cách Traveloka xưng danh với app không được mô tả: gửi Basic nếu có đặt, không có chữ ký.
- Thời hạn chờ và lịch gửi lại (1, 5 phút).
- Cách lồng phần tử của câu hỏi còn phòng; XML trần, không bọc SOAP.
- Giá trị `Restriction` `Arrival` và `Master`.

## Chưa có

- Traveloka không có tin nhắn hay đánh giá, và không có lời gọi liệt kê đặt phòng.
- Đẩy giá, đẩy nội dung, báo thanh toán và thẻ.
- Chế độ đặt đồng bộ (hỏi còn phòng rồi tự gửi đặt phòng theo câu trả lời): hai việc đang là hai hành động riêng.
- Thông báo giả lập gửi sang app không ghi namespace OpenTravel (`xmlns`); câu trả lời thì gửi lại đúng namespace mà app đã gửi.
