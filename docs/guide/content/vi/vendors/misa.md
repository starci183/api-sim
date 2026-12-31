# MISA AMIS Kế toán

Giả lập open API của AMIS Kế toán (`/amiskt/v1`). Ghi dữ liệu là gửi một **đề nghị**: api-sim trả ngay `Request queued`, khoảng hai giây sau gọi lại (callback) vào địa chỉ của app. Không có lệnh nào đọc chứng từ hay hóa đơn đã lập, vì MISA không công bố lệnh đó.

Địa chỉ trên máy: `http://127.0.0.1:4921`, mọi đường dẫn bắt đầu bằng `/apis/amiskt/v1/`. Công khai: `https://misa.api-sim.starci.org`. Máy thật: `developer.misa.vn`.

## Lấy khóa

Ở đây khóa được sinh sẵn: mở **MISA AMIS**, tab **Cấu hình**, chép **ClientID** và **Access code**, dán địa chỉ nhận callback vào **Địa chỉ webhook**. Ngoài đời MISA phải duyệt đăng ký tích hợp mới cấp ClientID, và quản trị AMIS của khách phải bật kết nối API rồi lấy `access_code`. Mỗi cửa hàng có ClientID, access code, sổ sách và địa chỉ callback riêng.

`POST /apis/amiskt/v1/token`, header `ClientID`, thân `{"access_code", "org_company_code"}`. Token sống 24 giờ, không có refresh: hết hạn thì gọi lại. Các lệnh sau gửi header `ClientID` và `X-MISA-AccessToken`.

## Endpoint

| Đường dẫn (sau `/apis/amiskt/v1/`)                                     | Việc làm                                                                  |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `POST token`                                                           | Lấy token                                                                 |
| `POST get_dictionary`, `get_dictionary_delete`, `save_dictionary`      | Danh mục: đọc, đọc mục đã xóa, ghi                                        |
| `POST save`, `DELETE delete`                                           | Gửi và xóa đề nghị lập chứng từ (tối đa 500 dòng)                         |
| `POST get_voucher_request_status`                                      | Trạng thái tối đa 50 `org_refid`: 0 chưa lập, 1 đã lập, 2 đang lập, 3 lỗi |
| `POST get_list_acc_obj_debt`                                           | Công nợ (`data_type` 0 phải thu, 1 phải trả)                              |
| `POST get_list_inventory_balance`, `get_list_inventory_balance_delete` | Tồn kho                                                                   |
| `POST get_call_back_detail_error`                                      | Callback không tới được app                                               |
| `POST get_company_info`                                                | Thông tin công ty của sổ sách                                             |

`save` kiểm tra trường bắt buộc của chứng từ loại 20, 13, 11, 5, 1; loại khác chỉ cần `voucher_type`, `org_refid`, `reftype`. Đề nghị đã lập chứng từ không sửa, không xóa được (`IsCreatedVoucher`).

Câu trả lời có dạng `{"Success", "ErrorCode", "ErrorMessage", "Data"}`. Giới hạn mỗi token trong 60 giây: token 10, `delete` và các lệnh đọc mục đã xóa 100, còn lại 200; quá thì `TooManyRequests` kèm `RetryAt`.

## Thông tin công ty

