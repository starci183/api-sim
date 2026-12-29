# Google

Giả lập đăng nhập OAuth/OpenID, Calendar, Drive và Sheets của Google. Lịch chính của một hồ sơ có id là email của hồ sơ (cũng dùng được `primary`). Dữ liệu mẫu: hai sự kiện và ba tệp của `an@example.test`, trong đó có bảng tính `1Pbookings` (tab `Lịch hẹn`).

Địa chỉ trên máy: `http://127.0.0.1:4913`. Công khai: `https://google.api-sim.starci.org`.

Mỗi [cửa hàng](../shops.md) thêm vào có khoá, địa chỉ webhook và dữ liệu riêng ở đây; thêm `?shop=<id>` vào các lời gọi `/_sim` bên dưới.

## Cài đặt

Mở **Google** trên menu, chọn tab **Cấu hình**, sửa rồi bấm **Lưu cấu hình**. Ô **Địa chỉ webhook** không dùng cho Google: thông báo đi đến địa chỉ app đưa khi tạo kênh watch.

| Khoá           | Trên màn hình     | Mặc định | Ý nghĩa                    |
| -------------- | ----------------- | -------- | -------------------------- |
| `clientId`     | **Client ID**     | sinh sẵn | Id ứng dụng (`sim_gc_...`) |
| `clientSecret` | **Client Secret** | sinh sẵn | Bí mật (`sim_gs_...`)      |

## Đăng nhập và cấp quyền

`GET /o/oauth2/v2/auth` (`client_id`, `redirect_uri`, `response_type=code`, `scope`, `state`, `access_type=offline`, `code_challenge` S256, `nonce`) chuyển đến `<web>/google/consent?request=<id>`. Trên trang đó, chọn người đóng vai và quyền, rồi bấm **Cho phép** hoặc **Từ chối** (cần đã đăng nhập api-sim); script thì dùng hành động `sign-in`. `POST /token` đổi mã lấy `access_token` (3599 giây); `refresh_token` chỉ có khi `access_type=offline`, `id_token` khi có scope `openid`. `POST /revoke` thu hồi.

## Endpoint

| Phương thức và đường dẫn                                                                                                        | Việc làm                      |
| ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `GET /o/oauth2/v2/auth`, `POST /token`, `POST /revoke`                                                                          | OAuth                         |
| `GET /oauth2/v3/tokeninfo`, `/tokeninfo`, `/oauth2/v3/userinfo`, `/v1/userinfo`                                                 | Thông tin token và người dùng |
| `GET /calendar/v3/users/me/calendarList`                                                                                        | Danh sách lịch                |
| `GET, POST /calendar/v3/calendars/:calendarId/events`                                                                           | Liệt kê, tạo sự kiện          |
| `GET, PATCH, PUT, DELETE .../events/:eventId`                                                                                   | Một sự kiện                   |
| `POST .../events/watch`, `POST /calendar/v3/channels/stop`                                                                      | Tạo và dừng kênh watch        |
| `POST /calendar/v3/freeBusy`                                                                                                    | Giờ bận                       |
| `GET /drive/v3/about` (`fields` bắt buộc / required)                                                                            | Thông tin Drive               |
| `GET, POST /drive/v3/files`, `POST /upload/drive/v3/files`                                                                      | Liệt kê, tạo, tải lên         |
| `GET, PATCH, DELETE /drive/v3/files/:fileId`, `GET .../export`, `PATCH /upload/drive/v3/files/:fileId`                          | Một tệp                       |
| `GET /drive/v3/changes`, `/changes/startPageToken`, `POST /drive/v3/changes/watch`, `/drive/v3/channels/stop`                   | Theo dõi thay đổi             |
| `GET /v4/spreadsheets/:spreadsheetId`, `GET .../values:batchGet`, `GET, PUT .../values/:range`, `POST .../values/:range:append` | Sheets                        |

## Sự kiện webhook

| Sự kiện            | Khi nào                |
| ------------------ | ---------------------- |
| `sync`             | Ngay sau khi tạo kênh  |
| `exists`, `change` | Lịch hoặc tệp thay đổi |

Google không gửi thân. Thông báo có các header `x-goog-channel-id`, `x-goog-channel-token`, `x-goog-channel-expiration`, `x-goog-resource-id`, `x-goog-resource-uri`, `x-goog-resource-state`, `x-goog-message-number` và đi đến `address` của kênh watch.

## Hành động

