# KiotViet

Giả lập Public API của KiotViet bản bán lẻ và webhook của nó. KiotViet FnB là sản phẩm khác, không có ở đây. Cửa hàng mẫu tên gọi `tiemmau` có hai chi nhánh, ba hàng hoá, hai khách, một hóa đơn và một đơn đặt hàng.

Địa chỉ trên máy: `http://127.0.0.1:4917`. Công khai: `https://kiotviet.api-sim.starci.org`. Một cổng này thay cả `id.kiotviet.vn` (lấy token) lẫn `public.kiotapi.com` (API).

## Lấy khoá

Ở đây khoá có sẵn: mở **KiotViet** trên menu, tab **Cấu hình**, chép **Tên gian hàng**, **Client ID** và **Mã bảo mật**. Mỗi cửa hàng giả lập có bộ khoá riêng.

Với KiotViet thật, chủ gian hàng tự tạo khoá trong phần **Thiết lập cửa hàng**, mục **Kết nối API**, và gian hàng phải dùng gói dịch vụ có Public API (gói cao nhất).

`POST /connect/token`, `Content-Type: application/x-www-form-urlencoded`, thân `scopes=PublicApi.Access&grant_type=client_credentials&client_id=…&client_secret=…`. Token sống 24 giờ, không có refresh token. Mọi lời gọi API gửi hai header `Retailer: <tên gian hàng>` và `Authorization: Bearer <token>`.

Tên gian hàng (header `Retailer`, mặc định `tiemmau`) và tên chi nhánh trung tâm là tài khoản của cửa hàng ở KiotViet: mỗi cửa hàng một bộ, hai cửa hàng không trùng tên gian hàng.

| Khoá                | Trên màn hình             | Mặc định  | Ý nghĩa                                                     |
| ------------------- | ------------------------- | --------- | ----------------------------------------------------------- |
| `clientId`          | **Client ID**             | sinh sẵn  | `sim_kv_…`                                                  |
| `clientSecret`      | **Mã bảo mật**            | sinh sẵn  | `sim_ks_…`                                                  |
| `apiOn`             | **Kết nối API**           | `true`    | Tắt thì không cấp token, lời gọi nhận 401                   |
| `allowOrders`       | **Cho phép đặt hàng**     | `true`    | Tắt thì các lời gọi đơn đặt hàng nhận thông báo của thiết lập |
| `signatureKey`      | **Khoá ký**               | `decoded` | `decoded`: byte sau khi giải Base64; `text`: chuỗi Base64   |
| `signatureEncoding` | **Cách viết chữ ký**      | `hex`     | `hex` hoặc `base64`                                         |
| `signaturePrefix`   | **Tiền tố `sha256=`**     | `true`    | Có `sha256=` trước chữ ký                                   |

## Lời gọi

Danh sách phân trang bằng `currentItem` (từ 0) và `pageSize` (mặc định 20, tối đa 100), trả `total`, `pageSize`, `data`; nhận thêm `orderBy`, `orderDirection`, `lastModifiedFrom`.

| Phương thức và đường dẫn                                                              | Việc làm                                   |
| ------------------------------------------------------------------------------------- | ------------------------------------------ |
| `GET /branches`, `/users`, `/BankAccounts`, `/settings`, `/categories`                | Chi nhánh, nhân viên, tài khoản, thiết lập, nhóm hàng |
| `GET /products`, `/products/{id}`, `/products/code/{code}`, `/productOnHands`         | Hàng hoá và tồn kho (chỉ đọc)              |
| `GET /customers`, `/customers/{id}`, `/customers/code/{code}`, `/customers/group`     | Khách hàng và nhóm khách                   |
| `POST /customers`, `PUT /customers/{id}`, `DELETE /customers/{id}`                    | Thêm, sửa, xóa khách                       |
| `GET /invoices`, `/invoices/{id}`, `/invoices/code/{code}`, `POST /invoices`          | Hóa đơn                                    |
| `PUT /invoices/{id}`                                                                  | Sửa `status`, `soldById`, `description`    |
| `DELETE /invoices`                                                                    | Hủy; `id` và `isVoidPayment` nằm trong thân |
| `POST /payments`                                                                      | Thu nợ một hóa đơn                         |
| `GET /orders`, `/orders/{id}`, `/orders/code/{code}`, `POST`, `PUT`, `DELETE`         | Đơn đặt hàng; `makeInvoice: true` tạo luôn hóa đơn |
| `POST /webhooks`, `GET /webhooks`, `GET /webhooks/{id}`, `DELETE /webhooks/{id}`      | Đăng ký webhook                            |

