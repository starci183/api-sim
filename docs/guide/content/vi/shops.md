# Cửa hàng

Một api-sim chứa được tối đa 10 cửa hàng giả cạnh nhau. Lúc đầu có sẵn một cửa hàng là `tiem-mau` ("Tiệm Mẫu"); nếu bạn không thêm cửa hàng nào thì mọi thứ vẫn như trước. Đó là bản cài mà mọi tài khoản dùng chung, như bản trên máy bạn. Ở [máy chủ công khai](./server.md#ai-thấy-gì), mỗi người có tối đa 6 cửa hàng mà người khác không thấy.

## Mỗi cửa hàng là một khách riêng của hãng

Ở mỗi hãng, một cửa hàng có ứng dụng, khoá, địa chỉ webhook, [chế độ](./modes.md), tốc độ gửi lại và dữ liệu riêng. Ở SePay, mỗi tài khoản ngân hàng có token, địa chỉ và khoá riêng, trừ khi [tệp dữ liệu](#tệp-dữ-liệu) cho vài tài khoản dùng chung.

- **Khoá trong lời gọi quyết định đó là cửa hàng nào**: token, app id, client key hay code mà ứng dụng của bạn gửi. Cửa hàng đang chọn trên màn hình không ảnh hưởng tới API của hãng.
- Token của cửa hàng này không mở được dữ liệu của cửa hàng kia. Câu trả lời giống như khi hỏi một thứ không tồn tại.
- Trang cấp quyền hiện cửa hàng của app id đang xin quyền.
- Webhook đi tới địa chỉ của cửa hàng nơi sự việc xảy ra và ký bằng khoá của cửa hàng đó. Gửi lại hay phát lại vẫn giữ địa chỉ này.
- Đồng hồ và các hồ sơ dùng chung cho mọi cửa hàng.

| Hãng         | Một cửa hàng là                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------- |
| SePay        | Các tài khoản ngân hàng của nó                                                                                       |
| Facebook     | Một ứng dụng với một Trang và tài khoản Instagram của Trang                                                          |
| Zalo         | Một ứng dụng với một Official Account                                                                                |
| TikTok       | Một ứng dụng và tài khoản TikTok của cửa hàng. Ở `tiem-mau` đó là tài khoản của `p-an`, ở nơi khác là `shop:<id cửa hàng>` |
| Google       | Một OAuth client với một địa điểm kinh doanh. Ở `tiem-mau` địa điểm là của `p-an`, ở nơi khác là của người đăng nhập |
| Telegram     | Một bot |

## Tạo và sửa cửa hàng

Mỗi hãng cấu hình riêng: đổi tên ở Zalo không đổi ở nơi khác. Các lệnh dưới đây cần `$TOKEN`, xem [đăng nhập từ script](./control-api.md#đăng-nhập-từ-script).

```sh
# cửa hàng thứ hai; tên này hiện ở mọi hãng cho tới khi bạn đổi ở từng nơi
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/shops \
  -H 'content-type: application/json' -d '{"name":"Tiệm Mây Trắng"}'
# những gì cửa hàng hiện ở Zalo; id nằm trong câu trả lời ở trên
curl -H "Authorization: Bearer $TOKEN" -X PATCH http://127.0.0.1:4901/_sim/shops/<id> \
  -H 'content-type: application/json' -d '{"places":{"zalo":{"description":"Bánh nướng mỗi sáng.","verified":true}}}'
# khoá và địa chỉ webhook của cửa hàng
curl -H "Authorization: Bearer $TOKEN" "http://127.0.0.1:4901/_sim/state/zalo?shop=<id>"
curl -H "Authorization: Bearer $TOKEN" -X PUT "http://127.0.0.1:4901/_sim/app/zalo?shop=<id>" \
  -H 'content-type: application/json' -d '{"webhookUrl":"http://127.0.0.1:3000/webhooks/zalo-2"}'
```

Lệnh điều khiển không ghi `shop` thì hiểu là cửa hàng đầu tiên trong `GET /_sim/shops`. Ở SePay, `&account=<id tài khoản>` chỉ một tài khoản ngân hàng. Danh sách đủ nằm ở [API điều khiển](./control-api.md#cửa-hàng).

Cửa hàng giữ tài khoản ở mỗi hãng trong `places.<mã hãng>`: tên, những gì hãng đó cho khách thấy, và trong `fields` là cách hãng gọi tài khoản, như tên trong đường dẫn, mã khách sạn hay tên miền của cửa hàng. Trang Facebook cùng tài khoản Instagram của nó là `meta`. `accountForm` trong `GET /_sim/vendors` cho biết mỗi hãng có những mục nào; hãng không có thì là `null`. Giá trị ban đầu được tạo từ `id` của cửa hàng, đặt lại dữ liệu vẫn giữ những gì bạn đã sửa, và tệp dữ liệu cũng có `places` như vậy trong từng cửa hàng. Khoá mà hãng không có sẽ bị từ chối.

| Hãng       | Những gì khách thấy                                                                                            | Trong `fields` |
| ---------- | -------------------------------------------------------------------------------------------------------------- | -------------- |
| `meta`     | `name`, `logo`, `cover`, `kind`, `description`, `greeting`, `phone`, `address`, `followers`, `verified`        | `handle`, `pageId` (chữ số) |
| `zalo`     | `name`, `logo`, `cover`, `kind`, `description`, `greeting`, `followers`, `verified`                            |                |
| `tiktok`   | `name`, `logo`, `description`, `followers`, `verified`                                                         | `handle`       |
| `google`   | `name`, `logo`, `cover`, `kind`, `description`, `phone`, `address`                                             |                |
| `telegram` | `name`, `logo`, `description`, `greeting`                                                                      | `handle`       |

Có mục là bí mật (`isSecret` trong `accountForm`), ví dụ API Key Secret của một phần mềm đặt phòng. Bạn đặt nó như mọi mục khác, gửi chuỗi rỗng thì xóa, nhưng không nơi nào cho xem lại: cửa hàng chỉ cho biết trong `secrets` là đã đặt hay chưa, nhật ký và tệp tải về đều không có nó. Giá trị nằm trong thư mục dữ liệu của api-sim và không được mã hóa, giống mọi khóa khác ở đây, nên hãy ưu tiên khóa thử hơn khóa thật.

Ảnh là một `data:` URL của tệp PNG, JPEG hoặc WebP: tối đa 1 MB, mỗi cạnh từ 16 đến 4096 điểm ảnh. api-sim xem nội dung tệp chứ không xem tên. SVG và địa chỉ ảnh trên mạng bị từ chối.

## Tệp dữ liệu

Một tệp JSON mô tả trọn dữ liệu: cửa hàng, hồ sơ, bài viết cũ, bình luận, cuộc trò chuyện, đánh giá Google và giao dịch. Tệp này tiện khi giới thiệu sản phẩm, hoặc khi muốn mọi bài kiểm thử bắt đầu từ cùng một chỗ.

```json
{
  "apiSimWorld": 1,
  "people": [
    { "id": "ha", "name": "Lê Ngọc Hà", "color": "violet" },
    { "id": "nam", "name": "Trần Hoài Nam", "phone": "0900000012" }
  ],
  "shops": [
    {
      "id": "tiem-mau",
      "name": "Tiệm Mẫu",
      "kind": "Đồ thủ công",
      "followers": 1280,
      "places": {
        "meta": { "greeting": "Tiệm Mẫu chào bạn, bạn cần gì ạ?", "fields": { "handle": "tiem.mau" } }
      },
      "bankAccounts": [{ "bank": "Vietcombank", "number": "0000111122", "balance": 5000000 }],
      "posts": [
        {
          "on": "facebook",
          "text": "Giỏ mây mới về, nhắn tiệm giữ giúp nhé.",
          "likes": 24,
          "at": "-2d",
          "comments": [
            {
              "from": "ha",
              "text": "Còn cỡ nhỏ không tiệm?",
              "at": "-1d20h",
              "replies": [{ "from": "shop", "text": "Dạ còn ạ.", "at": "-1d19h" }]
            }
          ]
        }
      ],
      "transactions": [{ "amount": 350000, "content": "DH1001 thanh toan", "at": "-1d" }]
    },
    {
      "id": "tiem-may",
      "name": "Tiệm Mây Trắng",
      "kind": "Tiệm bánh",
      "phone": "0900000099",
      "bankAccounts": [
        { "bank": "MBBank", "number": "0000555566" },
        { "bank": "ACB", "number": "0000777788" }
      ],
      "conversations": [
        {
          "on": "zalo",
          "person": "nam",
          "messages": [
            { "from": "customer", "text": "Tiệm nhận đặt bánh sinh nhật không?", "at": "-5h" },
            { "from": "shop", "text": "Dạ có ạ.", "at": "-4h50m" }
          ]
        }
      ],
      "reviews": [
        {
          "person": "nam",
          "stars": 5,
          "text": "Bánh thơm, giao đúng giờ.",
          "at": "-3d",
          "reply": { "text": "Tiệm cảm ơn bạn ạ.", "at": "-2d" }
        }
      ]
    }
  ]
}
```

```sh
# chỉ đọc thử: liệt kê mọi lỗi và không đổi gì
curl -H "Authorization: Bearer $TOKEN" -X POST "http://127.0.0.1:4901/_sim/world?check=true" \
  -H 'content-type: application/json' -d @world.json
# nạp tệp
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/world \
  -H 'content-type: application/json' -d @world.json
# lưu dữ liệu hiện tại ra tệp cùng dạng
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/world > world.json
```

- Nạp tệp sẽ **thay** toàn bộ cửa hàng, hồ sơ và dữ liệu của họ. Tệp có lỗi bị từ chối trọn vẹn và không đổi gì; câu trả lời chỉ ra chỗ của từng lỗi, ví dụ `shops[1].posts[0].on`.
- Cửa hàng có cùng `id` giữ nguyên khoá, token và địa chỉ webhook, nên ứng dụng đã kết nối vẫn kết nối. `id` mới thì có khoá mới. Id ở hãng (id Trang, id OA) được tính từ `id` này.
- `at` là một thời điểm (`2026-01-15T09:30:00+07:00`) hoặc khoảng thời gian trước lúc nạp (`-3d2h15m`), và không được nằm ở tương lai.
- `kind`, `description`, `logo` và các trường tương tự ghi ngay trên cửa hàng sẽ được chép sang mọi hãng không ghi riêng.
- Ảnh nằm trong `pictures`: tên do bạn đặt, giá trị là một `data:` URL. `logo`, `cover` và `picture` dùng tên đó.
- Các tài khoản ngân hàng ghi cùng một từ ở `connection` thì dùng chung token, địa chỉ webhook và khoá.
- Đánh giá có `person` thì mang tên người đó, mỗi người chỉ có một đánh giá ở mỗi cửa hàng. Ghi `name` thay cho `person` thì đó là một khách không có trong danh sách hồ sơ; bỏ cả hai thì khách ẩn tên.
- Nạp tệp không gửi webhook nào, vì mọi thứ trong tệp là chuyện đã qua.
- `apiSimWorld` là phiên bản của dạng tệp, hiện là `1`. Tệp tối đa 8 MB.
- Cuộc trò chuyện Telegram trong tệp chỉ có chữ và ảnh, không có nhóm, nút bấm hay tệp đính kèm.
- Không có trong tệp: mẫu tin Zalo, biểu mẫu khách tiềm năng, lịch và tệp Google, video TikTok, các lần gửi webhook và nhật ký.

**Khoá**: tệp lưu ra không chứa khoá. Với `?keys=true`, tệp có khoá thử và địa chỉ webhook của mọi cửa hàng; hãy giữ tệp đó cho riêng bạn.

## Đặt lại

- `POST /_sim/reset` đưa về tệp đã nạp, hoặc về dữ liệu mẫu nếu chưa nạp tệp nào. Khoá và token được giữ.
- `{"shop": "<id>"}` chỉ đặt lại cửa hàng đó, `{"vendor": "zalo"}` đặt lại cửa hàng đầu tiên ở Zalo, ghi cả hai thì đặt lại cửa hàng đó ở hãng đó.
- `POST /_sim/world/sample` bỏ tệp đã nạp và mọi cửa hàng trừ `tiem-mau`.

## Chỉ hiện một cửa hàng

Khi giới thiệu cho người không nên thấy các cửa hàng khác, hãy mở web với `?only=<id cửa hàng>`, ví dụ `http://127.0.0.1:4900/zalo?only=tiem-may`. Thẻ trình duyệt đó chỉ hiện cửa hàng này, và nút đặt lại ở đó cũng chỉ đặt lại cửa hàng này. Mở `?only=` để trống thì thoát.

**Cách này chỉ che, không bảo vệ.** Ai có tài khoản vẫn hỏi được mọi cửa hàng qua API điều khiển.
