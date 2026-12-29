# SePay, Preview  (gallery: preview/sepay-*, route /sepay, tab Preview)
Mục tiêu: đóng vai khách chuyển khoản trong một app ngân hàng, rồi xem cửa hàng thấy gì và app được gọi có nhận webhook không.
Thao tác (có sẵn): GET /_sim/shops (tài khoản ngân hàng), GET /_sim/state/sepay?shop= , POST /_sim/sepay/transfers?shop= .
Trạng thái, mỗi cái một section: home, scan, form, confirm, receipt, shop, shop-empty, loading, error. Từ chối của máy chủ đứng ngay trên nút ở màn xác nhận.
Bố cục: khung Preview chung: người và câu nhanh bên trái, điện thoại trong khung trắng, "App nhận và gửi" bên phải (trạng thái webhook của từng giao dịch, ngoài điện thoại). Đổi giữa app ngân hàng và phía cửa hàng bằng một lựa chọn ngoài điện thoại.
Vẻ ngoài: app ngân hàng là vẻ riêng, không tên, không dấu, không màu của ngân hàng nào; không có ô mật khẩu, OTP hay thẻ. Phía cửa hàng theo số đo màn danh sách giao dịch trên điện thoại (384 điểm); các màn, trạng thái không đo được là đoán: biên, rỗng, tiền ra, chi tiết.
Không có chữ giả lập trên Preview.
