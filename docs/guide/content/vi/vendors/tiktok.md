# TikTok

Giả lập Login Kit, Display API và Content Posting API của TikTok. Tài khoản mẫu gắn với hồ sơ `p-an` và `p-binh`.

Địa chỉ trên máy: `http://127.0.0.1:4914`. Công khai: `https://tiktok.api-sim.starci.org`.

Mỗi [cửa hàng](../shops.md) thêm vào có khoá, địa chỉ webhook và dữ liệu riêng ở đây; thêm `?shop=<id>` vào các lời gọi `/_sim` bên dưới. Muốn đăng nhập bằng tài khoản của cửa hàng đó, dùng `"profileId": "shop:<id>"`.

## Cài đặt

Mở **TikTok** trên menu, chọn tab **Cấu hình**, sửa rồi bấm **Lưu cấu hình**. Địa chỉ nhận webhook nằm ở ô **Địa chỉ webhook**; để trống thì không gửi gì.

| Khoá           | Trên màn hình            | Mặc định | Ý nghĩa                                  |
| -------------- | ------------------------ | -------- | ---------------------------------------- |
| `clientKey`    | **Client Key**           | sinh sẵn | Id ứng dụng (`sim_ck_...`)               |
| `clientSecret` | **Client Secret**        | sinh sẵn | Bí mật, cũng ký webhook (`sim_cs_...`)   |
| `audited`      | **App đã được duyệt**    | `false`  | Chưa duyệt thì chỉ đăng được `SELF_ONLY` |
| `autoFinish`   | **Tự hoàn tất bài đăng** | `true`   | Bài đăng tự xong sau 5 giây              |

## Đăng nhập và cấp quyền

`GET /v2/auth/authorize/` (`client_key`, `redirect_uri`, `scope` cách nhau bằng dấu phẩy, `response_type=code`, `state`, PKCE `S256` với challenge là SHA-256 dạng hex) chuyển đến `<web>/tiktok/authorize?request=<id>`. Trên trang đó, chọn người đóng vai và quyền, rồi bấm **Cho phép** hoặc **Từ chối** (cần đã đăng nhập api-sim); script thì dùng hành động `sign-in`. `POST /v2/oauth/token/` trả `access_token` (2 giờ) và `refresh_token` (180 ngày); làm mới thì cặp cũ hết hiệu lực. `POST /v2/oauth/revoke/` thu hồi.

Scope: `user.info.basic`, `user.info.profile`, `user.info.stats`, `video.list`, `video.publish`, `video.upload`.

## Endpoint

| Phương thức và đường dẫn                                                     | Việc làm                                          |
| ---------------------------------------------------------------------------- | ------------------------------------------------- |
| `GET /v2/auth/authorize/`, `POST /v2/oauth/token/`, `POST /v2/oauth/revoke/` | OAuth                                             |
| `GET /v2/user/info/?fields=`                                                 | Thông tin tài khoản                               |
| `POST /v2/video/list/?fields=`, `/v2/video/query/?fields=`                   | Video                                             |
| `POST /v2/post/publish/creator_info/query/`                                  | Được đăng gì                                      |
| `POST /v2/post/publish/video/init/`, `/inbox/video/init/`                    | Bắt đầu đăng (`PULL_FROM_URL` hoặc `FILE_UPLOAD`) |
| `PUT /upload/video/:id`                                                      | Tải từng phần (`content-range`)                   |
| `POST /v2/post/publish/status/fetch/`                                        | Trạng thái                                        |

## Sự kiện webhook

| Sự kiện                   | Khi nào              |
| ------------------------- | -------------------- |
| `video.publish.completed` | Đăng xong            |
| `video.upload.failed`     | Đăng lỗi             |
| `authorization.removed`   | Người dùng thu quyền |

Thân: `{"client_key", "event", "create_time", "user_openid", "content"}`; `content` là chuỗi JSON. `share_id` bằng `publish_id` (**suy đoán**).

## Hành động

Mở **TikTok** trên menu, tab **Làm thử**: chọn việc, điền biểu mẫu rồi bấm nút mang tên việc đó. Việc nào do một người làm thì tên người đang đóng vai hiện ở trên biểu mẫu, bấm **Đổi** để đổi người. Bên phải là **App của bạn nhận được** ([cách đọc](../index.md#trên-web)). Script thì dùng API:

| Nút trên màn hình | Hành động `POST /_sim/tiktok/<tên>` | Thân                                              | Việc làm                               |
| ----------------- | ----------------------------------- | ------------------------------------------------- | -------------------------------------- |
| **Cấp quyền app** | `sign-in`                           | `{"requestId", "allow", "profileId"?, "scopes"?}` | Đồng ý đăng nhập                       |
| **Xong bài đăng** | `publish-finish`                    | `{"publishId", "failReason"?}`                    | Kết thúc bài đăng, thành công hoặc lỗi |
| **Rút quyền app** | `revoke`                            | `{"profileId"}`                                   | Người dùng thu quyền                   |

## Ví dụ từ token đến webhook

Các lời gọi `/_sim` cần `$TOKEN`: xem [đăng nhập từ script](../control-api.md#đăng-nhập-từ-script). Endpoint của hãng chỉ dùng token của hãng.

Đặt địa chỉ webhook của ứng dụng bạn trước (ở đây là cổng 3000; với Docker dùng `host.docker.internal`).

```sh
# 1. webhook
curl -H "Authorization: Bearer $TOKEN" -X PUT http://127.0.0.1:4901/_sim/app/tiktok -H 'content-type: application/json' \
  -d '{"webhookUrl":"http://127.0.0.1:3000/webhooks/tiktok"}'

# 2. clientKey, clientSecret: settings.values
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/tiktok

# 3. người dùng đăng nhập (đọc request=... trong header Location)
curl -i "http://127.0.0.1:4914/v2/auth/authorize/?client_key=<clientKey>&redirect_uri=http://127.0.0.1:3000/callback&response_type=code&scope=user.info.basic,video.publish&state=s1"
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/tiktok/sign-in -H 'content-type: application/json' \
  -d '{"requestId":"<request>","allow":true,"profileId":"p-an"}'

# 4. đổi code lấy token
curl -X POST http://127.0.0.1:4914/v2/oauth/token/ -d client_key=<clientKey> -d client_secret=<clientSecret> \
  -d grant_type=authorization_code -d code=<code> --data-urlencode redirect_uri=http://127.0.0.1:3000/callback

# 5. đăng video (app chưa duyệt nên SELF_ONLY); webhook video.publish.completed đến sau khoảng 5 giây
curl -X POST http://127.0.0.1:4914/v2/post/publish/video/init/ \
  -H 'Authorization: Bearer <access_token>' -H 'content-type: application/json' \
  -d '{"post_info":{"privacy_level":"SELF_ONLY","title":"Thu","brand_content_toggle":false,"brand_organic_toggle":false},"source_info":{"source":"PULL_FROM_URL","video_url":"https://example.test/video.mp4"}}'

# 6. hỏi trạng thái
curl -X POST http://127.0.0.1:4914/v2/post/publish/status/fetch/ \
  -H 'Authorization: Bearer <access_token>' -H 'content-type: application/json' \
  -d '{"publish_id":"<publish_id>"}'
```

## Giới hạn đã biết

- URL của `PULL_FROM_URL` không bao giờ được tải.
- Phần tải lên từ 5 MB đến 64 MB (**suy đoán**), lịch gửi lại và thời gian chờ cũng vậy.
- Không gửi `post.publish.failed`.
