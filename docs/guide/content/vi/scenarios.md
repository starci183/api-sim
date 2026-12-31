# Tình huống

Một tình huống là một việc có thật ở hãng, chạy từng bước: khách hỏi hàng trên Zalo, app nhận webhook, app trả lời, khách chốt đơn. Bấm một lần là chạy. Trong lúc đó điện thoại và danh sách **App nhận và gửi** chuyển động theo, nên hợp để xem thử app hoặc trình bày cho người khác.

## Chạy trên web

1. Mở Preview của một hãng, ví dụ Zalo. Danh sách **Tình huống** nằm ở cột bên phải; trên điện thoại thì bấm **Phía app**. Trang `/preview` có đủ mọi hãng, cả tình huống đi qua nhiều hãng.
2. Chọn tốc độ. 3x rút ngắn khoảng nghỉ giữa hai người, còn thời gian chờ app vẫn như cũ.
3. Bấm nút chạy. Điện thoại chuyển sang người khách của tình huống đó.

Tình huống qua nhiều hãng diễn ra ngay trên trang đang mở: điện thoại đi từ Zalo sang app ngân hàng của khách, về lại Zalo rồi tới Google, và **App nhận và gửi** hiện webhook của mọi hãng trong đó. Khách chuyển tiền bằng ngân hàng đang chọn ở Preview của SePay, chưa chọn thì là Vietcombank. Chạy xong, bấm **Về danh sách** để trở lại điện thoại của hãng.

Mỗi cửa hàng chạy một tình huống một lúc. Bấm **Dừng** để kết thúc sớm: việc đã xảy ra vẫn còn trong dữ liệu.

## Đọc các bước

| Bước hiện | Nghĩa là |
| --- | --- |
| Xong, kèm thời gian | App đã làm việc đó, mất bấy nhiêu |
| App trả lỗi 500 | App nhận webhook nhưng trả mã lỗi này |
| App không trả lời webhook | Không có phản hồi, hoặc quá hạn |
| App chưa làm việc này | Hết giờ chờ mà chưa thấy lời gọi nào của app |
| Cấu hình chưa bật webhook này | Hãng không gửi sự kiện này với cấu hình hiện tại |
| Chưa nối app | Hãng chưa có địa chỉ webhook, hoặc chưa app nào xin quyền |
| Chưa nối app, đây là trả lời mẫu | Giả lập viết thay để câu chuyện đi tiếp |

App lỗi thì tình huống vẫn chạy hết. Trả lời mẫu có nhãn **Trả lời mẫu** trong App nhận và gửi, và chỉ có khi chưa nối app.

## Danh sách

| Hãng | Mã | Tình huống |
| --- | --- | --- |
| Zalo | `zalo-order` | Hỏi còn hàng rồi chốt đơn |
|  | `zalo-photo` | Khách gửi ảnh hỏi mẫu |
|  | `zalo-follow` | Khách bấm Quan tâm, nhận lời chào |
|  | `zalo-after-hours` | Khách nhắn khi tiệm đã nghỉ |
| SePay | `sepay-paid` | Khách quét mã, chuyển đủ |
|  | `sepay-short` | Khách chuyển thiếu rồi bù |
|  | `sepay-twice` | Khách chuyển nhầm hai lần |
|  | `sepay-no-code` | Khách ghi sai nội dung |
|  | `sepay-resent` | App lỗi, SePay gửi lại |
| Facebook và Instagram | `meta-comment` | Bình luận dưới bài rồi nhắn tin riêng |
|  | `meta-instagram` | Hỏi giá trên Instagram |
|  | `meta-complaint` | Bình luận chê, được trả lời rồi sửa lại |
| Telegram | `telegram-booking` | Mở bot rồi đặt lịch |
|  | `telegram-buttons` | Bấm nút ngay trong tin nhắn |
|  | `telegram-block` | Khách chặn bot rồi mở lại |
| Google | `google-praise` | Khách khen 5 sao |
|  | `google-complaint` | Khách chê 1 sao rồi sửa lên 4 sao |
|  | `google-stars` | Khách chỉ chấm 3 sao, không viết gì |
| TikTok | `tiktok-published` | Đăng video, TikTok xử lý xong |
|  | `tiktok-rejected` | Đăng video nhưng bị TikTok từ chối |
|  | `tiktok-revoked` | Chủ tài khoản gỡ app |
| Qua nhiều hãng | `across-zalo-order` | Mua hàng từ Zalo tới lời khen trên Google |
|  | `across-facebook-order` | Mua hàng từ Facebook tới lời khen trên Google |
|  | `across-hotel-stay` | Khách sạn: đặt phòng, tiền cọc và chứng từ |
|  | `across-car-deposit` | Đại lý xe: hỏi giá, khách tiềm năng và tiền cọc |

