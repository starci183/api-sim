# Zalo

Giả lập Zalo Official Account và tin mẫu (template) của Zalo. OA mẫu `4000000000000000001` tên "Tiệm Mẫu". Hồ sơ `p-an` đã theo dõi OA và vừa nhắn.

Địa chỉ trên máy: `http://127.0.0.1:4915`. Công khai: `https://zalo.api-sim.starci.org`.

Mỗi [cửa hàng](../shops.md) thêm vào có khoá, địa chỉ webhook và dữ liệu riêng ở đây; thêm `?shop=<id>` vào các lời gọi `/_sim` bên dưới.

## Cài đặt

Mở **Zalo** trên menu, chọn tab **Cấu hình**, sửa rồi bấm **Lưu cấu hình**. Địa chỉ nhận webhook nằm ở ô **Địa chỉ webhook**; để trống thì không gửi gì.

| Khoá              | Trên màn hình          | Mặc định | Ý nghĩa                                      |
| ----------------- | ---------------------- | -------- | -------------------------------------------- |
| `appId`           | **App ID**             | sinh sẵn | Id ứng dụng (`sim_za_...`)                   |
| `appSecret`       | **Secret Key của app** | sinh sẵn | Gửi trong header `secret_key` (`sim_zs_...`) |
| `oaSecretKey`     | **OA Secret Key**      | sinh sẵn | Ký webhook (`sim_zk_...`)                    |
| `signaturePrefix` | **Tiền tố chữ ký**     | `true`   | Có `mac=` trước chữ ký                       |
| `listSharesMessageId` | **Mã tin trùng với webhook** | `true` | `message_id` khi đọc lại tin trùng `msg_id` của webhook |
| `listTooFast` | **Báo đọc tin quá nhanh** | `false` | Hai lời gọi đọc tin trả lỗi `-32` |

## Đăng nhập và cấp quyền

`GET /v4/oa/permission` (`app_id`, `redirect_uri`, `state`, `code_challenge`) chuyển đến `<web>/zalo/permission?request=<id>`. Trên trang đó bấm **Cho phép** hoặc **Từ chối** (cần đã đăng nhập api-sim); script thì dùng hành động `sign-in`. Chuyển về có `code`, `oa_id`, `state`. `POST /v4/oa/access_token` (header `secret_key`) đổi mã hoặc `refresh_token` lấy `access_token` (`expires_in` `90000`). Mỗi `refresh_token` chỉ dùng một lần, sống 3 tháng. API gửi token ở header `access_token`.

## Endpoint

| Phương thức và đường dẫn                                                                                | Việc làm                                 |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `GET /v4/oa/permission`, `POST /v4/oa/access_token`                                                     | OAuth                                    |
| `GET /v2.0/oa/getoa`                                                                                    | Thông tin OA                             |
| `GET /v3.0/oa/user/detail`, `GET /v3.0/oa/user/getlist`, `GET /v2.0/oa/getfollowers`                    | Người theo dõi (tham số `data` là JSON)  |
| `POST /v3.0/oa/message/cs`                                                                              | Gửi tin tư vấn                           |
| `GET /v2.0/oa/listrecentchat`, `GET /v2.0/oa/conversation` | Đọc lại tin gần đây: mọi khách, hoặc một khách |
| `POST /v2.0/oa/upload/image`, `/file`                                                                   | Tải ảnh (1 MB) và tệp (5 MB)             |
| `GET /files/:fileId`                                                                                    | Tệp đã tải                               |
| `POST /message/template`, `GET /message/status`, `/message/quota`, `/template/all`, `/template/info/v2` | Tin mẫu (máy `business.openapi.zalo.me`) |

## Sự kiện webhook

| Sự kiện                 | Khi nào               |
| ----------------------- | --------------------- |
| `user_send_<kind>`      | Khách nhắn            |
| `oa_send_<kind>`        | OA nhắn               |
| `user_seen_message`     | Khách đọc             |
| `user_submit_info` | Khách gửi thông tin OA xin |
| `follow`, `unfollow`    | Theo dõi, bỏ theo dõi |
| `user_received_message` | Tin mẫu đã đến        |

Thân có `app_id`, `user_id_by_app`, `sender`, `recipient`, `message`, `event_name`, `timestamp`. Tin mẫu có sẵn: `500001` (`customer_name`, `date`, `code`), `500002` (`customer_name`, `amount`); `500003` đang chờ duyệt.

`user_seen_message` chỉ đi khi khách xem tin **app của bạn** đã gửi, mỗi tin một lần, kèm `message.msg_ids`. Ở tab **Preview**, tin được xem ngay khi nó hiện trên điện thoại của người đang đóng vai. Muốn thử lúc khách chưa xem, mở **Việc khác** và tắt **Báo đã xem khi khách mở cuộc trò chuyện**.

## Tin có nút và tin xin thông tin

