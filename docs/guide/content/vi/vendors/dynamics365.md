# Dynamics 365 Sales

Giả lập phần Dataverse Web API (v9.0 đến v9.2) mà một màn hình bán hàng cần: token client credentials, khách tiềm năng, người liên hệ, công ty, cơ hội, theo dõi thay đổi và webhook.

Địa chỉ trên máy: `http://127.0.0.1:4920`. Công khai: `https://dynamics365.api-sim.starci.org`. Trỏ cả địa chỉ lấy token (thay cho `login.microsoftonline.com`) và địa chỉ môi trường (thay cho `<env>.crm.dynamics.com`) về đây.

## Lấy token

Với dịch vụ thật, quản trị viên của khách tự đăng ký ứng dụng trong Microsoft Entra ID và thêm nó làm application user của môi trường. Ở đây khoá đã sinh sẵn: mở **Dynamics 365**, tab **Cấu hình**.

```sh
curl http://127.0.0.1:4920/<tenantId>/oauth2/v2.0/token \
  -d grant_type=client_credentials -d client_id=<clientId> -d client_secret=<clientSecret> \
  -d scope=https://demo.crm.dynamics.com/.default
```

Kết quả có `token_type`, `expires_in` (3599) và `access_token`. Không có refresh token: hết hạn thì xin lại. `client_id` và `client_secret` cũng có thể gửi trong header Basic. Mọi lời gọi gửi `Authorization: Bearer <token>`.

## Cài đặt

| Khoá                               | Mặc định        | Ý nghĩa                                           |
| ---------------------------------- | --------------- | ------------------------------------------------- |
| `tenantId`                         | sinh sẵn        | Tenant trong địa chỉ lấy token                    |
| `clientId`, `clientSecret`         | sinh sẵn        | Thông tin đăng nhập của ứng dụng                  |
| `webhookAuth`                      | `WebhookKey`    | `WebhookKey`, `HttpHeader` hoặc `HttpQueryString` |
| `webhookAuthName`                  | `x-webhook-key` | Tên header hoặc tên tham số của hai kiểu sau      |
| `webhookKey`                       | sinh sẵn        | Khoá mà ứng dụng của bạn kiểm tra                 |
| `onCreate`, `onUpdate`, `onDelete` | `true`          | Bước đã đăng ký gửi thông điệp nào, cho mọi bảng  |

## Lời gọi

| Lời gọi                         | Kết quả                                                                                |
| ------------------------------- | -------------------------------------------------------------------------------------- |
| `GET WhoAmI`                    | Kiểm tra kết nối                                                                       |
| `GET <set>`, `GET <set>/$count` | `leads`, `contacts`, `accounts`, `opportunities`                                       |
| `GET <set>(<guid>)`             | Một bản ghi; `If-None-Match` đúng etag thì trả 304                                     |
| `POST <set>`                    | 204 kèm `OData-EntityId`, hoặc 201 kèm bản ghi khi có `Prefer: return=representation`  |
| `PATCH <set>(<guid>)`           | 204. Không có `If-Match` thì bản ghi chưa có sẽ được tạo. `If-Match: W/"n"` cũ thì 412 |
| `DELETE <set>(<guid>)`          | 204; các liên kết trỏ tới bản ghi được bỏ                                              |

Ghi liên kết bằng `"parentcustomerid_account@odata.bind": "accounts(<guid>)"`; đọc ra là `_parentcustomerid_value`. `"<navigation>": null` thì gỡ liên kết.

## Truy vấn hiểu được

`$select`; `$filter` với `eq ne gt ge lt le`, `and or not`, ngoặc đơn, `contains`, `startswith`, `endswith` (so chữ không phân biệt hoa thường); `$orderby`; `$top`; `$count=true`; `$expand` liên kết một bản ghi, một cấp, kèm `($select=...)`; `$skiptoken` và `$deltatoken` đúng như máy chủ đã đưa. `Prefer`: `odata.maxpagesize` (1 đến 5000), `odata.include-annotations`, `odata.track-changes`, `return=representation`.

Thứ Dataverse cũng từ chối thì trả **400** (`$skip`, `$search`, cột không có, `$filter` viết sai). Thứ Dataverse thật nhận mà api-sim chưa làm thì trả **501** với câu bắt đầu bằng `api-sim does not simulate:`, không bao giờ trả một kết quả khác đi: `$apply`, `any` và `all`, các hàm `Microsoft.Dynamics.CRM.*`, lọc xuyên qua liên kết, so cột với cột, ký tự đại diện trong chuỗi, parameter alias, mở rộng một tập hợp, `$batch`, `$metadata`, FetchXML, khoá thay thế, tạo lồng nhau, các entity set và cột chưa giữ.