`POST /apis/amiskt/v1/get_company_info`, header `ClientID` và `X-MISA-AccessToken`, thân `{"branch_id"}`: id một đơn vị trong danh mục cơ cấu tổ chức (`get_dictionary`, `data_type` 6), hoặc null để lấy thông tin tổng công ty. `Data` là một **chuỗi**, ở đây là chuỗi JSON của `{"company_name", "company_address", "company_tax_code"}`, nên app phải đọc thêm một lần. Tối đa 200 lần gọi trong 60 giây. Nguồn: [Open API của MISA AMIS Kế toán](https://developer.misa.vn/products-openapi/AMISKT), đọc ngày 31/12/2026.

## Callback

Thân gồm `success`, `app_id`, `error_code`, `error_message`, `signature`, `data_type` (1 lưu, 2 xóa, 7 danh mục), `org_company_code` và `data` là một **chuỗi** JSON. `signature` là HMAC-SHA256 dạng hex của đúng chuỗi `data`, khóa là ClientID. App trả `{"Success": true, "ErrorMessage": ""}` với HTTP 200. api-sim không gửi lại, vì MISA không công bố lịch gửi lại.

Kế toán lập, báo không lập được hay xoá chứng từ thì MISA không gửi thông báo nào (tài liệu của họ không có), nên app đừng chờ mà gọi `get_voucher_request_status` khi cần biết.

## Sổ có sẵn những gì

Tên trong sổ đều là tên tự đặt. `get_dictionary` trả về đúng tên trường như trang của MISA:

| `data_type` | Danh mục | Cửa hàng mới có |
| --- | --- | --- |
| 1 | Khách hàng, nhà cung cấp, nhân viên | Một công ty, một cá nhân, một nhà cung cấp, khách lẻ (`KL`) và hai kênh đặt phòng (`KENH01`, `KENH02`) |
| 5 | Tài khoản kế toán (`account_id`, `account_number`, `account_name`, `parent_id`) | Một phần hệ thống tài khoản thông dụng: 111, 112, 131, 133, 331, 333, 511 và 711, vài tài khoản có tài khoản con |
| 8 | Tài khoản ngân hàng (`bank_account_id`, `bank_account_number`, `account_holder`, `bank_name`, `bank_branch_name`) | Hai tài khoản |

Cửa hàng tự tạo bằng tay chỉ có sẵn tài khoản kế toán và chi nhánh, chưa có khách và tài khoản ngân hàng. Sổ đã có từ trước giữ nguyên dữ liệu cho đến khi đặt lại cửa hàng.

## Hành động

Tab **Preview** là bàn làm việc của kế toán: các chứng từ app gửi sang kèm trạng thái, và những gì app đã nhận và gửi. Ở đó bạn đóng vai kế toán và quản trị AMIS: **Lập chứng từ**, **Báo không lập được**, **Xoá chứng từ đã lập**, thêm, sửa, xóa khách và hàng, ghi công nợ, nhập xuất kho, ngắt kết nối, và chọn để đề nghị kế tiếp bị lỗi hoặc mất callback. Script dùng `POST /_sim/misa/<tên>`: `book`, `fail-booking`, `unbook`, `add-customer`, `add-bank-account`, `edit-customer`, `remove-customer`, `add-item`, `edit-item`, `remove-item`, `debt`, `stock-move`, `connection`, `next-processing`. `add-bank-account` nhận `{"number", "bankName", "holder"?, "branchName"?}`: sổ của cửa hàng tạo bằng tay, hoặc nạp từ tệp, ban đầu chưa có tài khoản ngân hàng nào. Không hành động nào gửi callback: MISA chỉ gọi lại cho lệnh của chính app.

Muốn báo không lập được trên màn hình: bấm số chứng từ gốc của đề nghị, rồi bấm **Không lập được** ở mục **Việc khác** bên cạnh.

## Giả định

MISA không công bố các điểm sau, api-sim tự chọn:

- HTTP 200 cho lỗi nghiệp vụ, 401 cho lỗi token, 429 khi quá giới hạn; mã trả về khi `access_code` sai là `InvalidParam`.
- Thời gian xử lý khoảng hai giây; thời gian viết theo giờ Việt Nam, không kèm múi giờ; tên của trạng thái 2 để trống.
- Gửi lại một `org_refid` chưa lập thì ghi đè; xóa chứng từ thì trạng thái về 0.
- `get_company_info`: MISA chỉ ghi `Data` là chuỗi, không nêu trường nào bên trong. Ba trường trên và mã `InvalidParam` khi `branch_id` lạ là do api-sim chọn; hãy đối chiếu với một câu trả lời thật.
- Dạng `data` của callback danh mục, tên trường id của danh mục ngoài khách và hàng, dạng kết quả của `get_call_back_detail_error` (liệt kê callback bị mất vì công tắc, vì chưa có địa chỉ, hoặc bị app từ chối).

## Chưa có

Trong luồng lấy token và kết nối: khóa ClientID khi gọi lỗi liên tục (`KeyBlocked`, `KeyPermanentlyBlocked`). Ngoài ra: kiểm tra trường của chứng từ mua, kho, chi tiền, và `get_list_acc_obj_debt_delete`, lệnh MISA có nhắc trong phần giới hạn lượt gọi nhưng không có tài liệu nào khác.
