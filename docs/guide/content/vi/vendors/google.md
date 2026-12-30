# Google

Giả lập đăng nhập OAuth/OpenID, Calendar, Drive, Sheets và đánh giá trên Trang doanh nghiệp (Google Business Profile) của Google. Lịch chính của một hồ sơ có id là email của hồ sơ (cũng dùng được `primary`). Dữ liệu mẫu: hai sự kiện và ba tệp của `an@example.test`, trong đó có bảng tính `1Pbookings` (tab `Lịch hẹn`), và một địa điểm kinh doanh có năm đánh giá.

Địa chỉ trên máy: `http://127.0.0.1:4913`. Công khai: `https://google.api-sim.starci.org`.

Mỗi [cửa hàng](../shops.md) thêm vào có khoá, địa chỉ webhook và dữ liệu riêng ở đây, nên những gì ứng dụng ghi vào lịch hay Drive của một người thì chỉ ứng dụng của cửa hàng đó thấy; thêm `?shop=<id>` vào các lời gọi `/_sim` bên dưới.

## Cài đặt

Mở **Google** trên menu, chọn tab **Cấu hình**, sửa rồi bấm **Lưu cấu hình**. Ô **Địa chỉ webhook** không dùng cho Google: thông báo đi đến địa chỉ app đưa khi tạo kênh watch.

| Khoá           | Trên màn hình     | Mặc định | Ý nghĩa                    |
| -------------- | ----------------- | -------- | -------------------------- |
| `clientId`     | **Client ID**     | sinh sẵn | Id ứng dụng (`sim_gc_...`) |
| `clientSecret` | **Client Secret** | sinh sẵn | Bí mật (`sim_gs_...`)      |

## Đăng nhập và cấp quyền

`GET /o/oauth2/v2/auth` (`client_id`, `redirect_uri`, `response_type=code`, `scope`, `state`, `access_type=offline`, `code_challenge` S256, `nonce`) chuyển đến `<web>/google/consent?request=<id>`. Trên trang đó, chọn người đóng vai và quyền, rồi bấm **Cho phép** hoặc **Từ chối** (cần đã đăng nhập api-sim); script thì dùng hành động `sign-in`. `POST /token` đổi mã lấy `access_token` (3599 giây); `refresh_token` chỉ có khi `access_type=offline`, `id_token` khi có scope `openid`. `POST /revoke` thu hồi.

## Endpoint

| Phương thức và đường dẫn                                                                                                        | Việc làm                        |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `GET /o/oauth2/v2/auth`, `POST /token`, `POST /revoke`                                                                          | OAuth                           |
| `GET /oauth2/v3/tokeninfo`, `/tokeninfo`, `/oauth2/v3/userinfo`, `/v1/userinfo`                                                 | Thông tin token và người dùng   |
| `GET /calendar/v3/users/me/calendarList`                                                                                        | Danh sách lịch                  |
| `GET, POST /calendar/v3/calendars/:calendarId/events`                                                                           | Liệt kê, tạo sự kiện            |
| `GET, PATCH, PUT, DELETE .../events/:eventId`                                                                                   | Một sự kiện                     |
| `POST .../events/watch`, `POST /calendar/v3/channels/stop`                                                                      | Tạo và dừng kênh watch          |
| `POST /calendar/v3/freeBusy`                                                                                                    | Giờ bận                         |
| `GET /drive/v3/about` (`fields` bắt buộc / required)                                                                            | Thông tin Drive                 |
| `GET, POST /drive/v3/files`, `POST /upload/drive/v3/files`                                                                      | Liệt kê, tạo, tải lên           |
| `GET, PATCH, DELETE /drive/v3/files/:fileId`, `GET .../export`, `PATCH /upload/drive/v3/files/:fileId`                          | Một tệp                         |
| `GET /drive/v3/changes`, `/changes/startPageToken`, `POST /drive/v3/changes/watch`, `/drive/v3/channels/stop`                   | Theo dõi thay đổi               |
| `GET /v4/spreadsheets/:spreadsheetId`, `GET .../values:batchGet`, `GET, PUT .../values/:range`, `POST .../values/:range:append` | Sheets                          |
| `GET /v1/accounts`                                                                                                              | Tài khoản Trang doanh nghiệp    |
| `GET /v1/accounts/:accountId/locations`, `GET /v1/locations/:locationId` (bắt buộc có `readMask`)                               | Địa điểm kinh doanh             |
| `GET /v4/accounts/:accountId/locations/:locationId/reviews`, `GET .../reviews/:reviewId`                                        | Đánh giá của một địa điểm       |
| `POST /v4/accounts/:accountId/locations:batchGetReviews`                                                                        | Đánh giá của tối đa 50 địa điểm |
| `PUT, DELETE .../reviews/:reviewId/reply`                                                                                       | Câu trả lời của chủ             |

