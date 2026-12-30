# Chạy trên máy

Có hai cách. Cách 1 chỉ cần Docker. Cách 2 dành cho người sửa mã.

## Cách 1: chỉ dùng Docker

```sh
docker compose -f .starcistacks/dev/app/infra/compose/local.yaml up --build --wait
```

Lệnh này chạy cơ sở dữ liệu, kho tệp, API và web. Khoá bí mật được sinh ở lần chạy đầu và nằm trong volume của Docker.

- Dừng: thay `up --build --wait` bằng `down`.
- Xoá cả tài khoản, dữ liệu và khoá: `down --volumes`.

## Cách 2: môi trường dev của StarCi

Cách này dành cho người sửa mã. Cần Node 22.13 trở lên, Docker, `sops` và `age`. Lệnh `npx starci app stack doctor --env dev/app` cho biết máy còn thiếu gì và cổng nào đang bận.

```sh
npm ci
npx starci app secret init --env dev/app --execute   # một lần: sinh và niêm phong khoá dev
npx starci app stack up --env dev/app --execute
```

Cơ sở dữ liệu và kho tệp chạy trong Docker. API và web được build rồi chạy trực tiếp trên máy; thêm `--watch` để chạy lại khi sửa mã. Các cổng giống cách 1. Khi xong, lệnh in địa chỉ; hãy mở web bằng `http://localhost:4900`.

- Xem kế hoạch mà không chạy gì: bỏ `--execute`.
- Trạng thái và nhật ký: `npx starci app stack status --env dev/app`, `npx starci app stack logs --env dev/app --service api`.
- Dừng: `npx starci app stack down --env dev/app --execute`. Dữ liệu và khoá được giữ.

`.sops.yaml` ghi khoá công khai niêm phong môi trường dev. Nếu bạn không giữ khoá riêng tương ứng và chỉ muốn dùng giả lập, hãy chọn cách 1.

## Các cổng

Tất cả nghe trên `127.0.0.1`.

| Cổng       | Cái gì trả lời                                      |
| ---------- | --------------------------------------------------- |
| 4900       | Màn hình web                                        |
| 4901       | API, gồm [API điều khiển](./control-api.md) `/_sim` |
| 4911       | SePay                                               |
| 4912       | Meta                                                |
| 4913       | Google                                              |
| 4914       | TikTok                                              |
| 4915       | Zalo                                                |
| 4916       | Telegram                                            |
| 4917 | KiotViet |
| 4918 | Haravan |
| 4919 | Sapo |
| 4920       | Dynamics 365                                               |
| 4990       | PostgreSQL                                          |
| 4993, 4994 | Kho tệp và bảng điều khiển của kho tệp              |

Mọi lời gọi `/_sim`, trừ `/_sim/health`, cần token của một tài khoản (xem [API điều khiển](./control-api.md#đăng-nhập-từ-script)). Cổng của các hãng không cần tài khoản api-sim, nên đừng mở chúng ra mạng ngoài.

## Đăng ký và đăng nhập

1. Mở <http://localhost:4900>, bấm nút mở công cụ để tới trang đăng nhập, rồi chọn đăng ký.
2. Nhập email và mật khẩu (ít nhất 8 ký tự). Đây là tài khoản của riêng api-sim, hãy đặt mật khẩu không dùng ở nơi khác.
3. Gửi form. Tài khoản dùng được ngay và bạn đã đăng nhập.

- Mỗi email chỉ có một tài khoản. Đăng ký lại bằng email đó sẽ bị từ chối.
- Không đặt lại được mật khẩu đã mất. Khi đó, hãy đăng ký tài khoản mới bằng email khác.
- api-sim không kiểm tra email có phải của bạn hay không. Nếu máy chủ bật đăng nhập Google và chủ thật của email đăng nhập bằng cách đó, tài khoản thuộc về họ: mật khẩu, các phiên đăng nhập và khoá truy cập tạo trước đó đều bị huỷ.

Biến `AUTH_SIGNUP_ALLOWED` giới hạn ai được đăng ký: để trống là ai cũng được, `none` là đóng, còn lại là danh sách email cách nhau bằng dấu phẩy. Khi có danh sách, đăng nhập bằng Google hay GitHub chỉ nhận các email đó; khi là `none` thì hai cách này đóng.

## Chọn hồ sơ

Hồ sơ là một "người dùng mẫu" đóng vai khách hàng trong giả lập. Sau khi đăng nhập, nếu chưa chọn hồ sơ, bạn được đưa đến trang hồ sơ. Bấm **Chọn** một hồ sơ có sẵn, hoặc bấm **Tạo hồ sơ**.

Năm hồ sơ mẫu có id `p-an`, `p-binh`, `p-chi`, `p-dung` và `p-em`.

## Kiểm tra nhanh

```sh
curl http://127.0.0.1:4901/_sim/health
```

Trả lời có `"status":"ok"`.

Bước tiếp theo: [trỏ ứng dụng vào giả lập](./connect.md).
