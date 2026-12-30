# Trỏ ứng dụng vào giả lập

Ứng dụng của bạn đang gọi địa chỉ thật, ví dụ `https://graph.facebook.com`. Bạn đổi phần gốc đó thành địa chỉ giả lập. Đường dẫn phía sau giữ nguyên.

## Cách 1: địa chỉ gốc theo từng hãng

Đặt địa chỉ gốc trong cấu hình của ứng dụng bạn, mỗi hãng một biến. Tên biến là của bạn, ví dụ:

```sh
META_API_BASE=http://127.0.0.1:4912
ZALO_API_BASE=http://127.0.0.1:4915
```

Một số hãng dùng nhiều tên máy. Trong giả lập, mọi tên máy của một hãng cùng trỏ về một cổng.

Thư viện chính thức của hãng thường gắn cứng tên máy. Hãy cấu hình base URL của thư viện nếu nó cho, hoặc gọi HTTP trực tiếp.

## Cách 2: bảng địa chỉ

Lời gọi này cần `$TOKEN`, xem [đăng nhập từ script](./control-api.md#đăng-nhập-từ-script).

Giả lập trả bảng "địa chỉ thật sang địa chỉ giả lập" tại `GET /_sim/origins`:

```sh
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/origins
```

Kết quả là một object: khoá là địa chỉ thật, giá trị là địa chỉ giả lập. Bộ kiểm thử có thể đọc bảng này và tự thay địa chỉ trong lớp HTTP của ứng dụng.

| Địa chỉ thật                                           | Trên máy                | Máy chủ công khai                     |
| ------------------------------------------------------ | ----------------------- | ------------------------------------- |
| `https://my.sepay.vn`                                  | `http://127.0.0.1:4911` | `https://sepay.api-sim.starci.org`    |
| `https://userapi.sepay.vn`                             | `http://127.0.0.1:4911` | `https://sepay.api-sim.starci.org`    |
| `https://graph.facebook.com`                           | `http://127.0.0.1:4912` | `https://meta.api-sim.starci.org`     |
| `https://www.facebook.com`                             | `http://127.0.0.1:4912` | `https://meta.api-sim.starci.org`     |
| `https://facebook.com`                                 | `http://127.0.0.1:4912` | `https://meta.api-sim.starci.org`     |
| `https://graph.instagram.com`                          | `http://127.0.0.1:4912` | `https://meta.api-sim.starci.org`     |
| `https://accounts.google.com`                          | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://oauth2.googleapis.com`                        | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://openidconnect.googleapis.com`                 | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://www.googleapis.com`                           | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://sheets.googleapis.com`                        | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://mybusinessaccountmanagement.googleapis.com`   | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://mybusinessbusinessinformation.googleapis.com` | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://mybusiness.googleapis.com`                    | `http://127.0.0.1:4913` | `https://google.api-sim.starci.org`   |
| `https://open.tiktokapis.com`                          | `http://127.0.0.1:4914` | `https://tiktok.api-sim.starci.org`   |
| `https://www.tiktok.com`                               | `http://127.0.0.1:4914` | `https://tiktok.api-sim.starci.org`   |
| `https://open-upload.tiktokapis.com`                   | `http://127.0.0.1:4914` | `https://tiktok.api-sim.starci.org`   |
| `https://openapi.zalo.me`                              | `http://127.0.0.1:4915` | `https://zalo.api-sim.starci.org`     |
| `https://oauth.zaloapp.com`                            | `http://127.0.0.1:4915` | `https://zalo.api-sim.starci.org`     |
| `https://business.openapi.zalo.me`                     | `http://127.0.0.1:4915` | `https://zalo.api-sim.starci.org`     |
| `https://api.connect.traveloka.com` | `http://127.0.0.1:4925` | `https://traveloka.api-sim.starci.org` |
| `https://receive-vendor-hotel.ctrip.com` | `http://127.0.0.1:4924` | `https://trip.api-sim.starci.org` |
| `https://gateway.fat.ctripqa.com` | `http://127.0.0.1:4924` | `https://trip.api-sim.starci.org` |
| `https://api.telegram.org`                             | `http://127.0.0.1:4916` | `https://telegram.api-sim.starci.org` |
| `https://supply.agoda.com`                             | `http://127.0.0.1:4923` | `https://agoda.api-sim.starci.org`    |
| `https://api.expediagroup.com`                         | `http://127.0.0.1:4926` | `https://expedia.api-sim.starci.org`  |
| `https://userapi.sepay.vn/v2`                          | `http://127.0.0.1:4911` | `https://sepay.api-sim.starci.org`    |
| `https://developer.misa.vn`                            | `http://127.0.0.1:4921` | `https://misa.api-sim.starci.org`     |
| `https://public.kiotapi.com` | `http://127.0.0.1:4917` | `https://kiotviet.api-sim.starci.org` |
| `https://id.kiotviet.vn` | `http://127.0.0.1:4917` | `https://kiotviet.api-sim.starci.org` |
| `https://apis.haravan.com` | `http://127.0.0.1:4918` | `https://haravan.api-sim.starci.org` |
| `https://accounts.haravan.com` | `http://127.0.0.1:4918` | `https://haravan.api-sim.starci.org` |
| `https://webhook.haravan.com` | `http://127.0.0.1:4918` | `https://haravan.api-sim.starci.org` |
| `https://<store>.mysapo.net` | `http://127.0.0.1:4919/<shop id>` | `https://sapo.api-sim.starci.org/<shop id>` |
| `https://login.microsoftonline.com`                    | `http://127.0.0.1:4920` | `https://dynamics365.api-sim.starci.org` |
| `https://<org>.crm.dynamics.com`                       | `http://127.0.0.1:4920` | `https://dynamics365.api-sim.starci.org` |

Cột cuối là địa chỉ của [máy chủ công khai](./server.md).

## Khoá và token

Đừng dùng khoá thật. Mỗi hãng có khoá thử riêng. Đọc chúng ở tab **Cấu hình** trên trang của hãng, hoặc:

```sh
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/sepay
```

Khoá nằm ở `settings.values`. Ví dụ trong các trang hãng dùng lệnh này.

## Kiểm tra tên máy

Cổng của hãng chỉ nhận header `Host` là `127.0.0.1`, `localhost`, `[::1]`, `SIM_PUBLIC_HOST`, tên máy thật của hãng đó hoặc `<hãng>.<SIM_VENDOR_DOMAIN>`. Tên khác bị trả `403 Forbidden: unknown Host`.