## Điều nên biết

- Khi app nối được, app phải tự trả lời: giả lập không viết thay. Hai tình huống qua nhiều hãng đọc mã đơn và số tiền trong tin app gửi, rồi chuyển khoản đúng như vậy.
- Google không gửi webhook. App tự đọc danh sách đánh giá, tình huống chờ tối đa 2 phút. Mỗi người có một đánh giá ở mỗi địa điểm, nên chạy lại thì khách xoá đánh giá cũ rồi viết cái mới.
- Facebook và Instagram chỉ gửi webhook khi app đã đăng ký theo dõi Trang.
- Bot Telegram không đặt webhook mà đọc bằng `getUpdates` theo kiểu hỏi liên tục với thời gian chờ ngắn có thể bị coi là chưa nối. Hãy đặt `timeout` dài hơn.
- TikTok: tình huống dùng đăng thẳng. Video gửi vào hộp thư nháp thì không có webhook báo đã đăng.
- Muốn chạy lại từ đầu với dữ liệu sạch, đưa hãng về dữ liệu mẫu bằng `POST /_sim/reset`.

## Chạy từ script

Lấy access token như ở [API điều khiển](./control-api.md#đăng-nhập-từ-script) rồi `export TOKEN`.

| Phương thức và đường dẫn | Thân hoặc tham số | Tác dụng |
| --- | --- | --- |
| `GET /_sim/scenarios` | `vendor` | Các tình huống kèm từng bước |
| `POST /_sim/scenarios/<mã>/runs` | `{"shop"?, "profile"?, "speed"?: 1 \| 3}` | Chạy, trả ngay lần chạy có `id`. Đang có lần khác thì nhận 409 |
| `GET /_sim/scenarios/runs/<id>` | | Tới bước nào |
| `GET /_sim/scenarios/runs` | `shop` | Các lần chạy, mới nhất trước |
| `DELETE /_sim/scenarios/runs/<id>` | | Dừng |

Script này chạy một tình huống, in từng bước và thoát với mã 1 nếu app bỏ sót bước nào, nên dùng được trong CI:

```js
// story.mjs: node story.mjs zalo-order
const API = "http://127.0.0.1:4901/_sim"
const headers = { authorization: `Bearer ${process.env.TOKEN}`, "content-type": "application/json" }
const call = async (method, path, body) => {
  const answer = await fetch(`${API}${path}`, { method, headers, body: body && JSON.stringify(body) })
  if (!answer.ok) throw new Error(`${answer.status} ${await answer.text()}`)
  return answer.json()
}

const id = process.argv[2]
const story = (await call("GET", "/scenarios")).find((each) => each.id === id)
if (!story) throw new Error(`No story ${id}`)

let run = await call("POST", `/scenarios/${id}/runs`, { speed: 3 })
while (run.stage === "playing") {
  await new Promise((done) => setTimeout(done, 500))
  run = await call("GET", `/scenarios/runs/${run.id}`)
}

run.steps.forEach((step, index) => {
  const { title } = story.steps[index]
  if (title) console.log(step.stage, title.vi, step.durationMs ?? "", step.reason ?? "")
})
const isDone = run.stage === "finished" && run.steps.every((step) => step.stage === "done")
process.exit(isDone ? 0 : 1)
```

Muốn theo dõi ngay khi có thay đổi thay vì hỏi lại, đọc luồng `GET /_sim/stream`: mỗi bước là một khung `scenario`.

Trợ lý AI chạy được tình huống qua [MCP](./mcp.md) bằng `play_scenario`.
