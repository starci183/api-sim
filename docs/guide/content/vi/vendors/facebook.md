# Meta (Facebook, Instagram)

Giả lập Graph API cho Facebook Login, Page, Messenger, Instagram và lead form. Có một Page mẫu `100900000000001`, tài khoản Instagram `17840000000000001` và lead form `200900000000001`.

Địa chỉ trên máy: `http://127.0.0.1:4912`. Công khai: `https://meta.api-sim.starci.org`.

Mỗi [cửa hàng](../shops.md) thêm vào có khoá, địa chỉ webhook và dữ liệu riêng ở đây; thêm `?shop=<id>` vào các lời gọi `/_sim` bên dưới.

## Cài đặt

Mở **Facebook & Instagram** trên menu, chọn tab **Cấu hình**, sửa rồi bấm **Lưu cấu hình**. Địa chỉ nhận webhook nằm ở ô **Địa chỉ webhook**; để trống thì không gửi gì.

| Khoá                 | Trên màn hình                         | Mặc định          | Ý nghĩa                                                              |
| -------------------- | ------------------------------------- | ----------------- | -------------------------------------------------------------------- |
| `appId`              | **App ID**                            | `900000000000001` | Id ứng dụng                                                          |
| `appSecret`          | **App Secret**                        | sinh sẵn          | Đổi mã lấy token và ký webhook                                       |
| `verifyToken`        | **Verify Token**                      | sinh sẵn          | Gửi trong lời xác minh webhook                                       |
| `pageToken`          | **Token của Trang**                   | sinh sẵn          | Page token mẫu có mọi quyền, dùng khi chưa muốn làm đăng nhập        |
| `instagramCommentId` | **Tên trường mã bình luận Instagram** | `id`              | `id` hoặc `comment_id`: tên trường trong webhook bình luận Instagram |

## Đăng nhập và cấp quyền

1. Ứng dụng mở `GET /v23.0/dialog/oauth?client_id&redirect_uri&state&scope`. Giả lập chuyển đến `<web>/meta/login?request=<id>`.
2. Trên trang đó, chọn người đóng vai, Trang và quyền, rồi bấm **Cho phép** (hoặc **Từ chối**). Trình duyệt về `redirect_uri` kèm `code` (sống 10 phút). Trang này cần bạn đã đăng nhập api-sim. Script thì dùng hành động `sign-in`; kết quả có `redirectTo`.
3. `GET /v23.0/oauth/access_token?client_id&client_secret&redirect_uri&code` trả user token (1 giờ); `grant_type=fb_exchange_token` đổi lấy token 60 ngày.
4. `GET /v23.0/me/accounts` trả Page token.

Phần đầu `/vNN.N` là tuỳ chọn. Token đặt ở header `Authorization: Bearer` hoặc `OAuth`, hoặc tham số `access_token`.

Quyền: `pages_show_list`, `pages_messaging`, `pages_read_engagement`, `pages_read_user_content`, `pages_manage_posts`, `pages_manage_engagement`, `pages_manage_metadata`, `instagram_basic`, `instagram_manage_messages`, `instagram_manage_comments`, `instagram_content_publish`, `leads_retrieval`.

## Endpoint

| Phương thức và đường dẫn                                                                          | Việc làm                                                                  |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `GET /dialog/oauth`                                                                               | Bắt đầu đăng nhập                                                         |
| `GET /oauth/access_token`, `GET /debug_token`                                                     | Đổi mã, gia hạn, xem token                                                |
| `GET /me`, `GET /me/accounts`                                                                     | Người dùng và Page                                                        |
| `POST /` (`batch`, tối đa 50)                                                                     | Gộp nhiều lời gọi                                                         |
| `GET /{page}`, `POST /{page}/messages`                                                            | Page; gửi tin (cả trả lời riêng từ bình luận, `HUMAN_AGENT` trong 7 ngày) |
| `GET /{page}/conversations`                                                                       | Hội thoại (`platform=instagram`, `user_id`)                               |
| `GET /{page}/feed`, `published_posts`, `scheduled_posts`; `POST /{page}/feed`, `photos`, `videos` | Đọc và đăng bài                                                           |
| `GET/POST/DELETE /{page}/subscribed_apps`                                                         | Đăng ký trường webhook                                                    |
| `GET /{page}/leadgen_forms`, `GET /{form}`, `GET /{form}/leads`, `GET /{lead}`                    | Lead form                                                                 |
| `GET /{ig}`, `GET/POST /{ig}/media`, `POST /{ig}/media_publish`, `GET /{container}`               | Instagram                                                                 |
| `GET/POST/DELETE /{post}`, `/{post}/comments`, `/{comment}`, `/{comment}/replies`                 | Bài và bình luận                                                          |
| `GET /{conversation}`, `GET /{psid}`                                                              | Một hội thoại, một người                                                  |
| `GET /_media/:file`                                                                               | Ảnh đã gửi                                                                |

