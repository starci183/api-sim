# Đăng nhập và tạo tài khoản (gallery: entry/signin, route /auth/signin)

Mục tiêu: người dùng biết mình đang vào api-sim và dùng đúng mật khẩu dành riêng cho công cụ.
Thao tác: getSignInOptions, đăng nhập và đăng ký trực tiếp, tiếp tục với Google khi máy chủ cho phép. Giữ nguyên các đường dẫn và cách báo lỗi.
Dữ liệu: tên tùy chọn, email, mật khẩu, trạng thái chờ, lỗi tại ô hoặc lỗi chung. Không có danh sách.
Trạng thái: giữ cả sáu trạng thái cũ, ở hai chiều rộng. Đăng nhập và đăng ký thường không có Google khi tắt. Giữ các mẫu Google khi có nhà cung cấp.
Quyền: khách, theo lựa chọn đăng ký của máy chủ.
Bố cục: EntryFrame split, tranh khối xanh trái, ngay dưới là logo kèm api-sim và dòng “Công cụ test API và webhook” trong intro. Điện thoại chỉ có logo kèm tên trong identity ngay trên thẻ. Không đặt logo trong tools. Thẻ trắng formCompact với tiêu đề, Google nếu bật, lỗi, Form một cột. Nền ô dùng --fill, không bóng. Đặt “Dùng mật khẩu riêng cho api-sim.” dưới ô mật khẩu. Khi đăng ký dùng “Ít nhất 8 ký tự. Dùng mật khẩu riêng cho api-sim.”. Không lặp ở chân trang. Nút chính toàn chiều rộng, câu đổi trang và liên kết bên dưới, cùng cỡ chữ. Không thêm đường dẫn khôi phục.
Grammar: EntryFrame, Illustration, SurfaceCard, Heading, SocialSignIn, Alert, Form, Input description, Button, Text, Link.
Hành động chính: Đăng nhập hoặc Tạo tài khoản theo trang.
Lọc: không có.
Việc đổi: đưa hướng dẫn về đúng ô và giữ nhận diện cạnh phần người đọc thấy trên từng thiết bị.
Xung đột: khi máy chủ tắt Google, chỉ có biểu mẫu email.
