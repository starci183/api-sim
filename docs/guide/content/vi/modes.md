# Các chế độ

Mỗi hãng có một chế độ riêng, để bạn thử lúc hãng lỗi hoặc chậm. Trên web, chọn ở tab **Làm thử** của hãng: **Bình thường**, **Gửi trùng**, **Chậm 10 giây**, **Lỗi 500**, **Hết hạn token**. Chọn **Kéo dài** là **Chỉ lần tới** hoặc **Đến khi đổi lại**; **Về bình thường** để tắt.

| Chế độ      | Với lời gọi API của ứng dụng             | Với webhook                          |
| ----------- | ---------------------------------------- | ------------------------------------ |
| `normal`    | Trả lời bình thường                      | Gửi bình thường                      |
| `duplicate` | Không đổi                                | Gửi hai bản, một bản được nhận là đủ |
| `slow`      | Chờ 10 giây rồi trả lời                  | Chờ 10 giây rồi gửi                  |
| `error`     | Trả 500                                  | Không đổi                            |
| `expired`   | Token hết hạn (chỉ các đường dùng token) | Không đổi                            |

Lời gọi này cần `$TOKEN`, xem [đăng nhập từ script](./control-api.md#đăng-nhập-từ-script).

```sh
curl -H "Authorization: Bearer $TOKEN" -X PUT http://127.0.0.1:4901/_sim/mode/meta \
  -H 'content-type: application/json' \
  -d '{"mode":"error","times":1,"errorKind":"after"}'
```

- `errorKind`: `before` (mặc định) trả 500 mà không xử lý; `after` xử lý xong rồi mới trả 500. Dùng `after` để thử việc ứng dụng gọi lại một thao tác đã xảy ra.
- `times`: từ 1 đến 1000, số lần dùng chế độ rồi quay về `normal`. Bỏ qua thì giữ mãi.
- `expired`: với Meta, Google, TikTok và Zalo, giả lập huỷ token ngay rồi về `normal`; token cũ bị từ chối, ứng dụng phải làm mới hoặc đăng nhập lại. Page token mẫu của Meta cũng bị huỷ cho đến khi bạn reset. Với SePay và Telegram, chế độ giữ nguyên `expired` cho đến khi bạn đổi (`times` không có tác dụng); ở Telegram, mọi lời gọi có token khi đó nhận 401. Ở Haravan, token đã cấp cho app hết hạn; Sapo không có token hết hạn.