`POST /v3.0/oa/message/cs` nhận thêm hai loại tin:

- **Tin có nút**: `message.text` cùng `attachment.payload.buttons`, tối đa 5 nút. `oa.query.show` và `oa.query.hide` gửi `payload` về app như một tin `user_send_text` khi khách bấm; loại `hide` không hiện trong cuộc trò chuyện. `oa.open.url`, `oa.open.phone`, `oa.open.sms` mở thứ khác trên máy khách và không gửi webhook nào.
- **Tin xin thông tin**: `template_type` là `request_user_info`, một phần tử có `title`, `subtitle`, `image_url`. Khách điền và gửi thì app nhận `user_submit_info`; sau đó `GET /v3.0/oa/user/detail` có `shared_info`.

```json
{
  "recipient": { "user_id": "<user_id>" },
  "message": {
    "text": "Bạn cần tiệm giúp gì ạ?",
    "attachment": {
      "type": "template",
      "payload": { "buttons": [{ "title": "Đặt lịch", "type": "oa.query.show", "payload": "Đặt lịch" }] }
    }
  }
}
```

## Đọc lại tin gần đây

Ứng dụng lỡ webhook thì đọc lại tin bằng hai lời gọi, tham số `data` là JSON:

- `GET /v2.0/oa/listrecentchat`, `data={"offset":0,"count":10}`: tin của mọi cuộc trò chuyện.
- `GET /v2.0/oa/conversation`, `data={"user_id":"<user_id>","offset":0,"count":10}`: tin với một khách.

Tin mới nhất đứng trước, `offset` `0` là tin mới nhất, `count` tối đa 10. Hết tin thì `data` là `[]`. Danh sách có cả tin khách gửi (`src` `1`) và tin OA gửi (`src` `0`).

```json
{
  "data": [
    {
      "src": 1,
      "time": 1800000000000,
      "type": "text",
      "message": "Xin chao",
      "message_id": "...",
      "from_id": "<user_id>",
      "to_id": "4000000000000000001",
      "from_display_name": "...",
      "from_avatar": "",
      "to_display_name": "Tiệm Mẫu",
      "to_avatar": ""
    }
  ],
  "error": 0,
  "message": "Success"
}
```

`type` là `text`, `photo` (có `url`, `thumb`, `description`), `sticker` (có `url`), `location` (có `location`) hoặc `link` (có `links`). Zalo còn có `voice`, `GIF` và `links`; ở đây khách không gửi được các loại đó. `time` theo đồng hồ giả lập.

## Hành động