## Đánh giá trên Trang doanh nghiệp

Google chia các lời gọi này ra ba tên miền, ở đây đều về cùng một địa chỉ giả lập: `mybusinessaccountmanagement.googleapis.com` (tài khoản), `mybusinessbusinessinformation.googleapis.com` (địa điểm) và `mybusiness.googleapis.com` (đánh giá, bản 4.9). Xin scope `https://www.googleapis.com/auth/business.manage` ngay trong lần đăng nhập với Calendar, Drive và Sheets. Scope cũ `plus.business.manage` chỉ mở các lời gọi về đánh giá.

1. `GET /v1/accounts` trả `accounts[].name` dạng `accounts/{a}`. Mỗi người có đúng một tài khoản cá nhân.
2. `GET /v1/accounts/{a}/locations?readMask=name,title` trả `locations[].name` dạng `locations/{l}`, không kèm tài khoản. Địa điểm mẫu thuộc `an@example.test`; hồ sơ khác nhận `{}`. Địa điểm của mỗi [cửa hàng](../shops.md) khác thuộc về người đăng nhập vào ứng dụng của cửa hàng đó. Tên, số điện thoại và địa chỉ lấy theo những gì cửa hàng hiện ở `places.google`.
3. `GET /v4/accounts/{a}/locations/{l}/reviews?pageSize=50&orderBy=updateTime desc` trả `reviews`, `averageRating`, `totalReviewCount`, và `nextPageToken` khi còn trang sau. Hai cách xếp còn lại là `rating` và `rating desc`.
4. `PUT /v4/accounts/{a}/locations/{l}/reviews/{reviewId}/reply` với `{"comment"}` ghi câu trả lời; gọi lần nữa thì thay câu cũ. Tối đa 4096 **byte** UTF-8, tức khoảng 1400 đến 4000 chữ cái tiếng Việt; dài hơn thì nhận 400, còn đánh giá đã bị khách xoá thì nhận 404.

Những điều ứng dụng có thể dựa vào khi đọc lại danh sách theo chu kỳ:

- Trường rỗng, bằng 0 hoặc false thì không có trong câu trả lời, đúng như Google: đánh giá chỉ chấm sao không có `comment`, chưa trả lời thì không có `reviewReply`, `isAnonymous` chỉ có khi là true (lúc đó không có `displayName`), và danh sách rỗng là `{}`.
- Khách đổi số sao hay lời thì `updateTime` thành lúc đó và đánh giá lên đầu lại; `reviewId`, `createTime` và câu trả lời giữ nguyên. Gửi lại đúng số sao và lời cũ thì không có gì đổi.
- **Câu trả lời của bạn không làm đổi `updateTime` của đánh giá**, chỉ đổi `reviewReply.updateTime`. Google không viết ra điều này; đây là **suy đoán** từ ví dụ trong [tài liệu đánh giá](https://developers.google.com/my-business/content/reviews-api), nơi câu trả lời đến sau mà giờ của đánh giá vẫn như cũ.
- Mã trang chỉ vào đánh giá cuối cùng bạn đã nhận. Đánh giá mới đến giữa hai trang không làm lặp hay sót cái nào: nó nằm trên cùng ở lần đọc kế tiếp từ trang đầu. Đánh giá bị sửa trước khi bạn đọc đến trang của nó cũng vậy.
- Tên miền tài khoản và tên miền địa điểm, mỗi bên nhận 300 lời gọi một phút, quá thì trả 429 `RESOURCE_EXHAUSTED` cho đến phút sau của [đồng hồ giả lập](../control-api.md). Trang giới hạn không nêu con số nào cho bản 4 của phần đánh giá, nên ở đây các lời gọi đó không bị giới hạn.
- Lỗi có dạng `{"error": {"code", "message", "status"}}`. Tài khoản hay địa điểm không thuộc về token của bạn nhận 403 `PERMISSION_DENIED`, dù nó có thật hay không; đánh giá không còn thì nhận 404 `NOT_FOUND`.
- Các [chế độ](../modes.md) cũng chạy ở đây: `error` với `after` vẫn ghi câu trả lời rồi mới báo 500, `expired` làm hỏng token.

Google **không gửi thông báo** nào ở đây. Thông báo thật đi qua Cloud Pub/Sub và chưa được giả lập, nên ứng dụng phải đọc lại danh sách.

Mỗi phần làm theo một trang chính thức, đọc ngày 30/12/2026:

| Phần                                                          | Trang                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tài khoản                                                     | [accounts.list](https://developers.google.com/my-business/reference/accountmanagement/rest/v1/accounts/list), [Account](https://developers.google.com/my-business/reference/accountmanagement/rest/v1/accounts)                                                                                                                                                                                              |
| Địa điểm, `readMask`                                          | [accounts.locations.list](https://developers.google.com/my-business/reference/businessinformation/rest/v1/accounts.locations/list), [locations.get](https://developers.google.com/my-business/reference/businessinformation/rest/v1/locations/get), [Location](https://developers.google.com/my-business/reference/businessinformation/rest/v1/accounts.locations), [field mask](https://google.aip.dev/161) |
| Trường của đánh giá và câu trả lời, chữ chỉ số sao, 4096 byte | [Review](https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews)                                                                                                                                                                                                                                                                                                             |
| Danh sách, cách xếp, cỡ trang, điểm trung bình, tổng số       | [reviews.list](https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews/list)                                                                                                                                                                                                                                                                                                  |
| Một đánh giá, 404 khi đã mất                                  | [reviews.get](https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews/get), [dữ liệu đánh giá](https://developers.google.com/my-business/content/review-data)                                                                                                                                                                                                                 |
| Nhiều địa điểm                                                | [batchGetReviews](https://developers.google.com/my-business/reference/rest/v4/accounts.locations/batchGetReviews)                                                                                                                                                                                                                                                                                            |
| Ghi và xoá câu trả lời                                        | [updateReply](https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews/updateReply), [deleteReply](https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews/deleteReply)                                                                                                                                                                         |
| Số lời gọi một phút, 429                                      | [giới hạn](https://developers.google.com/my-business/content/limits)                                                                                                                                                                                                                                                                                                                                         |
| Dạng của lỗi, 403 hay 404                                     | [AIP-193](https://google.aip.dev/193)                                                                                                                                                                                                                                                                                                                                                                        |
| Cỡ trang bằng 0, âm hoặc quá lớn; mã trang của danh sách khác | [AIP-158](https://google.aip.dev/158)                                                                                                                                                                                                                                                                                                                                                                        |
| Bỏ trường rỗng                                                | [ProtoJSON](https://protobuf.dev/programming-guides/json/)                                                                                                                                                                                                                                                                                                                                                   |

## Sự kiện webhook

| Sự kiện            | Khi nào                |
| ------------------ | ---------------------- |
| `sync`             | Ngay sau khi tạo kênh  |
| `exists`, `change` | Lịch hoặc tệp thay đổi |

Google không gửi thân. Thông báo có các header `x-goog-channel-id`, `x-goog-channel-token`, `x-goog-channel-expiration`, `x-goog-resource-id`, `x-goog-resource-uri`, `x-goog-resource-state`, `x-goog-message-number` và đi đến `address` của kênh watch.

## Hành động

Mở **Google** trên menu, tab **Làm thử**: chọn việc, điền biểu mẫu rồi bấm nút mang tên việc đó. Việc nào do một người làm thì tên người đang đóng vai hiện ở trên biểu mẫu, bấm **Đổi** để đổi người. Bên phải là **App của bạn nhận được** ([cách đọc](../index.md#trên-web)). Script thì dùng API:

| Nút trên màn hình        | Hành động `POST /_sim/google/<tên>` | Thân                                                       | Việc làm                                                             |
| ------------------------ | ----------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------- |
| **Cấp quyền app**        | `sign-in`                           | `{"requestId", "allow", "profileId"?, "scopes"?}`          | Đồng ý đăng nhập                                                     |
| **Đặt lịch hẹn**         | `events`                            | `{"calendarId", "eventId"?, "summary"?, "start"?, "end"?}` | Tạo hoặc sửa sự kiện như người dùng                                  |
| **Huỷ lịch hẹn**         | `events-delete`                     | `{"calendarId", "eventId"}`                                | Huỷ sự kiện                                                          |
| **Sửa trang tính**       | `cells`                             | `{"spreadsheetId", "tab", "row", "column", "value"}`       | Gõ vào ô                                                             |
| **Tạo tệp**, **Xoá tệp** | `files`, `files-delete`             | `{"profileId", "name", "text"}` / `{"fileId"}`             | Thêm, xoá tệp                                                        |
| **Viết đánh giá**        | `reviews`                           | `{"locationId", "profileId", "stars", "comment"?}`         | Đánh giá một địa điểm, hoặc thay đánh giá duy nhất người này có ở đó |
| **Xoá đánh giá**         | `reviews-delete`                    | `{"locationId", "profileId"}`                              | Xoá đánh giá cùng câu trả lời                                        |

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

## Ví dụ một đánh giá và câu trả lời

Đăng nhập là `p-an` như trên, với `scope=https://www.googleapis.com/auth/business.manage`.

```sh
# 1. tài khoản và địa điểm của người đó
curl -H 'Authorization: Bearer <access_token>' 'http://127.0.0.1:4913/v1/accounts?pageSize=20'
curl -H 'Authorization: Bearer <access_token>' 'http://127.0.0.1:4913/v1/accounts/<a>/locations?readMask=name,title&pageSize=100'

# 2. khách để lại một đánh giá xấu
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/google/reviews -H 'content-type: application/json' \
  -d '{"locationId":"10000000000000000001","profileId":"p-dung","stars":1,"comment":"Phục vụ chậm quá"}'

# 3. ứng dụng thấy nó ở đầu danh sách
curl -H 'Authorization: Bearer <access_token>' \
  'http://127.0.0.1:4913/v4/accounts/<a>/locations/10000000000000000001/reviews?pageSize=20&orderBy=updateTime%20desc'

# 4. rồi trả lời
curl -X PUT http://127.0.0.1:4913/v4/accounts/<a>/locations/10000000000000000001/reviews/<reviewId>/reply \
  -H 'Authorization: Bearer <access_token>' -H 'content-type: application/json' -d '{"comment":"Tiệm xin lỗi bạn."}'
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
- Về đánh giá, chỗ tài liệu của Google không nói thì đây là **giả định**: danh sách thiếu `pageSize` thì một trang có 50 (con số này chỉ được công bố cho lời gọi nhiều địa điểm), và lời gọi nhiều địa điểm cũng tối đa 50; xoá câu trả lời không có thì nhận 404; câu trả lời không có chữ, mã trang không đọc được và `readMask` có trường lạ thì nhận 400; `parentAccount` trả danh sách không có tài khoản nào; khách sửa đánh giá thì câu trả lời vẫn còn; cùng số sao thì cái mới đứng trước; khách ẩn danh thì không có `displayName`; và lời văn của thông báo lỗi, không kèm `details`.
- Câu trả lời được duyệt ngay (**giả định**: Google không công bố duyệt mất bao lâu): `reviewReplyState` trong danh sách luôn là `APPROVED`. Trường này không có khi đọc một đánh giá, đúng như tài liệu, và không có trong kết quả của `PUT`, theo tài liệu của API mới. Không bao giờ có `PENDING`, `REJECTED` và `policyViolation`.
- Không trả `profilePhotoUrl`, `reviewReplyUrl` và `reviewMediaItems`. Địa điểm nào cũng coi như đã xác minh.
- Địa điểm có `name`, `title`, `languageCode`, `phoneNumbers` và `storefrontAddress`; trường khác trong `readMask` được nhận nhưng không có trong câu trả lời. `filter` và `orderBy` trên địa điểm nhận 400.
- Chưa giả lập việc tạo, sửa địa điểm, bài đăng, ảnh, hỏi đáp, số liệu hiệu quả, và Reviews API mới (`businessprofilereviews.googleapis.com`).