Muốn biết api-sim đang giữ những cột nào, hãy đọc một bản ghi không kèm `$select`.

## Theo dõi thay đổi

Gọi kèm `Prefer: odata.track-changes`; trang cuối có `@odata.deltaLink`. Gọi lại đường dẫn đó sẽ nhận bản ghi mới và bản ghi đã sửa, rồi tới bản ghi đã xoá, rồi một đường dẫn mới. Không dùng được cùng `$filter`, `$orderby`, `$expand`, `$top`. Đường dẫn cũ hơn bảy ngày theo giờ giả lập thì trả 400 `0x80044352`: phải đọc lại từ đầu.

## Webhook

Điền **Địa chỉ webhook**. Nội dung là `RemoteExecutionContext` dạng JSON (thuộc tính là cặp `key`/`value`, ngày là `\/Date(ms)\/`), kèm các header `x-ms-dynamics-organization`, `x-ms-dynamics-entity-name`, `x-ms-dynamics-request-name` và `x-ms-correlation-request-id`. **Không có chữ ký**: hãy kiểm khoá. `WebhookKey` gửi `?code=<khoá>`. Trả 2xx trong 60 giây là thành công; chỉ 502, 503, 504 được gửi lại một lần.

## Hành động

| Hành động `POST /_sim/dynamics365/<tên>` | Nội dung                                                                | Thông điệp gửi đi                |
| ---------------------------------------- | ----------------------------------------------------------------------- | -------------------------------- |
| `web-lead`                               | `{"profileId", "subject"?, "company"?, "description"?}`                 | Create lead                      |
| `lead-status`                            | `{"leadId", "status"}`                                                  | Update lead                      |
| `qualify`                                | `{"leadId", "opportunity"?}`                                            | Create từng bản ghi, Update lead |
| `contact`, `account`                     | `{"contactId"?, ...}`, `{"accountId"?, ...}`                            | Create hoặc Update               |
| `deal`                                   | `{"opportunityId", "salesstage"?, "estimatedvalue"?, ...}`              | Update opportunity               |
| `close`                                  | `{"opportunityId", "outcome", "actualvalue"?}`                          | Update, kèm Win hoặc Lose        |
| `delete`                                 | `{"contactId"}` | Delete                           |

## Tình huống

Ba câu chuyện phát bằng một lần bấm (`GET /_sim/scenarios?vendor=dynamics365`): `dynamics365-won` khách tiềm năng mới rồi chốt được đơn, `dynamics365-lost` mất khách vào tay đối thủ, `dynamics365-contact` nhân viên sửa số điện thoại, app cập nhật lại người liên hệ rồi đọc thay đổi qua change tracking.

## Phần giả định

Tài liệu của Microsoft không nói các điểm sau nên trình giả lập tự chọn: sai secret thì trả 401 `invalid_client`; câu báo lỗi và phần lớn mã lỗi; mã HTTP đi với từng mã; lần gửi lại sau 60 giây; cách ghi lựa chọn, số tiền và liên kết trong webhook; tên thông điệp `Win` và `Lose`, gửi kèm `Update`; `qualify` tạo những gì và gửi gì; cột trống được tính là khớp `ne` và `not contains`; giá trị định dạng viết theo kiểu số và ngày của Mỹ, giờ UTC+7; cột chỉ bắt buộc ở giao diện thì API không ép; webhook được gửi tới cổng bất kỳ.

## Còn thiếu

Đăng ký webhook qua `serviceendpoints` và `sdkmessageprocessingsteps` (dùng tab **Cấu hình**), lọc cột và ảnh bản ghi của một bước, bước đồng bộ có hoàn tác, `QualifyLead`, `WinOpportunity`, `LoseOpportunity` dạng lời gọi API, giới hạn số lời gọi và header đi kèm, báo giá, đơn hàng, hoá đơn, hoạt động, bảng tự tạo, chứng chỉ, mạo danh người dùng và xoá dây chuyền.

## Kết nối thật

Môi trường thật cần bản quyền hoặc bản dùng thử Dynamics 365 Sales, và quản trị viên của khách đăng ký ứng dụng. Không cần Microsoft duyệt đối tác.

Dynamics 365 và biểu tượng của nó là nhãn hiệu của Microsoft. api-sim không liên kết với Microsoft.