## Sự kiện webhook

| Sự kiện                               | Khi nào                                        |
| ------------------------------------- | ---------------------------------------------- |
| `messages`, `message_echoes`          | Khách nhắn; Page nhắn                          |
| `message_deliveries`, `message_reads` | Đã giao; đã đọc                                |
| `feed`                                | Bài và bình luận của Page                      |
| `comments`                            | Bình luận Instagram mới (sửa, ẩn và xoá không báo) |
| `leadgen`                             | Lead mới                                       |

Trước khi có webhook, ứng dụng phải đăng ký trường: giả lập nhận mọi trường của Trang mà tài liệu `subscribed_apps` của Meta liệt kê (`feed`, `messages`, `messaging_referrals`, `leadgen`, …) và `comments`. Chưa đăng ký thì **không gửi gì**. Khi đăng ký mà đã đặt webhook, giả lập gọi `GET` xác minh (`hub.mode=subscribe`, `hub.verify_token`, `hub.challenge`); ứng dụng phải trả lại `hub.challenge`. Thân: `{"object": "page"|"instagram", "entry": [...]}`.

## Hành động

Mở **Facebook & Instagram** trên menu, tab **Làm thử**: chọn việc, điền biểu mẫu rồi bấm nút mang tên việc đó. Việc nào do một người làm thì tên người đang đóng vai hiện ở trên biểu mẫu, bấm **Đổi** để đổi người. Bên phải là **App của bạn nhận được** ([cách đọc](../index.md#trên-web)). Script thì dùng API:

| Nút trên màn hình                    | Hành động `POST /_sim/meta/<tên>`  | Thân                                                                  | Việc làm                                                           |
| ------------------------------------ | ---------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------ |
| **Khách nhắn tin**                   | `messages`                         | `{"profileId", "text", "platform"?, "image"?, "picture"?, "pageId"?, "quickReply"?}` | Khách nhắn tin (`picture`: ảnh JPEG/PNG tối đa 1 MB dạng data URL) |
| **Đã đọc tin**, **Chặn Trang**       | `read`, `block`                    | `{"conversationId", "blocked"?}`                                      | Khách đọc; khách chặn                                              |
| **Khách bình luận**                  | `comments`                         | `{"postId", "profileId", "message", "parentId"?}`                     | Khách bình luận                                                    |
| **Sửa bình luận**, **Xoá bình luận** | `comments-edit`, `comments-delete` | `{"commentId", "message"?}`                                           | Sửa, xoá bình luận                                                 |
| **Trang trả lời bình luận**, **Trang ẩn bình luận** | `comments-reply`, `comments-hide` | `{"commentId", "message"}`, `{"commentId", "hidden"?}` | Chủ Trang trả lời, ẩn hoặc bỏ ẩn; app nhận `feed` với `verb` là `add`, `hide`, `unhide` |
| **Khách thích bài** | `likes` | `{"profileId", "postId"}` | Thích bài, hoặc bỏ thích |
| **Trang đăng bài**                   | `posts`                            | `{"message", "platform"?, "image"?, "picture"?, "pageId"?}`                       | Đăng bài                                                           |
| **Gửi biểu mẫu**                     | `leads`                            | `{"profileId", "formId"?}`                                            | Khách gửi lead                                                     |
| **Cấp quyền app**                    | `sign-in`                          | `{"requestId", "allow", "profileId"?, "pageIds"?, "scopes"?}`         | Đồng ý hoặc từ chối đăng nhập                                      |
| **Xác minh webhook**                 | `verify`                           | `{}`                                                                  | Gọi xác minh webhook                                               |

## Nút trả lời nhanh, đang gõ và đã xem

Tin của Trang có thể mang `message.quick_replies` (nút chữ, tối đa 13; tiêu đề bị cắt ở 20 ký tự). Khách thấy các nút dưới tin cuối; bấm một nút thì tiêu đề được gửi thành tin nhắn và webhook mang `message.quick_reply.payload`. `sender_action` `typing_on` hiện ba chấm đang gõ tối đa 20 giây, `typing_off` tắt, `mark_seen` hiện tin của khách là đã xem. Việc coi một câu trả lời của Trang là đã xem là giả định của máy giả lập.

Lượt thích một bài của Trang gửi sự kiện `feed` với `item: "reaction"`, `reaction_type: "like"` và `verb: "add"` hoặc `"remove"`; Instagram không báo.

## Gửi ảnh thật

Khách có thể gửi ảnh của bạn: trường `picture` là data URL của ảnh JPEG hoặc PNG, tối đa 1 MB. Phải đặt kèm `image: true`. Bỏ `picture` thì giả lập dùng ảnh mẫu. Trên màn hình: chọn **Khách nhắn tin**, bật **Gửi kèm ảnh mẫu**, rồi **Chọn ảnh** ở mục **Ảnh của bạn**. Ứng dụng phải đăng ký trường `messages` trước.

```sh
(printf '{"profileId":"p-an","image":true,"picture":"data:image/jpeg;base64,'; base64 < photo.jpg | tr -d '\n'; printf '"}') \
  | curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/meta/messages \
    -H 'content-type: application/json' -d @-
```

Webhook chỉ mang **URL** của ảnh, không mang byte:

```json
{
  "object": "page",
  "entry": [
    {
      "id": "100900000000001",
      "time": 1800000000000,
      "messaging": [
        {
          "sender": { "id": "<PSID>" },
          "recipient": { "id": "100900000000001" },
          "timestamp": 1800000000000,
          "message": {
            "mid": "m_...",
            "attachments": [{ "type": "image", "payload": { "url": "http://127.0.0.1:4912/_media/<name>.jpg" } }]
          }
        }
      ]
    }
  ]
}
```

Ứng dụng nên làm:

1. Kiểm chữ ký `x-hub-signature-256` trên thân thô ([cách ký](../webhooks.md#cách-ký)).
2. Trả 200 ngay.
3. Sau đó mới tải ảnh bằng `GET` vào URL. URL này không cần token. Giả lập chỉ giữ các ảnh mới nhất, nên hãy tải sớm.

URL dùng `SIM_PUBLIC_HOST` (mặc định `127.0.0.1`). Ứng dụng chạy trong container khác có thể không với tới địa chỉ này.

## Ví dụ từ token đến webhook

Các lời gọi `/_sim` cần `$TOKEN`: xem [đăng nhập từ script](../control-api.md#đăng-nhập-từ-script). Endpoint của hãng chỉ dùng token của hãng.

Đặt địa chỉ webhook của ứng dụng bạn trước (ở đây là cổng 3000; với Docker dùng `host.docker.internal`).

```sh
# 1. webhook
curl -H "Authorization: Bearer $TOKEN" -X PUT http://127.0.0.1:4901/_sim/app/meta -H 'content-type: application/json' \
  -d '{"webhookUrl":"http://127.0.0.1:3000/webhooks/meta"}'

# 2. appId, appSecret, verifyToken, pageToken: settings.values
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/meta

# 3. ứng dụng đăng ký trường messages (webhook của bạn phải trả lại hub.challenge)
curl -X POST "http://127.0.0.1:4912/v23.0/100900000000001/subscribed_apps?subscribed_fields=messages" \
  -H 'Authorization: Bearer <pageToken>'

# 4. khách nhắn: giả lập gửi webhook
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/meta/messages -H 'content-type: application/json' \
  -d '{"profileId":"p-an","text":"Xin chao"}'

# 5. lấy PSID rồi trả lời
curl "http://127.0.0.1:4912/v23.0/100900000000001/conversations?fields=participants" \
  -H 'Authorization: Bearer <pageToken>'
curl -X POST http://127.0.0.1:4912/v23.0/100900000000001/messages \
  -H 'Authorization: Bearer <pageToken>' -H 'content-type: application/json' \
  -d '{"recipient":{"id":"<PSID>"},"message":{"text":"Chao ban"}}'
```

## Giới hạn đã biết

- Lịch gửi lại và các mã HTTP của lỗi là **suy đoán**. Giới hạn tốc độ (10000 mỗi ứng dụng, 4800 mỗi Page, 600 lần gửi mỗi giờ) là số bịa.
- Video Instagram ở trạng thái `IN_PROGRESS` 30 giây (số bịa).
- Không tự huỷ đăng ký khi webhook lỗi nhiều lần; không gửi chữ ký SHA-1.
