# Kế hoạch api-sim

Cập nhật: 30/12/2026. Trạng thái: API, webhook, đăng nhập và API điều khiển của cả sáu hãng đã có code; trang tài liệu đã viết. Màn hình bấm tay của các hãng phần lớn **chưa làm**. Quay lại [Giới thiệu](./index.md).

Những chỗ ghi **Chưa làm** là kế hoạch còn lại.

Trong file này, "ứng dụng" là phần mềm của bạn đang được thử, "hãng" là SePay, Meta, Google, TikTok, Zalo hoặc Telegram.

## Mục lục

1. [Mục tiêu và giới hạn](#1-mục-tiêu-và-giới-hạn)
2. [Thiết kế chung](#2-thiết-kế-chung)
3. [Nối ứng dụng vào bộ giả lập](#3-nối-ứng-dụng-vào-bộ-giả-lập)
4. [Năm chế độ](#4-năm-chế-độ)
5. [Màn hình](#5-màn-hình)
6. [Điều khiển qua HTTP](#6-điều-khiển-qua-http)
7. [Luật an toàn](#7-luật-an-toàn)
8. [SePay](#8-sepay)
9. [Facebook và Instagram](#9-facebook-và-instagram)
10. [Google](#10-google)
11. [TikTok](#11-tiktok)
12. [Zalo](#12-zalo)
13. [Thứ tự làm và tiêu chí xong](#13-thứ-tự-làm-và-tiêu-chí-xong)
14. [Kiểm thử](#14-kiểm-thử)
15. [Những điều chưa đối chiếu với hãng thật](#15-những-điều-chưa-đối-chiếu-với-hãng-thật)
16. [Các hãng có thể làm tiếp](#16-các-hãng-có-thể-làm-tiếp)
17. [Việc đã quyết và còn lại](#17-việc-đã-quyết-và-còn-lại)

## 1. Mục tiêu và giới hạn

Muốn thử một ứng dụng nối với Facebook hay SePay, hôm nay phải có tài khoản thật, app được duyệt và một địa chỉ webhook công khai. Các bản giả trong test tự động thì chỉ trả lời API, không có màn hình để bấm. Bộ giả lập này lấp khoảng giữa: một bản chạy trên máy hoặc trên máy chủ của bạn, bấm được bằng tay, và test tự động cũng dùng được.

**Làm:**

- API, webhook, đăng nhập OAuth và màn hình của sáu hãng.
- Tạo lại các tình huống khó gặp với hãng thật: gửi trùng, chậm, lỗi máy chủ, hết hạn token.
- Chạy độc lập. Ứng dụng viết bằng ngôn ngữ nào cũng dùng được, vì chỉ giao tiếp qua HTTP.

**Không làm:**

- Không thay cho lần thử cuối với hãng thật. Bộ giả lập đúng theo tài liệu, mà tài liệu có chỗ thiếu hoặc tự mâu thuẫn (xem [mục 15](#15-những-điều-chưa-đối-chiếu-với-hãng-thật)).
- Không chuyển tiếp yêu cầu nào tới hãng thật.
- Không giả lập việc duyệt app, quảng cáo hay thuật toán hiển thị.
- Không phải công cụ thử tải.

## 2. Thiết kế chung

### Hai tiến trình, nhiều cổng

| Cổng | Dùng cho                                                           |
| ---- | ------------------------------------------------------------------ |
| 4900 | Màn hình (Next). `/_sim/...` ở cổng này được chuyển tiếp sang 4901 |
| 4901 | API điều khiển (NestJS)                                            |
| 4911 | SePay                                                              |
| 4912 | Meta (Facebook, Instagram)                                         |
| 4913 | Google                                                             |
| 4914 | TikTok                                                             |
| 4915 | Zalo                                                               |
| 4916 | Telegram                                                           |
| 4917 | KiotViet |

Docker Compose (`.starcistacks/dev/app/infra/compose/local.yaml`) hoặc `npx starci app stack up --env dev/app --execute` bật cả hai tiến trình. Các cổng của hãng do tiến trình back end mở.

Mỗi hãng có cổng riêng vì nhiều ứng dụng chỉ đổi được phần `https://tên-miền` của hãng và giữ nguyên đường dẫn. Nếu đặt tất cả sau một cổng rồi phân biệt bằng tiền tố như `/sepay/...`, những ứng dụng đó không nối được. Với cổng riêng, đường dẫn giữ đúng từng ký tự như hãng thật.

Một hãng có nhiều tên miền thì vẫn dùng chung một cổng, vì đường dẫn của chúng không trùng nhau. Ví dụ `www.googleapis.com/calendar/v3` và `sheets.googleapis.com/v4` đều về cổng 4913.

Trang đăng nhập của hãng mở ở cổng của hãng đó, rồi chuyển trình duyệt sang màn tương ứng ở cổng 4900.

### Các phần

Dự án theo cấu trúc app StarCi: back end ở `be/`, màn hình ở `fe/`, khai báo trong `hfs.json`. Cơ sở dữ liệu chỉ giữ tài khoản đăng nhập.

| Thư mục        | Nội dung                                              |
| -------------- | ----------------------------------------------------- |
| `be/apps/api/` | Khởi động và ghép các phần                            |
| `be/src/`      | Máy chung, từng hãng, API đăng nhập và API điều khiển |
| `fe/apps/web/` | Màn hình                                              |
| `docs/guide/`  | Trang tài liệu                                        |

Máy chung (cổng hãng, nhật ký, đồng hồ, chế độ, gửi webhook, kho dữ liệu) nằm ở `be/src/modules/platform/simulation/`. Mỗi hãng nằm trong một thư mục con của `be/src/modules/domain/`. API điều khiển nằm ở `be/src/features/api/control/`. Trang web nằm ở `fe/apps/web/src/features/pages/`, các khối giao diện ở `fe/apps/web/src/components/blocks/`.

Mỗi hãng khai báo cùng một bộ thông tin, theo kiểu `SimulationVendor` trong `be/src/modules/platform/simulation-vendor/simulation.contracts.ts`: tên miền thật mà nó thay thế, bảng đường dẫn, cách ký webhook, lịch gửi lại, hình dạng của lỗi 500 và lỗi hết hạn token, dữ liệu mẫu, các lệnh điều khiển. Phần `simulation` không chứa tên hãng nào. Thêm một hãng mới là thêm một thư mục trong `domain`.

### Đăng nhập và hồ sơ

Bộ giả lập có đăng ký và đăng nhập riêng theo chuẩn StarCi: email và mật khẩu, đăng ký xong là vào được ngay. Đăng nhập xong thì tạo hoặc chọn một hồ sơ: tên, email `example.test`, số điện thoại giả, màu ảnh đại diện. Hồ sơ dùng chung cho mọi hãng: màn đăng nhập của Google, Facebook, TikTok và Zalo đều liệt kê các hồ sơ này và cho tạo thêm ngay tại đó. Hồ sơ đang chọn là người nhắn tin, bình luận hay chuyển khoản trên màn hình.

Màn đăng nhập của hãng chỉ chọn hồ sơ, không có mật khẩu. API điều khiển đòi token của một tài khoản (`Authorization: Bearer`), trừ `GET /_sim/health`; test tự động đăng nhập ở `POST /auth/login` rồi gửi token. Biến `AUTH_SIGNUP_ALLOWED` quyết định ai được đăng ký, kể cả lần đầu vào bằng Google hay GitHub. Endpoint của các hãng chỉ kiểm token giả của hãng.

### Docker

`docker compose up` chạy `api`, `web`, Postgres và kho file. Trong container, tiến trình nghe ở mọi địa chỉ, còn cổng chỉ mở ra `127.0.0.1` của máy. Tài khoản đăng nhập nằm trong Postgres, dữ liệu giả lập và hồ sơ nằm trong một volume. Webhook về ứng dụng chạy ngoài Docker đi tới `host.docker.internal`, tên này đã được khai trong `SIM_WEBHOOK_HOSTS` của file Compose.

### Lựa chọn kỹ thuật

| Việc                | Chọn                                                | Lý do                                                                                                  |
| ------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Ngôn ngữ            | TypeScript, Node từ 22.13                           | Cùng hệ với các công cụ StarCi khác                                                                    |
| API điều khiển      | NestJS                                              | Theo chuẩn back end StarCi                                                                             |
| Cổng của hãng       | `node:http` trong tiến trình NestJS                 | Chữ ký tính trên đúng từng byte của nội dung, và đường dẫn phải giữ nguyên như hãng thật               |
| Màn hình            | Next.js và Grammar core của StarCi                  | Khung điều khiển dùng Grammar. Cửa sổ của hãng nằm trong `Fragment` nên giữ được bố cục riêng của hãng |
| Cập nhật trực tiếp  | Màn hình đọc lại mỗi giây, chỉ lấy dòng mới         | Đơn giản và đủ nhanh cho một người dùng                                                                |
| Dữ liệu giả lập     | Trong bộ nhớ, ghi ra file JSON trong thư mục `.sim` | Khởi động nhanh, xoá sạch dễ                                                                           |
| Tài khoản đăng nhập | Postgres                                            | Theo chuẩn StarCi                                                                                      |
| Test                | Jest cho back end                                   | Theo chuẩn back end StarCi                                                                             |

### Dùng lại gì có sẵn

- **`starci183/remotion-plugins`** (MIT) đã vẽ lại khung chat Messenger, Zalo, bài Facebook, video TikTok và màn SePay để làm phim. Lấy lại màu, kích thước và bố cục, giữ ghi chú bản quyền MIT. Không cài nguyên gói, vì các màn đó phụ thuộc Remotion và vẽ theo từng khung hình của phim, không nhận thao tác bấm và gõ.
- **`@starci/test-world`** có `defineHttpFake` để dựng bản giả trong test. Bộ giả lập đứng riêng, không xây trên nó. Bản giả của `test-world` sống theo một lần chạy test, còn bộ giả lập phải chạy lâu, có màn hình, và dùng được cho người không dùng công cụ StarCi. Sau này có thể viết một lớp nối mỏng để `test-world` gọi sang bộ giả lập, tránh phải duy trì hai bản.

### Đồng hồ

Mọi thời điểm (hạn token, khung 24 giờ của Messenger, lịch gửi lại) lấy từ một đồng hồ chung. Đồng hồ đó tua tới được. Nhờ vậy thử "token hết hạn sau 2 giờ" hay "SePay gửi lại sau 33 phút" không phải ngồi chờ.

Tua đồng hồ làm mốc thời gian trong chữ ký lệch với giờ của ứng dụng, và ứng dụng sẽ từ chối webhook. Vì vậy mốc thời gian trong chữ ký luôn dùng giờ thật của máy.

### Chế độ công khai

Đặt `SIM_VENDOR_DOMAIN` thì mỗi hãng có một tên máy riêng: `https://<hãng>.<tên miền>`, ứng dụng giữ nguyên đường dẫn. Kho mã khai báo một bản ở `api-sim.starci.org` (web), `sepay.`, `meta.`, `google.`, `tiktok.`, `zalo.api-sim.starci.org` (hãng; Telegram ở `telegram.` khi bản phát hành kế tiếp khai báo) và `doc.api-sim.starci.org` (tài liệu). Mọi người trên một máy chủ dùng chung một bộ dữ liệu giả lập, nên không bao giờ nhập khoá thật hay dữ liệu khách hàng.

### Trang tài liệu

`docs/guide/` là trang Nextra, tiếng Việt và tiếng Anh, chạy trong container riêng.

## 3. Nối ứng dụng vào bộ giả lập

### Chiều ứng dụng gọi hãng

**Cách 1: đổi địa chỉ gốc từng hãng.** Dùng khi ứng dụng có biến cấu hình cho địa chỉ API.

```text
SEPAY_BASE_URL=http://127.0.0.1:4911
META_GRAPH_URL=http://127.0.0.1:4912
```

Tên biến là của ứng dụng, ở trên chỉ là ví dụ.

**Cách 2: bảng đổi tên miền.** Dùng khi ứng dụng giữ địa chỉ thật trong code và có một chỗ chung để gửi yêu cầu. Bộ giả lập trả bảng này ở `GET http://127.0.0.1:4900/_sim/origins` (cần token). Ví dụ một phần của bảng:

```json
{
  "https://my.sepay.vn": "http://127.0.0.1:4911",
  "https://userapi.sepay.vn": "http://127.0.0.1:4911",
  "https://graph.facebook.com": "http://127.0.0.1:4912",
  "https://www.facebook.com": "http://127.0.0.1:4912",
  "https://www.googleapis.com": "http://127.0.0.1:4913",
  "https://sheets.googleapis.com": "http://127.0.0.1:4913",
  "https://oauth2.googleapis.com": "http://127.0.0.1:4913",
  "https://accounts.google.com": "http://127.0.0.1:4913",
  "https://open.tiktokapis.com": "http://127.0.0.1:4914",
  "https://www.tiktok.com": "http://127.0.0.1:4914",
  "https://openapi.zalo.me": "http://127.0.0.1:4915",
  "https://oauth.zaloapp.com": "http://127.0.0.1:4915",
  "https://business.openapi.zalo.me": "http://127.0.0.1:4915",
  "https://api.telegram.org": "http://127.0.0.1:4916"
}
```

Bảng dùng `127.0.0.1` thay vì `localhost`, vì có ứng dụng chỉ nhận địa chỉ IP ở bước này.

Trang đăng nhập OAuth mở trong trình duyệt, không đi qua chỗ gửi yêu cầu của ứng dụng. Ứng dụng phải đổi cả địa chỉ đăng nhập (`accounts.google.com`, `www.facebook.com`, `www.tiktok.com`, `oauth.zaloapp.com`) thì luồng này mới chạy.

**Không hướng dẫn** sửa file hosts hay cài chứng chỉ giả cho tên miền thật. Cách đó làm máy tin một Google giả ở mọi chỗ, và dễ quên gỡ.

### Chiều hãng gọi ứng dụng

Điền địa chỉ webhook và khoá bí mật ở màn cấu hình của từng hãng, hoặc qua API điều khiển. Khoá thử được sinh ngẫu nhiên ở lần chạy đầu và lưu trong thư mục `.sim`, thư mục này không đưa vào git.

Mặc định chỉ gửi webhook tới máy này. Muốn gửi tới địa chỉ khác, ví dụ một container, phải liệt kê tên máy trong `SIM_WEBHOOK_HOSTS`. Ở chế độ công khai, **chỉ** các tên máy được liệt kê mới nhận, kể cả loopback.

## 4. Năm chế độ

Mỗi hãng có chế độ riêng. Đặt được "chỉ lần tới" hoặc "đến khi đổi lại".

| Chế độ        | Ứng dụng gọi API                   | Webhook gửi tới ứng dụng                    |
| ------------- | ---------------------------------- | ------------------------------------------- |
| Bình thường   | Trả lời ngay                       | Gửi một lần                                 |
| Gửi trùng     | Không đổi                          | Gửi hai lần, cùng mã sự kiện, cùng nội dung |
| Chậm 10 giây  | Chờ 10 giây rồi trả lời            | Chờ 10 giây rồi gửi                         |
| Lỗi 500       | Trả lỗi 500 theo dạng của hãng     | Không đổi                                   |
| Hết hạn token | Trả lỗi hết hạn theo dạng của hãng | Không đổi                                   |

**Lỗi 500 có hai kiểu.** Kiểu mặc định là hãng chưa làm gì. Kiểu thứ hai là hãng đã làm xong rồi mới báo lỗi, ví dụ tin đã gửi nhưng ứng dụng nhận về 500. Kiểu này bắt lỗi gửi tin hai lần hoặc đăng bài hai lần.

**Hết hạn token** làm hỏng token đang dùng. Với hãng có làm mới token, ứng dụng đổi được token mới rồi chạy tiếp, nên thử được cả vòng. Với hãng không có, chế độ này giữ đến khi đổi lại.

**Khi ứng dụng trả lỗi cho webhook,** bộ giả lập gửi lại theo lịch thật của hãng đó, ghi từng lần vào nhật ký. Có thể chọn tốc độ thật, nhanh gấp 60, hoặc bấm "gửi lại ngay".

## 5. Màn hình

**Đã có:** trang giới thiệu công khai; đăng ký, đăng nhập; trang tổng quan, hồ sơ, nhật ký; trang tạo khoá cho trợ lý AI; với mỗi hãng: tab thử hành động, tab cài đặt, chế độ, tốc độ gửi lại, tua đồng hồ, những gì ứng dụng đã nhận; trang xin quyền của hãng có nút cho phép và từ chối.

**Chưa làm:** cửa sổ giống màn hình thật của từng hãng (giao dịch, chat, trang, lịch, video, tin mẫu). Hiện làm những việc này bằng form trên trang của hãng hoặc hành động `POST /_sim/<hãng>/<tên>`. Danh sách màn hình theo từng hãng ở các mục 8 đến 12 là kế hoạch.

Khung dự kiến:

Khung chung, giống nhau ở mọi hãng:

```text
+--------------------------------------------------------------+
| api-sim [GIẢ LẬP: không phải trang thật của hãng] Tiệm An |
+-----------+--------------------------------------------------+
| SePay | |
| Facebook | |
| Google | màn hình của hãng đang chọn |
| TikTok | |
| Zalo | |
| Telegram | |
+-----------+--------------------------------------------------+
| [Bình thường] [Trùng] [Chậm 10s] [Lỗi 500] [Hết hạn] [Xoá] |
| 14:02:11 webhook SePay -> ứng dụng 200 84 ms |
| 14:02:12 API GET /userapi/transactions/list 200 |
+--------------------------------------------------------------+
```

- **Nhật ký** bấm mở được từng dòng để xem header, nội dung gửi, nội dung trả lời và chuỗi đã ký. Token và khoá chỉ hiện bốn ký tự cuối.
- **Chuyện gì đã xảy ra** luôn được nói rõ: webhook bị từ chối thì ghi lý do (sai trạng thái, sai nội dung, quá giờ, không kết nối được) và lần gửi lại kế tiếp.
- **Chưa cấu hình** webhook thì màn hình của hãng nói thẳng và dẫn tới chỗ điền, không im lặng.
- Dùng được ở bề ngang 1440 và 390 điểm ảnh. Tiếng Việt trước, tiếng Anh sau.

## 6. Điều khiển qua HTTP

Mọi thao tác trên màn hình đều đi qua API này, nên test làm được đúng những gì người bấm được.

| Lệnh                                                               | Việc                                                                               |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `GET /_sim/health`                                                 | Đã sẵn sàng chưa, phiên bản nào (không cần token)                                  |
| `GET /_sim/origins`, `GET /_sim/vendors`                           | Bảng đổi tên miền ở mục 3; danh sách hãng                                          |
| `GET`, `POST /_sim/profiles`, `PATCH`, `DELETE /_sim/profiles/:id` | Xem, tạo, sửa, xoá hồ sơ                                                           |
| `GET /_sim/state/:vendor`                                          | Toàn bộ dữ liệu hiện có của hãng                                                   |
| `PUT /_sim/app/:vendor`                                            | Địa chỉ webhook, khoá, tuỳ chọn                                                    |
| `PUT /_sim/mode/:vendor`, `PUT /_sim/retry-speed/:vendor`          | Chế độ; tốc độ gửi lại                                                             |
| `/_sim/shops`, `/_sim/world`                                       | [Cửa hàng](./shops.md): tối đa 10, khoá và dữ liệu riêng ở mỗi hãng; nạp, lưu tệp  |
| `POST /_sim/reset`                                                 | Xoá tất cả, một hãng hoặc một cửa hàng, về tệp đã nạp hoặc dữ liệu mẫu             |
| `GET`, `POST /_sim/clock`                                          | Xem, tua đồng hồ                                                                   |
| `GET /_sim/log`                                                    | Nhật ký, lọc theo hãng, loại, chữ và lỗi; `after`, `before` để đi qua các trang    |
| `POST /_sim/deliveries/:id/replay`                                 | Gửi lại một webhook                                                                |
| `POST /_sim/:vendor/:action`                                       | Việc người dùng làm ở hãng: chuyển khoản, nhắn tin, bình luận, đồng ý cấp quyền... |

Mọi lệnh trừ `health` cần `Authorization: Bearer <access token>`. Lệnh hành động trả `deliveryIds`, để test chờ đúng webhook đó. Danh sách hành động từng hãng ở [trang tài liệu](./control-api.md).

Dùng trong test:

```ts
// sim: lớp gọi HTTP của bạn, đã gắn header Authorization
await sim.put("/_sim/mode/sepay", { mode: "duplicate", times: 1 })
await sim.post("/_sim/sepay/transfers", { amount: 250000, content: "DH1024" })
// ứng dụng phải ghi nhận đúng một khoản
```

## 7. Luật an toàn

Một bản sao giống hệt trang đăng nhập Google hay Facebook đặt công khai thì dùng được làm công cụ lừa đảo, và repo sẽ bị gỡ. Các luật dưới đây bắt buộc với mọi thay đổi, và có test riêng.

1. **Câu "GIẢ LẬP: không phải trang thật của hãng" luôn hiện** trên mọi màn hình trừ các trang Preview (`/preview` và `/<hãng>/preview`). Không có cấu hình nào tắt được, không có nút đóng. Trong ứng dụng, câu này nằm ở thanh trên cùng, trên điện thoại là dòng ngay dưới tên trang. Ở trang giới thiệu, trang đăng nhập và các trang cấp quyền, nó là một dải ngang trên cùng. Trang Preview không có câu này: nó nằm trong thanh của api-sim, có logo và tên, và không có ô nào để nhập mật khẩu, OTP hay số thẻ. Trang Cấu hình của các hãng và các trang cấp quyền thì luôn có. Tiêu đề tab của mọi trang bắt đầu bằng "[api-sim]", của trang cấp quyền bằng "[Giả lập]".
2. **Không có ô mật khẩu, OTP hay số thẻ trên màn hình của hãng.** Đăng nhập ở đó là chọn một hồ sơ. Ô mật khẩu chỉ có ở trang đăng nhập của chính bộ giả lập, trang này không giống hãng nào.
3. **Logo của hãng chỉ để nhận ra hãng.** Nó đứng cạnh tên hãng, đúng hình và màu của chủ nó, không bao giờ thay cho logo của api-sim. Không chép phông chữ hay ảnh của hãng. Điện thoại ở các trang Preview theo đúng số đo màn hình của hãng, tự vẽ tay, nội dung là bịa; ngoài đó không trang nào chép nguyên trang của hãng. Màn cấp quyền có logo hãng thì vẫn có dải "Giả lập", dòng "Xin quyền giả lập" và không có ô nào để nhập mật khẩu, OTP hay số thẻ.
4. **Mặc định chỉ nghe ở `127.0.0.1`**, trừ khi người vận hành bật chế độ công khai. Từ chối yêu cầu có `Host` lạ, để trang web khác không lợi dụng trình duyệt gọi vào. Cổng của một hãng nhận thêm tên miền thật của chính hãng đó, vì có ứng dụng đổi địa chỉ nhưng giữ nguyên `Host`. Mở ra mạng ngoài phải bật rõ và có cảnh báo.
5. **API điều khiển đòi token của một tài khoản** (trừ `health`), và từ chối trình duyệt gọi từ trang khác.
6. **Webhook không bao giờ gửi tới tên miền thật** của các hãng.
7. **Dữ liệu mẫu là bịa.** Email dùng `example.test`, số tài khoản và tên người không có thật.
8. **Trước mỗi lần đẩy code,** quét cả file lẫn lịch sử git để tìm khoá, token và dữ liệu người thật.

Bản chạy trên mạng là tuỳ chọn (xem [chế độ công khai](#chế-độ-công-khai)); các luật trên áp dụng cho cả bản đó.

## 8. SePay

Nguồn: [webhook](https://docs.sepay.vn/tich-hop-webhooks.html), [xác thực](https://developer.sepay.vn/en/sepay-webhooks/xac-thuc), [xử lý lỗi](https://developer.sepay.vn/en/sepay-webhooks/xu-ly-loi), [API giao dịch](https://docs.sepay.vn/api-giao-dich.html), [API tài khoản](https://docs.sepay.vn/api-tai-khoan-ngan-hang.html), [giới hạn](https://docs.sepay.vn/gioi-thieu-api.html).

### API, thay cho `https://my.sepay.vn`

Header: `Authorization: Bearer <token>`.

| Đường dẫn                                                   | Tham số chính                                                                                                                                      |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /userapi/transactions/list`                            | `account_number`, `transaction_date_min`, `transaction_date_max`, `since_id`, `limit` (tối đa 5000), `reference_number`, `amount_in`, `amount_out` |
| `GET /userapi/transactions/details/{id}`                    |                                                                                                                                                    |
| `GET /userapi/transactions/count`                           | Các bộ lọc theo tài khoản, ngày và `since_id`                                                                                                      |
| `GET /userapi/bankaccounts/list`, `/details/{id}`, `/count` |                                                                                                                                                    |

Các điểm dễ sai cần làm đúng:

- Trong API, `id` và số tiền là **chuỗi** (`"250000.00"`). Trong webhook, chúng là **số**.
- `since_id` lấy cả giao dịch có mã bằng giá trị đó.
- Quá 2 lần gọi mỗi giây thì trả 429 kèm header `x-sepay-userapi-retry-after`.

### Webhook

Nội dung gồm `id`, `gateway`, `transactionDate` (giờ Việt Nam), `accountNumber`, `subAccount`, `code`, `content`, `transferType`, `description`, `transferAmount`, `accumulated`, `referenceCode`. Không tìm thấy mã thanh toán thì `code` là `null`, không phải chuỗi rỗng.

| Cách xác thực | Header                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------- |
| Không có      |                                                                                                |
| API Key       | `Authorization: Apikey <khoá>`                                                                 |
| HMAC-SHA256   | `X-SePay-Signature: sha256=<hex>` và `X-SePay-Timestamp`, ký trên `<timestamp>.<nội dung gốc>` |
| OAuth 2.0     | Làm sau, tài liệu còn mâu thuẫn về mã 200 và 201                                               |

- **Thành công** khi ứng dụng trả 200 hoặc 201, kèm đúng `{"success": true}`, trong 30 giây.
- **Gửi lại** tối đa 7 lần, cách nhau 1, 1, 2, 3, 5, 8, 13 phút. Lỗi kết nối và quá giờ luôn gửi lại. Mã ngoài 200 đến 299 chỉ gửi lại khi bật tuỳ chọn "tự gửi lại khi máy chủ lỗi".
- **Trả 200 nhưng sai nội dung** thì tính là thất bại và không gửi lại. Đây là lỗi tích hợp hay gặp, nên nhật ký phải nói rõ.

### Màn hình

1. **Giao dịch:** bảng thời gian, ngân hàng, số tài khoản, tiền vào, tiền ra, nội dung, mã thanh toán, trạng thái webhook.
2. **Khách chuyển khoản:** chọn tài khoản nhận, nhập số tiền và nội dung, chọn tiền vào hoặc ra. Bấm gửi thì có giao dịch mới và bắn webhook. Màn này là của bộ giả lập, SePay thật không có ở chỗ này.
3. **Webhook:** địa chỉ, loại sự kiện, cách xác thực, tiền tố mã thanh toán, "bỏ qua nếu không có mã", nhật ký gửi và nút gửi lại.

## 9. Facebook và Instagram

Nguồn: [webhook Graph](https://developers.facebook.com/docs/graph-api/webhooks/getting-started), [webhook Messenger](https://developers.facebook.com/docs/messenger-platform/webhooks), [mã lỗi Messenger](https://developers.facebook.com/docs/messenger-platform/error-codes), [mã lỗi Graph](https://developers.facebook.com/docs/graph-api/guides/error-handling), [webhook Trang](https://developers.facebook.com/docs/graph-api/webhooks/reference/page), [ví dụ webhook Instagram](https://developers.facebook.com/documentation/instagram-platform/webhooks/examples), [đăng nhập](https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow), [gọi theo lô](https://developers.facebook.com/docs/graph-api/batch-requests).

### API, thay cho `https://graph.facebook.com`

Nhận mọi tiền tố phiên bản (`/v27.0/...`) và cả khi không có. Token nhận ở header `Authorization: Bearer` hoặc tham số `access_token`.

| Nhóm               | Đường dẫn                                                                                                        |
| ------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Tin nhắn           | `POST /{page}/messages`, `POST /me/messages`, gồm trả lời riêng qua `recipient.comment_id`                       |
| Hội thoại          | `GET /{page}/conversations`, có `platform=instagram` và `user_id`                                                |
| Người nhắn         | `GET /{psid}?fields=name,profile_pic`                                                                            |
| Bài viết           | `POST /{page}/feed`, `/photos`, `/videos`; `GET /{page}/feed`, `/published_posts`; đăng hẹn giờ và bài nhiều ảnh |
| Bình luận          | `GET` và `POST /{object}/comments`, `POST /{comment}` để ẩn hoặc sửa, `DELETE /{comment}`                        |
| Trang              | `GET /{page}`, `GET`, `POST` và `DELETE /{page}/subscribed_apps`                                                 |
| Token              | `GET /debug_token`, `GET /me/accounts`, `GET /oauth/access_token`                                                |
| Gọi theo lô        | `POST /` với `batch`, tối đa 50, có tham chiếu `{result=tên:$.id}`                                               |
| Instagram          | `POST /{ig}/media`, `/media_publish`, `GET /{container}?fields=status_code`, `GET` và `POST /{comment}/replies`  |
| Khách từ quảng cáo | `GET /{page}/leadgen_forms`, `/{form}/leads`, `/{lead}`                                                          |

Phần khó nhất là tham số `fields` lồng nhau, ví dụ `id,comments.filter(stream).limit(25){id,message,from}`. Nó cần một bộ đọc riêng, dùng chung cho mọi đường dẫn, và có test riêng.

Lỗi luôn theo dạng `{"error":{"message","type","code","error_subcode","fbtrace_id"}}`:

| Tình huống              | Mã                  |
| ----------------------- | ------------------- |
| Hết hạn token           | 190, mã phụ 463     |
| Không có đối tượng      | 100, mã phụ 33      |
| Nhắn ngoài khung 24 giờ | 10, mã phụ 2534022  |
| Khách chặn Trang        | 551, mã phụ 1545041 |
| Thiếu quyền             | 200                 |
| Gọi quá nhiều           | 4, 32 hoặc 613      |

### Webhook

- **Xác minh địa chỉ:** gửi `GET` với `hub.mode`, `hub.verify_token`, `hub.challenge`, và chờ ứng dụng trả lại đúng `hub.challenge`.
- **Chữ ký:** `X-Hub-Signature-256: sha256=<hex>`, HMAC-SHA256 với App Secret. Phần chữ trong tài liệu nói ký trên bản đã đổi ký tự có dấu thành `\uXXXX`, còn code mẫu ký trên nội dung gốc. Bộ giả lập gửi sẵn nội dung ở dạng `\uXXXX`, nên hai cách tính cho cùng một chữ ký.
- **Chỉ gửi** khi ứng dụng đã đăng ký đúng trường (`messages`, `feed`, `message_echoes`, `leadgen`...).
- **Sự kiện:** tin chữ, tin có ảnh, tin Trang gửi (echo), đã nhận, đã xem; bài mới; bình luận thêm, sửa, xoá; tin và bình luận Instagram; khách từ quảng cáo.
- **Thời hạn trả lời** của Messenger là 5 giây.
- **Gửi lại:** gửi lại ngay, rồi thưa dần trong 36 giờ. Với Messenger, hỏng liên tục 1 giờ thì bị ngắt đăng ký. Meta không công bố từng mốc, nên lịch cụ thể là do bộ giả lập tự đặt, và màn hình ghi rõ như vậy.

### Ảnh thật

Khách gửi được ảnh JPEG hoặc PNG tối đa 1 MB (trường `picture`, data URL). Webhook chỉ mang URL; ứng dụng tải ảnh sau.

**Chưa làm:** ngắt đăng ký Messenger sau 1 giờ hỏng liên tục.

### Màn hình

1. **Messenger:** danh sách hội thoại bên trái, khung chat bên phải. Bạn gõ với vai khách, thấy Trang trả lời. Đổi được khách, chặn Trang, tua qua 24 giờ.
2. **Trang:** bài viết và bình luận. Bạn bình luận, sửa, xoá với vai khách, thấy ứng dụng trả lời hoặc ẩn.
3. **Instagram:** tin nhắn trực tiếp, bài đăng và bình luận.
4. **Đăng nhập:** chọn tài khoản mẫu, chọn Trang, xem các quyền được xin, cho phép hoặc từ chối.
5. **Cấu hình app:** App ID, App Secret, mã xác minh, địa chỉ webhook, các trường đăng ký.

## 10. Google

Nguồn: [OAuth cho web](https://developers.google.com/identity/protocols/oauth2/web-server), [báo thay đổi lịch](https://developers.google.com/workspace/calendar/api/guides/push), [lỗi Calendar](https://developers.google.com/workspace/calendar/api/guides/errors).

### API

| Nhóm           | Tên miền thật           | Đường dẫn                                                                                          |
| -------------- | ----------------------- | -------------------------------------------------------------------------------------------------- |
| Đăng nhập      | `accounts.google.com`   | `GET /o/oauth2/v2/auth`                                                                            |
| Token          | `oauth2.googleapis.com` | `POST /token`                                                                                      |
| Kiểm tra token | `www.googleapis.com`    | `GET /oauth2/v3/tokeninfo`                                                                         |
| Calendar       | `www.googleapis.com`    | `/calendar/v3`: danh sách lịch, tạo, sửa, xoá sự kiện, `freeBusy`, `events/watch`, `channels/stop` |
| Drive          | `www.googleapis.com`    | `/drive/v3`: `about`, danh sách, tạo, đọc, tải và xuất file, `changes`                             |
| Sheets         | `sheets.googleapis.com` | `/v4/spreadsheets/{id}/values/{range}` đọc, và `:append`                                           |
| Đánh giá       | `mybusiness*`, ba miền  | Tài khoản, địa điểm, danh sách đánh giá, trả lời và xoá câu trả lời                                |

- Chỉ trả `refresh_token` khi xin `access_type=offline`.
- Từ chối thì quay về với `error=access_denied`.
- Mã hoặc refresh token hỏng thì trả 400 `invalid_grant`.
- Token hết hạn thì trả 401 với lý do `authError`.
- Gọi API thiếu quyền đã cho phép thì trả 403. Nhờ vậy phát hiện được ứng dụng xin thiếu quyền.

### Webhook

Lịch thay đổi thì gửi `POST` không có nội dung, thông tin nằm ở các header `X-Goog-Channel-ID`, `X-Goog-Resource-State`, `X-Goog-Message-Number`... Tin đầu tiên có trạng thái `sync`. Google không ký, ứng dụng nhận ra bằng `X-Goog-Channel-Token`. Kênh hết hạn thì không tự gia hạn.

Google thật bắt buộc địa chỉ nhận là HTTPS. Bộ giả lập nhận cả HTTP. **Chưa làm:** ghi cảnh báo vào nhật ký khi địa chỉ là HTTP.

### Màn hình

1. **Chọn tài khoản:** ba tài khoản mẫu, không có ô nhập email hay mật khẩu.
2. **Xin quyền:** từng quyền ứng dụng xin, kèm lời giải thích, tích được từng cái, cho phép hoặc từ chối.
3. **Calendar:** lịch tuần, sự kiện ứng dụng vừa tạo được làm nổi. Kéo hoặc xoá sự kiện để thử chiều ngược lại.
4. **Sheets:** bảng ô, dòng ứng dụng vừa ghi được làm nổi. Sửa tay được.
5. **Drive:** danh sách file, xem trước file chữ và ảnh.

## 11. TikTok

Nguồn: [xác minh webhook](https://developers.tiktok.com/doc/webhooks-verification), [tổng quan webhook](https://developers.tiktok.com/doc/webhooks-overview), [sự kiện](https://developers.tiktok.com/doc/webhooks-events), [đăng nhập](https://developers.tiktok.com/doc/login-kit-web), [token](https://developers.tiktok.com/doc/oauth-user-access-token-management), [đăng video](https://developers.tiktok.com/doc/content-posting-api-reference-direct-post), [trạng thái](https://developers.tiktok.com/doc/content-posting-api-reference-get-video-status).

### API

| Nhóm                           | Đường dẫn                                                                                           |
| ------------------------------ | --------------------------------------------------------------------------------------------------- |
| Đăng nhập, ở `www.tiktok.com`  | `GET /v2/auth/authorize/`                                                                           |
| Token, ở `open.tiktokapis.com` | `POST /v2/oauth/token/`                                                                             |
| Người dùng                     | `GET /v2/user/info/`                                                                                |
| Video                          | `POST /v2/video/list/`, `/v2/video/query/`                                                          |
| Đăng                           | `POST /v2/post/publish/creator_info/query/`, `/video/init/`, `/inbox/video/init/`, `/status/fetch/` |

- Access token sống 2 giờ, refresh token 180 ngày. Làm mới xong thì refresh token cũ hỏng ngay.
- Quyền ngăn cách bằng dấu phẩy, tham số tên `client_key`, không phải `client_id`.
- Trả lời theo dạng `{"data":{},"error":{"code":"ok","message":"","log_id":""}}`. Hết hạn token là 401 `access_token_invalid`.
- Đăng video đi qua các trạng thái `PROCESSING_UPLOAD` hoặc `PROCESSING_DOWNLOAD`, rồi `PUBLISH_COMPLETE` hoặc `FAILED` kèm lý do. Chọn được lý do hỏng trên màn hình.
- App chưa được duyệt chỉ đăng được video riêng tư. Có nút bật tắt để thử cả hai.

### Webhook

Header `TikTok-Signature: t=<giây>,s=<hex>`, HMAC-SHA256 với `client_secret` trên `<giây>.<nội dung gốc>`. Trường `content` là một chuỗi JSON nằm trong JSON. Sự kiện: `authorization.removed`, `video.upload.failed`, `video.publish.completed`. Ứng dụng phải trả 200. Hỏng thì gửi lại thưa dần trong 72 giờ, các mốc cụ thể không được công bố.

### Màn hình

1. **Cho phép ứng dụng:** chọn tài khoản mẫu, xem quyền, cho phép hoặc từ chối.
2. **Trang cá nhân:** lưới video đã đăng, mở một video để xem lời, chế độ hiển thị và số liệu.
3. **Hàng đợi đăng:** từng video đang ở trạng thái nào, nút cho hoàn tất hoặc cho hỏng.
4. **Ứng dụng đã kết nối:** gỡ quyền để bắn `authorization.removed`.

## 12. Zalo

Nguồn: [webhook](https://developers.zalo.me/docs/official-account/webhook/tong-quan), [sự kiện tin nhắn](https://developers.zalo.me/docs/official-account/webhook/tin-nhan/su-kien-nguoi-dung-gui-tin-nhan), [cấp quyền](https://developers.zalo.me/docs/official-account/bat-dau/xac-thuc-va-uy-quyen-cho-ung-dung-new), [gửi tin tư vấn](https://developers.zalo.me/docs/official-account/tin-nhan/tin-tu-van/gui-tin-tu-van-dang-van-ban), [gửi ZNS](https://developers.zalo.me/docs/zalo-notification-service/gui-tin-zns/gui-zns).

### API

| Nhóm        | Tên miền thật              | Đường dẫn                                                                          |
| ----------- | -------------------------- | ---------------------------------------------------------------------------------- |
| Cấp quyền   | `oauth.zaloapp.com`        | `GET /v4/oa/permission`                                                            |
| Token       | `oauth.zaloapp.com`        | `POST /v4/oa/access_token`, khoá ở header `secret_key`                             |
| OA và khách | `openapi.zalo.me`          | `GET /v2.0/oa/getoa`, `GET /v3.0/oa/user/detail`                                   |
| Gửi tin     | `openapi.zalo.me`          | `POST /v3.0/oa/message/cs`                                                         |
| Tin mẫu     | `business.openapi.zalo.me` | `POST /message/template`, `GET /message/status`, `/message/quota`, `/template/all` |

- Token nằm ở header `access_token`, không phải `Authorization`.
- Mã cấp quyền dùng một lần, sống 10 phút, kiểm tra PKCE. Callback nhận `code` và `oa_id`.
- Access token sống 25 giờ, `expires_in` là chuỗi `"90000"`. Refresh token dùng một lần, sống 3 tháng. Có token mới thì token cũ hỏng ngay. Hai tiến trình cùng làm mới sẽ có một bên hỏng, đây là lỗi thật nên bộ giả lập phải tạo lại được.
- Trả lời theo dạng `{"error":0,"message":"Success","data":{}}`.
- **ZNS đã đổi:** từ 01/01/2026 dịch vụ này được gộp vào ZBS Template Message và trang tài liệu cũ không còn cập nhật. Phải đọc tài liệu mới trước khi viết phần tin mẫu.

### Webhook

- Header `X-ZEvent-Signature`, giá trị là SHA-256 của `appId + nội dung + timestamp + OA secret key`. Đây là băm thường, không phải HMAC.
- `timestamp` trong nội dung là chuỗi, tính bằng mili giây.
- Ứng dụng phải trả 200 trong 2 giây.
- Gửi lại khi không mở được kết nối: sau 30 giây, 5 phút, 15 phút, 30 phút, 1 giờ, thêm header `num_retry`. Vẫn hỏng thì ứng dụng bị ngắt đăng ký.
- Sự kiện: khách gửi chữ, ảnh, sticker, file, vị trí...; báo đã nhận tin mẫu.
- Ảnh thật: như mục 9, trường `picture`, tối đa 1 MB, webhook chỉ mang URL.

**Chưa làm:** ngắt đăng ký khi vẫn hỏng.

### Màn hình

1. **Chat với OA:** gõ với vai khách, thấy OA trả lời, gửi được ảnh, sticker và file.
2. **Tin mẫu:** điện thoại của khách hiện tin mẫu với dữ liệu ứng dụng đã điền, kèm trạng thái đã nhận.
3. **Cấp quyền:** chọn OA mẫu, xem quyền, cho phép hoặc từ chối.
4. **Cấu hình app:** App ID, khoá, địa chỉ webhook, sự kiện đăng ký.

## 13. Thứ tự làm và tiêu chí xong

| Chặng                        | Đã có                                                                                    | Chưa làm                                                                            |
| ---------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 0. Khung chung               | Cổng hãng, kho dữ liệu, nhật ký, đồng hồ, webhook và gửi lại, năm chế độ, API điều khiển | Câu "Giả lập" và khung theo đúng mọi tiêu chí chưa được kiểm lại trên bản chạy thật |
| 1. SePay, Facebook/Instagram | API, webhook, đăng nhập, form hành động, trang xin quyền                                 | Cửa sổ của hãng, ảnh chụp trong README, ứng dụng mẫu                                |
| 2. Google                    | API, webhook, đăng nhập, form hành động, trang xin quyền                                 | Cửa sổ Calendar, Sheets, Drive                                                      |
| 3. TikTok                    | API, webhook, đăng nhập, form hành động, trang xin quyền                                 | Cửa sổ của hãng                                                                     |
| 4. Zalo                      | API, webhook, cấp quyền, tin mẫu, form hành động, trang xin quyền                        | Cửa sổ của hãng; đối chiếu tài liệu ZBS mới                                         |
| 5. Telegram                  | Bot API, `getUpdates`, webhook, nhóm có chế độ riêng tư, form hành động                  | Màn hình chat; các phương thức khác; nhiều bot                                      |
| 6. Hãng tiếp theo            |                                                                                          | Toàn bộ                                                                             |

Tiêu chí của từng chặng:

### Chặng 0: khung chung

Máy chủ nhiều cổng, kho dữ liệu, nhật ký, đồng hồ, gửi webhook và gửi lại, năm chế độ, API điều khiển, khung màn hình có câu "Giả lập".

Xong khi: một hãng rỗng chạy được qua toàn bộ khung, và các test an toàn ở [mục 14](#14-kiểm-thử) đều qua.

### Chặng 1: SePay và Facebook/Instagram

Làm SePay trước vì nhỏ, để kiểm tra khung. Rồi tới Messenger, bài viết và bình luận, đăng nhập, Instagram, khách từ quảng cáo.

Xong khi:

- Một lệnh là chạy.
- SePay và Facebook dùng được cả qua API lẫn màn hình.
- Năm chế độ đều chạy với hai hãng này.
- Có test cho chữ ký, gửi trùng, chậm và hết hạn token.
- Có `README.md` hướng dẫn chạy và nối ứng dụng, kèm ảnh chụp màn hình.
- Một ứng dụng mẫu nhỏ (**chưa làm**) nhận webhook và trả lời, để người mới thấy cả vòng.

### Chặng 2: Google

Xong khi đăng nhập, từ chối, làm mới token đều chạy, và thấy được trên màn hình những gì ứng dụng ghi vào Calendar, Sheets và Drive.

### Chặng 3: TikTok

Xong khi một video đi từ lúc gửi tới lúc đăng xong, có webhook, và thử được từng lý do hỏng.

### Chặng 4: Zalo

Đọc tài liệu ZBS Template Message trước. Xong khi chat hai chiều chạy, tin mẫu hiện đúng, và tạo lại được lỗi hai bên cùng làm mới token.

### Chặng 5: Telegram

Xong khi một bot dùng thư viện Bot API chạy được cả hai kiểu nhận update (`getUpdates` và webhook), gửi được ảnh, nhận được nút bấm, sửa được tin, và chế độ riêng tư trong nhóm đúng như tài liệu. Chi tiết và các giả định: [trang Telegram](./vendors/telegram.md).

### Chặng 6: hãng tiếp theo

Chọn ở [mục 16](#16-các-hãng-có-thể-làm-tiếp) sau khi dùng thật bốn chặng đầu.

### Đón người đóng góp

Repo đã công khai với giấy phép MIT. Sau chặng 1, trước khi giới thiệu rộng: viết `README.md` song ngữ, hướng dẫn đóng góp và cách thêm một hãng mới, bật kiểm tra tự động cho mỗi thay đổi.

## 14. Kiểm thử

| Loại          | Kiểm tra gì                                                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Hình dạng API | Tên trường, kiểu dữ liệu và mã trạng thái đúng theo tài liệu, mỗi test ghi link nguồn                                                 |
| Chữ ký        | Tính lại bằng đoạn code mẫu trong tài liệu của hãng, không dùng chung hàm ký của bộ giả lập                                           |
| Năm chế độ    | Từng hãng, từng chế độ, cả hai chiều                                                                                                  |
| Gửi lại       | Đúng số lần, đúng khoảng cách, đúng điều kiện dừng, chạy bằng đồng hồ tua                                                             |
| Màn hình      | Bấm hết luồng chính ở hai kích thước                                                                                                  |
| An toàn       | Câu "Giả lập" có trên mọi trang trừ các trang Preview; không có ô `password`; `Host` lạ bị từ chối; webhook tới tên miền thật bị chặn |

Test chữ ký phải tự tính riêng. Nếu dùng chung hàm, hàm sai thì test vẫn qua.

## 15. Những điều chưa đối chiếu với hãng thật

Chưa có điều nào trong kế hoạch này được thử với hãng thật. Các chỗ dưới đây tài liệu bỏ trống hoặc tự mâu thuẫn, nên bộ giả lập phải chọn một cách và ghi rõ trong code.

| Hãng     | Chưa rõ                                                                  | Tạm chọn                                                  |
| -------- | ------------------------------------------------------------------------ | --------------------------------------------------------- |
| SePay    | Trạng thái và nội dung khi token sai                                     | 401, dạng giống các trả lời khác                          |
| SePay    | Độ lệch thời gian cho phép của chữ ký                                    | Không quyết định thay ứng dụng; code mẫu dùng 5 phút      |
| SePay    | OAuth 2.0 cần 200 hay 201                                                | Để sau                                                    |
| Meta     | Mã HTTP đi kèm từng mã lỗi                                               | 400 cho lỗi token và tham số, 403 cho thiếu quyền         |
| Meta     | Còn gửi chữ ký SHA-1 cũ hay không                                        | Không gửi                                                 |
| Meta     | Sửa và xoá bình luận dùng `edit` hay `edited`, `remove` hay `delete`     | `edited` và `remove`                                      |
| Meta     | Mã bình luận Instagram nằm ở `id` hay `comment_id`                       | Theo kiểu đăng nhập, chọn được                            |
| Meta     | Các mốc gửi lại cụ thể                                                   | Tự đặt                                                    |
| Google   | Các mốc gửi lại của thông báo lịch                                       | Tự đặt                                                    |
| Google   | Câu trả lời của chủ có làm đổi `updateTime` của đánh giá không           | Không đổi                                                 |
| TikTok   | Các mốc gửi lại; thời hạn token trong ví dụ khác với phần chữ            | Tự đặt; theo phần chữ                                     |
| TikTok   | `post.publish.failed` có nhắc tới nhưng không có trong danh sách sự kiện | Chưa gửi                                                  |
| Zalo     | Giá trị chữ ký có tiền tố `mac=` hay không                               | Có, đổi được                                              |
| Zalo     | Mã lỗi khi hết hạn token                                                 | `-216` và `-220`, là suy đoán                             |
| Zalo     | Tin mẫu sau khi chuyển sang ZBS                                          | Đã viết theo tài liệu cũ; **chưa** đối chiếu tài liệu mới |
| Telegram | Hạn chờ và lịch gửi lại webhook; mã và câu của từng lỗi                  | Tự đặt, liệt kê ở [trang Telegram](./vendors/telegram.md) |

Tài liệu đọc ngày 28/12/2026. Ai có tài khoản thật và thấy khác, hãy mở một issue kèm yêu cầu và trả lời đã xoá thông tin riêng.

## 16. Các hãng có thể làm tiếp

Xếp theo mức hữu ích dự kiến với cửa hàng ở Việt Nam. Chưa chọn, chưa đọc tài liệu.

| Ưu tiên | Hãng                    | Lý do                                                         |
| ------- | ----------------------- | ------------------------------------------------------------- |
| 1       | payOS, VNPay, MoMo      | Cùng luồng tiền với SePay, có trang thanh toán và báo kết quả |
| 2       | GHN, GHTK               | Nối tiếp thanh toán: tạo đơn, đổi trạng thái giao hàng        |
| 3       | Email                   | Đơn giản, hay dùng để báo cho chủ cửa hàng                    |
| 4       | KiotViet, Haravan, Sapo | Nhiều dữ liệu cần dựng: hàng hoá, kho, đơn                    |
| 5       | YouTube                 | Dùng lại được đăng nhập Google                                |

## 17. Việc đã quyết và còn lại

Đã quyết ngày 28/12/2026:

- **Giấy phép:** MIT, xem [giấy phép](https://github.com/starci183/api-sim/blob/main/LICENSE).
- **Repo công khai** ngay từ giai đoạn kế hoạch.

Còn lại:

- **Phát hành lên npm.** Đề xuất chưa làm. Tải repo về chạy là đủ cho giai đoạn đầu.