Mở **Zalo** trên menu, tab **Làm thử**: chọn việc, điền biểu mẫu rồi bấm nút mang tên việc đó. Việc nào do một người làm thì tên người đang đóng vai hiện ở trên biểu mẫu, bấm **Đổi** để đổi người. Bên phải là **App của bạn nhận được** ([cách đọc](../index.md#trên-web)). Script thì dùng API:

| Nút trên màn hình  | Hành động `POST /_sim/zalo/<tên>` | Thân                                          | Việc làm                                                             |
| ------------------ | --------------------------------- | --------------------------------------------- | -------------------------------------------------------------------- |
| **Cấp quyền app**  | `sign-in`                         | `{"requestId", "allow"}`                      | Đồng ý cấp quyền                                                     |
| **Khách nhắn tin** | `messages`                        | `{"profileId", "kind"?, "text"?, "picture"?}` | Khách nhắn; `kind` là `text`, `image`, `sticker`, `file`, `location` |
| **Khách xem tin** | `read` | `{"profileId"}` | Khách xem các tin mới của OA |
| **Khách bấm nút** | `press` | `{"profileId", "buttonId"}` | Bấm một nút `oa.query.show` hoặc `oa.query.hide` |
| **Khách gửi thông tin** | `share-info` | `{"profileId", "messageId", "name", "phone", "address", "ward", "city", "birthday"?, "gender"?}` | Trả lời tin xin thông tin; ngày sinh viết như `30/10/1999`, giới tính là `male` hoặc `female` |
| **Quan tâm OA**    | `follow`                          | `{"profileId", "following"?}`                 | Theo dõi hoặc bỏ                                                     |
| **Báo tin đã tới** | `template-delivered`              | `{"messageId"}`                               | Đánh dấu tin mẫu đã đến                                              |

## Gửi ảnh thật

Khách có thể gửi ảnh của bạn: trường `picture` là data URL của ảnh JPEG hoặc PNG, tối đa 1 MB. Phải đặt kèm `kind: image`. Bỏ `picture` thì giả lập dùng ảnh mẫu. Trên màn hình: chọn **Khách nhắn tin**, **Loại tin** là **Ảnh**, rồi **Chọn ảnh** ở mục **Ảnh của bạn**.

```sh
(printf '{"profileId":"p-an","kind":"image","picture":"data:image/jpeg;base64,'; base64 < photo.jpg | tr -d '\n'; printf '"}') \
  | curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/zalo/messages \
    -H 'content-type: application/json' -d @-
```

Webhook chỉ mang **URL** của ảnh, không mang byte:

```json
{
  "app_id": "<appId>",
  "user_id_by_app": "...",
  "sender": { "id": "<user_id>" },
  "recipient": { "id": "4000000000000000001" },
  "message": {
    "msg_id": "...",
    "attachments": [
      {
        "type": "image",
        "payload": { "url": "http://127.0.0.1:4915/files/<id>", "thumbnail": "http://127.0.0.1:4915/files/<id>" }
      }
    ]
  },
  "event_name": "user_send_image",
  "timestamp": "1800000000000"
}
```

Ứng dụng nên làm:

1. Kiểm chữ ký `x-zevent-signature` trên thân thô ([cách ký](../webhooks.md#cách-ký)).
2. Trả 200 ngay.
3. Sau đó mới tải ảnh bằng `GET` vào URL. URL này không cần token. Giả lập chỉ giữ các ảnh mới nhất, nên hãy tải sớm.

URL dùng `SIM_PUBLIC_HOST` (mặc định `127.0.0.1`). Ứng dụng chạy trong container khác có thể không với tới địa chỉ này.

## Ví dụ từ token đến webhook

Các lời gọi `/_sim` cần `$TOKEN`: xem [đăng nhập từ script](../control-api.md#đăng-nhập-từ-script). Endpoint của hãng chỉ dùng token của hãng.

Đặt địa chỉ webhook của ứng dụng bạn trước (ở đây là cổng 3000; với Docker dùng `host.docker.internal`).

```sh
# 1. webhook
curl -H "Authorization: Bearer $TOKEN" -X PUT http://127.0.0.1:4901/_sim/app/zalo -H 'content-type: application/json' \
  -d '{"webhookUrl":"http://127.0.0.1:3000/webhooks/zalo"}'

# 2. appId, appSecret, oaSecretKey: settings.values
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/zalo

# 3. người dùng cấp quyền (đọc request=... trong header Location)
curl -i "http://127.0.0.1:4915/v4/oa/permission?app_id=<appId>&redirect_uri=http://127.0.0.1:3000/callback&state=s1"
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/zalo/sign-in -H 'content-type: application/json' \
  -d '{"requestId":"<request>","allow":true}'

# 4. đổi code lấy token
curl -X POST http://127.0.0.1:4915/v4/oa/access_token -H 'secret_key: <appSecret>' \
  -d app_id=<appId> -d grant_type=authorization_code -d code=<code>

# 5. khách nhắn: giả lập gửi webhook
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/zalo/messages -H 'content-type: application/json' \
  -d '{"profileId":"p-an","text":"Xin chao"}'

# 6. lấy user_id rồi trả lời
curl -G http://127.0.0.1:4915/v3.0/oa/user/getlist -H 'access_token: <access_token>' \
  --data-urlencode 'data={"offset":0,"count":10}'
curl -X POST http://127.0.0.1:4915/v3.0/oa/message/cs -H 'access_token: <access_token>' \
  -H 'content-type: application/json' \
  -d '{"recipient":{"user_id":"<user_id>"},"message":{"text":"Chao ban"}}'
```

## Giới hạn đã biết

- Lỗi trả HTTP 200 với `error` âm, ví dụ `-220` token hết hạn, `-213` chưa theo dõi, `-230` quá 7 ngày. Các số là **suy đoán**, cũng như hạn mức tin mẫu 500 mỗi ngày.
- Tài liệu tin mẫu mới của Zalo chưa được đối chiếu lại.
- [Tài liệu đọc tin gần đây](https://docs.zaloplatforms.com/docs/OA/tin-nhan/quan-ly-tin-nhan/lay-thong-tin-tin-nhan-gan-nhat) (xem ngày 02/01/2027) không nói `message_id` có trùng `msg_id` của webhook không. Giả lập mặc định cho trùng, đó là **suy đoán**; tắt `listSharesMessageId` để thử lúc khác nhau.
- Khi đọc lại tin, các điều sau cũng là **suy đoán**: tệp và tin xin thông tin có `type` `link`, cách viết `location`, lỗi `-201` khi `data` sai và `-210` khi `count` quá 10. Ảnh đại diện của khách luôn trống.
- Tên sự kiện `oa_send_text` cho tin có nút và `oa_send_list` cho tin xin thông tin là **suy đoán**: tài liệu của Zalo không nói rõ. Mã lỗi khi nút sai hoặc quá dài cũng vậy.
- Không huỷ đăng ký webhook khi lỗi.
- Hạn mức tin mẫu chỉ giảm, không tự đầy lại khi sang ngày. Reset hãng để đầy lại.
- Tải tệp lên nhận cả `text/plain`. Zalo thật có thể chỉ nhận PDF và Word, chưa đối chiếu lại.