## Webhook

KiotViet không có ô nhập địa chỉ webhook: app đăng ký bằng lời gọi, mỗi loại sự kiện một đăng ký. Giả lập từ chối đăng ký lần thứ hai cho cùng một loại; đây là điều chúng tôi tự đặt ra, tài liệu của KiotViet không nói.

```json
{ "Webhook": { "Type": "invoice.update", "Url": "http://127.0.0.1:3000/webhook", "IsActive": true, "Secret": "YS1tYWRlLXVwLXNlY3JldA==" } }
```

`Secret` là chuỗi ngẫu nhiên từ 8 ký tự, đã mã hoá Base64. Giả lập nhận cả địa chỉ `http` để thử trên máy.

| Loại               | Khi nào                                       |
| ------------------ | --------------------------------------------- |
| `invoice.update`   | Bán, hủy, sửa hóa đơn, thu nợ                 |
| `order.update`     | Đặt, sửa, hoàn thành, hủy đơn                 |
| `customer.update`  | Thêm, sửa khách; tổng tiền của khách đổi      |
| `customer.delete`  | Xóa khách; thân chỉ là `{"RemoveId":[…]}`     |
| `product.update`   | Đổi giá                                       |
| `stock.update`     | Bán, hủy, đặt hàng, nhập hàng                 |

Các loại còn lại của KiotViet đăng ký được nhưng giả lập không gửi. Thân dùng khoá PascalCase: `Id`, `Attempt`, `Notifications[{Action, Data[]}]`. Chữ ký nằm ở header `X-Hub-Signature`, là HMAC SHA-256 của đúng các byte thân với `Secret`; đăng ký không có `Secret` thì không có header. Trả 200 trong 5 giây là đã nhận; trả 400, 401, 403, 404 hoặc 405 thì không gửi lại.

## Hành động

Mở **KiotViet** trên menu, tab **Làm thử**, hoặc gọi `POST /_sim/kiotviet/<tên>`.

| Hành động         | Thân                                                            | Việc làm                |
| ----------------- | --------------------------------------------------------------- | ----------------------- |
| `sell`            | `{"branchId", "productId", "quantity", "customerId"?, "method"?}` | Thu ngân bán hàng       |
| `cancel-invoice`  | `{"invoiceId"}`                                                 | Hủy hóa đơn             |
| `take-order`      | `{"branchId", "productId", "quantity", "customerId"?}`          | Nhận đơn đặt            |
| `complete-order`  | `{"orderId"}`                                                   | Đơn thành hóa đơn       |
| `add-customer`    | `{"name", "contactNumber"?, "address"?, "comments"?}`           | Thêm khách              |
| `edit-customer`   | `{"customerId", "name"?, …}`                                    | Sửa khách               |
| `delete-customer` | `{"customerId"}`                                                | Xóa khách               |
| `change-price`    | `{"productId", "basePrice"}`                                    | Đổi giá                 |
| `receive-stock`   | `{"branchId", "productId", "quantity"}`                         | Nhập hàng               |

## Phần giả định

KiotViet không công bố các điều sau, giả lập tự chọn. Đừng coi một lần chạy đúng ở đây là bằng chứng cho KiotViet thật:

- **Chữ ký**: khoá HMAC là byte hay chuỗi Base64, chữ ký viết hex hay Base64, có tiền tố `sha256=` hay không. Vì vậy có ba lựa chọn ở **Cấu hình**. Nên bắt một lần giao thật từ gian hàng thật trước khi dùng.
- Thân và mã của lỗi (`responseStatus`), mã 429 khi quá 5000 lời gọi GET một giờ mỗi gian hàng, lỗi của lời gọi lấy token.
- Gửi lại tối đa hai lần, sau 1 phút và 10 phút; `Attempt` tăng 1, 2, 3 theo lần gửi (cách KiotViet thật đếm là giả định).
- `Action` có dạng `<loại>.<retailerId>`; số trạng thái đơn đặt hàng (1 phiếu tạm, 2 đang giao, 3 hoàn thành, 4 đã hủy); cách viết thời gian; cách viết tham số mảng.
- Đăng ký trùng loại bị từ chối.

## Chưa có

Giá bán theo bảng giá, ghi hàng hoá và nhóm hàng, lời gọi hàng loạt, nhà cung cấp, nhập hàng, chuyển kho, trả hàng, sổ quỹ, voucher, hóa đơn điện tử, giao vận, thanh toán QR. `PUT /invoices/{id}` chưa đổi được dòng hàng.

Nhãn hiệu và logo KiotViet thuộc chủ sở hữu của chúng.