Mở **Google** trên menu, tab **Làm thử**: chọn việc, điền biểu mẫu rồi bấm nút mang tên việc đó. Việc nào do một người làm thì tên người đang đóng vai hiện ở trên biểu mẫu, bấm **Đổi** để đổi người. Bên phải là **App của bạn nhận được** ([cách đọc](../index.md#trên-web)). Script thì dùng API:

| Nút trên màn hình        | Hành động `POST /_sim/google/<tên>` | Thân                                                       | Việc làm                            |
| ------------------------ | ----------------------------------- | ---------------------------------------------------------- | ----------------------------------- |
| **Cấp quyền app**        | `sign-in`                           | `{"requestId", "allow", "profileId"?, "scopes"?}`          | Đồng ý đăng nhập                    |
| **Đặt lịch hẹn**         | `events`                            | `{"calendarId", "eventId"?, "summary"?, "start"?, "end"?}` | Tạo hoặc sửa sự kiện như người dùng |
| **Huỷ lịch hẹn**         | `events-delete`                     | `{"calendarId", "eventId"}`                                | Huỷ sự kiện                         |
| **Sửa trang tính**       | `cells`                             | `{"spreadsheetId", "tab", "row", "column", "value"}`       | Gõ vào ô                            |
| **Tạo tệp**, **Xoá tệp** | `files`, `files-delete`             | `{"profileId", "name", "text"}` / `{"fileId"}`             | Thêm, xoá tệp                       |

## Ví dụ từ token đến webhook

Các lời gọi `/_sim` cần `$TOKEN`: xem [đăng nhập từ script](../control-api.md#đăng-nhập-từ-script). Endpoint của hãng chỉ dùng token của hãng.

Đặt địa chỉ webhook của ứng dụng bạn trước (ở đây là cổng 3000; với Docker dùng `host.docker.internal`).

```sh
# 2. clientId, clientSecret: settings.values
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/google

# 3. mở trang đăng nhập (đọc request=... trong header Location)
curl -i "http://127.0.0.1:4913/o/oauth2/v2/auth?client_id=<clientId>&redirect_uri=http://127.0.0.1:3000/callback&response_type=code&scope=https://www.googleapis.com/auth/calendar&access_type=offline&state=s1"

# 4. người dùng đồng ý; lấy code trong redirectTo
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/google/sign-in -H 'content-type: application/json' \
  -d '{"requestId":"<request>","allow":true,"profileId":"p-an"}'

# 5. đổi code lấy token
curl -X POST http://127.0.0.1:4913/token -d grant_type=authorization_code -d code=<code> \
  -d client_id=<clientId> -d client_secret=<clientSecret> \
  --data-urlencode redirect_uri=http://127.0.0.1:3000/callback

# 6. tạo kênh watch: giả lập gửi ngay một thông báo sync
curl -X POST http://127.0.0.1:4913/calendar/v3/calendars/primary/events/watch \
  -H 'Authorization: Bearer <access_token>' -H 'content-type: application/json' \
  -d '{"id":"watch-1","type":"web_hook","address":"http://127.0.0.1:3000/webhooks/google","token":"my-token"}'

# 7. người dùng tạo sự kiện: thông báo exists
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/google/events -H 'content-type: application/json' \
  -d '{"calendarId":"an@example.test","summary":"Hen thu","start":"2030-01-05T09:00:00+07:00","end":"2030-01-05T10:00:00+07:00"}'
```

## Giới hạn đã biết

- Địa chỉ `http://` vẫn được nhận cho kênh watch, dù Google thật chỉ nhận HTTPS.
- Thời hạn mã, token đồng bộ, lịch gửi lại và cách xử lý múi giờ là **suy đoán**.
- Không giả lập tải lên nối tiếp (resumable). Bảng tính chỉ export dạng chữ.
- Truy vấn `q` của Drive không hỗ trợ `or`, `not` và ngoặc. Có `fields` thì mọi trường đều được trả.
- Vùng ghi ngược (`B2:A1`) đọc ra rỗng; tài liệu không nói Google xử lý thế nào.
- `drive.file` chỉ chạm được tệp do ứng dụng tạo: không có hộp chọn tệp, nên người dùng không trao thêm tệp hay thư mục khác được.
- Bỏ thư mục vào thùng rác không kéo theo nội dung bên trong (xoá hẳn thì có xoá).
- Câu trả lời cho kênh watch đã hết hạn ngay khi tạo, và cho `channels/stop` sai thân, là **suy đoán**.
