# Đăng nhập  (gallery: entry/signin, route /auth/signin)
Mục tiêu: vào công cụ nhanh nhất có thể, bằng Google hoặc email. Lời thầy: "có gg auth".
Thao tác: GET /auth/google?returnTo=... (có sẵn ở be, auth.controller.ts), POST /auth/login, POST /auth/signup, /auth/resend, /auth/forgot, /auth/reset, /auth/confirm (có sẵn).
Dữ liệu: email mẫu an.nguyen@example.test. Câu chữ hiện có ở fe/apps/web/src/modules/i18n/messages/vi.json (app.home, app.signIn, app.emailAuth); viết lại chỗ nào dài.
Trạng thái, mỗi cái một section ở 1440 và 390: entry/signin; entry/signin-refused (sai thông tin); entry/signin-google-failed (Google trả về nhưng không vào được, hoặc bản cài này không cho đăng nhập Google); entry/signin-pending (đang chuyển sang Google); entry/signup; entry/signup-sent (đã gửi thư, mở hộp thư thử); entry/forgot; entry/reset; entry/confirm-expired (liên kết hết hạn, một nút xin liên kết mới).
Quyền: khách. Bản cài hạn chế người đăng ký (AUTH_SIGNUP_ALLOWED) thì Google bị tắt.
Bố cục: EntryFrame split: tranh illustrations/entry-door phủ nửa trái, thẻ một cột bên phải rộng vừa đọc. Trong thẻ: tiêu đề, nút Google (viền, có dấu của Google theo SocialSignIn của Grammar), chữ "hoặc", email, mật khẩu, nút chính "Đăng nhập" rộng hết cột, dưới cùng hai liên kết chữ: "Quên mật khẩu?" cạnh ô mật khẩu và "Tạo tài khoản". "Gửi lại thư xác nhận" chỉ hiện khi máy chủ báo tài khoản chưa xác nhận hoặc ở trang đã gửi thư, không nằm thường trực. Dải "GIẢ LẬP: không phải trang thật của hãng" vẫn đứng trên cùng, mỏng một dòng. Thêm một dòng nhỏ ở chân: "Đừng dùng mật khẩu bạn đang dùng nơi khác."
Ở 390: không có tranh lớn; identity là chữ api-sim, thẻ sát lề.
Grammar: EntryFrame (artwork, identity, footer), SocialSignIn (chỉ một provider google), Form, Input, Button, TextLink, Alert.
Hành động chính: "Đăng nhập".
Lọc: không có.
Việc đổi: thêm Google; bỏ ba liên kết xếp dọc.
Xung đột: không. Dải cảnh báo đứng ở mọi màn hình theo luật 1, mục 7 của docs/guide/content/vi/plan.md.
