# SePay, app ngân hàng của khách: một nền, mỗi ngân hàng một bộ màu  (gallery: preview/bank-*, route /sepay)
Mục tiêu: khách được đóng vai chuyển tiền bằng chính kiểu app ngân hàng họ dùng. Chọn ở "Khách dùng ngân hàng nào", nhớ theo từng người.
Bước: trang chính, quét mã (hoặc lấy mã QR của cửa hàng), điền lệnh, "Tiếp tục", kiểm tra, "Xác nhận", xong, lịch sử; thêm tin báo biến động số dư.
Trang kiểm tra không ngân hàng nào công bố: vẽ theo nền chung và là phần đoán. Quét mã (VietinBank, Cake), xong, lịch sử, tin báo cũng phần lớn là đoán.
Giới hạn: không có đăng nhập, mật khẩu, PIN, OTP, thẻ. "Tiền mô phỏng, api-sim" nằm trong màn, đè qua khối số tiền ở trang kiểm tra, xong, lịch sử, tin báo; không cài đặt nào bỏ được. Biên lai là bố cục riêng của api-sim; mã giao dịch bắt đầu bằng SIM.
Trang xong chỉ ghi tên ngân hàng bằng chữ. Logo ở trang chính và ô chọn đang để tên bằng chữ, chờ lấy tệp logo.
Phông: bản vẽ dùng phông có sẵn trên máy, chưa nạp phông của ngân hàng.
Bên nhận vẫn là SePay: tiền vào tài khoản của cửa hàng, webhook, danh sách của cửa hàng. Ngân hàng của khách không thêm trường nào vào webhook.
