# Telegram

Giả lập Bot API của Telegram: `getUpdates`, webhook, bàn phím nút, ảnh và tệp, nhóm có chế độ riêng tư. Dữ liệu mẫu có một bot tên "Tiệm Mẫu" (`@tiem_mau_sim_bot`), chat riêng của bot với hồ sơ `p-an`, và một nhóm đã có bot.

Địa chỉ trên máy: `http://127.0.0.1:4916`. Công khai: `https://telegram.api-sim.starci.org`.

App đang gọi `https://api.telegram.org/bot<token>/<phương thức>` thì đổi thành `http://127.0.0.1:4916/bot<token>/<phương thức>`. Phần lớn thư viện cho đổi địa chỉ này: grammY có `client.apiRoot`, python-telegram-bot có `base_url` và `base_file_url`.

## Cài đặt

Mở **Telegram** trên menu, chọn tab **Cấu hình**, sửa rồi bấm **Lưu cấu hình**.

| Khoá                 | Trên màn hình                  | Mặc định | Ý nghĩa                                                                                   |
| -------------------- | ------------------------------ | -------- | ----------------------------------------------------------------------------------------- |
| `botToken`           | **Token của bot**              | sinh sẵn | `7000000001:AAsim_...`, đúng dạng mà các thư viện bot kiểm                                |
| `privacyMode`        | **Chế độ riêng tư trong nhóm** | `true`   | Trong nhóm, bot chỉ thấy những gì tài liệu liệt kê ([bên dưới](#nhóm-và-chế-độ-riêng-tư)) |
| `webhookSecretToken` | **Secret token của webhook**   | trống    | Gửi ở header `X-Telegram-Bot-Api-Secret-Token`                                            |

App tự đặt địa chỉ webhook và secret token bằng `setWebhook`, hai giá trị đó sẽ hiện ở đây. Bạn cũng có thể tự điền.

Mỗi cửa hàng có một bot riêng, token trong đường dẫn cho biết app đang gọi bot nào. Tên và username của bot lấy theo cửa hàng; bot của cửa hàng mới chưa có cuộc trò chuyện nào. Bot của cửa hàng nạp từ tệp có sẵn các chat riêng ghi trong tệp; tệp đó không ghi được nhóm, nút bấm và tài liệu. `getFile` tìm được cả ảnh cũ, nhưng không kèm `file_size` vì tệp cửa hàng không ghi cỡ ảnh.

## Phương thức

Gọi bằng GET hoặc POST, tham số nằm ở query, form, form multipart hoặc JSON. Trả lời là `{"ok": true, "result": ...}` hoặc `{"ok": false, "error_code", "description", "parameters"?}`.

| Phương thức                                                  | Ghi chú                                                                                                                                                      |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `getMe`                                                      |                                                                                                                                                              |
| `getUpdates`                                                 | `offset` (cả số âm), `limit` từ 1 đến 100, `timeout`, `allowed_updates`. Trả 409 khi đang đặt webhook                                                        |
| `setWebhook`, `deleteWebhook`, `getWebhookInfo`              | `secret_token`, `allowed_updates`, `max_connections`, `drop_pending_updates`                                                                                 |
| `sendMessage`                                                | Tối đa 4096 ký tự; `parse_mode` là `HTML`, `MarkdownV2`, `Markdown`, hoặc dùng `entities`; `reply_parameters`; bàn phím nút, bàn phím trả lời, `force_reply` |
| `sendPhoto`, `sendDocument`                                  | Tải tệp lên, đưa địa chỉ hoặc `file_id`; lời kèm tối đa 1024 ký tự                                                                                           |
| `sendChatAction`                                             | Kéo dài 5 giây hoặc đến khi bot gửi tin                                                                                                                      |
| `answerCallbackQuery`                                        | `text` tối đa 200 ký tự, `show_alert`, `url`                                                                                                                 |
| `editMessageText`, `editMessageReplyMarkup`, `deleteMessage` | Chỉ với tin của chính bot; chỉ xoá được trong 48 giờ                                                                                                         |
| `getChat`, `getChatMember`                                   |                                                                                                                                                              |
| `getFile`, rồi `GET /file/bot<token>/<file_path>`            |                                                                                                                                                              |
| `setMyCommands`, `getMyCommands`                             | Có `scope` và `language_code`                                                                                                                                |

Phương thức khác trả 404 như một phương thức không có thật. Dòng đó trong **Nhật ký** nói rõ api-sim chưa giả lập và liệt kê những phương thức đã có. Token luôn bị che trong nhật ký.

Gửi quá 20 tin một phút vào một nhóm thì nhận 429 kèm `retry_after`.

## Update

| Update           | Khi nào                                                              |
| ---------------- | -------------------------------------------------------------------- |
| `message`        | Có người nhắn, gửi ảnh hoặc trả lời một tin; bot vừa vào nhóm        |
| `callback_query` | Có người bấm nút có `callback_data`                                  |
| `my_chat_member` | Bot được thêm vào nhóm hay bị gỡ, hoặc có người chặn hay bỏ chặn bot |

Update được giữ tối đa 24 giờ. Chưa đặt webhook thì app lấy bằng `getUpdates`; đặt rồi thì update được gửi tới webhook, kể cả những cái đang chờ. Một update được gửi lại cho đến khi app trả mã 2xx.

App có thể trả lời webhook bằng một phương thức, dạng JSON hoặc form: `{"method": "sendMessage", "chat_id": ..., "text": "..."}`. Phương thức đó được thực hiện và có một dòng riêng trong nhật ký.

## Nhóm và chế độ riêng tư

Khi bật chế độ riêng tư, trong nhóm bot thấy: lệnh có tên bot (`/menu@tiem_mau_sim_bot`), lệnh không có tên nếu bot đã từng nhắn trong nhóm đó, tin nhắc tên bot, tin trả lời bot và các tin hệ thống. Tin nào bot không được thấy thì màn hình nói rõ và nói vì sao.

## Hành động

Mở **Telegram** trên menu, tab **Làm thử**: chọn việc, điền biểu mẫu rồi bấm nút mang tên việc đó. Bấm **Đổi** ở trên biểu mẫu để đóng vai người khác. Script thì dùng API:

| Nút trên màn hình | Hành động `POST /_sim/telegram/<tên>` | Thân                                                                    | Việc làm                                                  |
| ----------------- | ------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------- |
| **Nhắn tin**      | `messages`                            | `{"profileId", "chatId"?, "text"?, "replyToId"?, "image"?, "picture"?}` | Một người nhắn; bỏ `chatId` thì nhắn ở chat riêng với bot |
| **Bấm nút**       | `press`                               | `{"buttonId", "profileId"?}`                                            | Một người bấm nút dưới tin của bot                        |
| **Bắt đầu bot**   | `start`                               | `{"profileId", "payload"?}`                                             | Mở chat riêng và gửi `/start <payload>`                   |
| **Thêm, gỡ bot**  | `membership`                          | `{"groupId", "profileId", "isMember"?}`                                 | Thêm bot vào nhóm hoặc gỡ ra                              |
| **Chặn bot**      | `block`                               | `{"profileId", "isBlocked"?}`                                           | Chặn hoặc bỏ chặn bot                                     |

Kết quả cho biết tin nào vừa tạo. Khi không có gì gửi tới app, `result.skipped` nói vì sao: `queued` (chưa có webhook, update chờ `getUpdates`), `privacy`, `absent` (bot không ở trong cuộc trò chuyện), `filtered` (không có trong `allowed_updates`) hoặc `unchanged`.

Muốn gửi ảnh của bạn thì đặt `image: true` kèm `picture`, là data URL của ảnh JPEG hoặc PNG, tối đa 1 MB.

## Ví dụ

Các lời gọi `/_sim` cần `$TOKEN`: xem [đăng nhập từ script](../control-api.md#đăng-nhập-từ-script).

```sh
# 1. token của bot: settings.values.botToken
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/telegram
BOT=http://127.0.0.1:4916/bot<botToken>

# 2. chờ update, tối đa 30 giây
curl "$BOT/getUpdates?timeout=30"

# 3. ở cửa sổ khác, khách nhắn: lời gọi trên trả lời ngay
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/telegram/messages \
  -H 'content-type: application/json' -d '{"profileId":"p-an","text":"Chào tiệm"}'

# 4. trả lời kèm nút
curl "$BOT/sendMessage" -H 'content-type: application/json' \
  -d '{"chat_id":<message.chat.id>,"text":"Bạn cần gì?","reply_markup":{"inline_keyboard":[[{"text":"Thực đơn","callback_data":"menu"}]]}}'

# 5. hoặc nhận update bằng webhook
curl "$BOT/setWebhook" -d url=http://127.0.0.1:3000/webhooks/telegram -d secret_token=my_secret
```

## Từng phần theo trang nào

Đọc ngày 30/12/2026. Chưa có gì được đối chiếu với Telegram thật.

| Phần                                                        | Trang                                                                                                                                            |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Địa chỉ, cách gửi tham số, dạng trả lời                     | [Making requests](https://core.telegram.org/bots/api#making-requests)                                                                            |
| `getUpdates`, `setWebhook`, `getWebhookInfo`, header bí mật | [Getting updates](https://core.telegram.org/bots/api#getting-updates)                                                                            |
| Phương thức trong câu trả lời webhook                       | [Making requests when getting updates](https://core.telegram.org/bots/api#making-requests-when-getting-updates)                                  |
| Tin nhắn, bàn phím, tệp, lệnh, thành viên                   | [Available types](https://core.telegram.org/bots/api#available-types), [Available methods](https://core.telegram.org/bots/api#available-methods) |
| `HTML`, `MarkdownV2`, `Markdown`                            | [Formatting options](https://core.telegram.org/bots/api#formatting-options)                                                                      |
| Sửa và xoá tin                                              | [Updating messages](https://core.telegram.org/bots/api#updating-messages)                                                                        |
| Chế độ riêng tư, tham số `start`                            | [Bot features](https://core.telegram.org/bots/features#privacy-mode)                                                                             |
| 20 tin một phút trong nhóm                                  | [Bots FAQ](https://core.telegram.org/bots/faq#my-bot-is-hitting-limits-how-do-i-avoid-this)                                                      |

## Những chỗ tự giả định

Tài liệu không nói, nên api-sim chọn một cách. Đừng viết app dựa vào những điều này:

- Mã và câu của các lỗi: 400 khi gọi sai, 401 khi sai token, 403 khi bot bị chặn hoặc không còn trong nhóm, 404 khi không có phương thức, 409 khi gọi `getUpdates` lúc đang có webhook. Tài liệu chỉ ghi 429 kèm `retry_after`.
- Telegram chờ webhook bao lâu (ở đây là 60 giây), gửi lại lúc nào (từ 10 giây đến 1 giờ, tám lần) và việc thôi gửi sau đó; câu trong `last_error_message`; thứ tự các update.
- `getUpdates` chờ tối đa 50 giây, và hai lời gọi cùng lúc không ảnh hưởng nhau.
- Số lượng được giữ: 500 update mới nhất, 200 tin mỗi cuộc trò chuyện, 50 tệp với tổng 10 MB. Tệp trên 5 MB, hoặc tệp bị các tệp mới đẩy ra, không tải lại được nữa.
- Số thứ tự của tin chạy chung cho mọi cuộc trò chuyện, và trả lời một lần bấm nút lúc nào cũng được.

## Khác với bản thật

- Địa chỉ webhook có thể là `http://` ở cổng bất kỳ, để app chạy được trên máy của bạn. Bản thật không nhận.
- Đổi chế độ riêng tư thì có tác dụng ngay. Với Telegram thật phải thêm lại bot vào nhóm.
- Ảnh hoặc tệp gửi bằng địa chỉ không được tải về, api-sim đặt một mẫu vào chỗ đó.
- Ảnh chỉ nhận PNG hoặc JPEG và chỉ có một cỡ.
- Các lựa chọn về thông báo, chặn chuyển tiếp và xem trước đường dẫn được nhận nhưng không đổi gì.
- Mỗi cửa hàng chỉ có một bot; chưa có kênh, siêu nhóm, chủ đề, chế độ inline, thanh toán và việc khách tự sửa tin.
