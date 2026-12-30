# Preview của Telegram  (gallery: vendor/preview-telegram, route /telegram/preview)
Mục tiêu: người thử app nhắn với bot như khách thật, và thấy liền mọi điều bot làm được trong khung chat.
Khung: đúng khung chung của brief 09. Chỉ thay điện thoại, câu gửi nhanh và tên các lần app gọi.
Điện thoại: 390 x 780, Telegram nền sáng. Đầu trang nổi: nút quay lại, tên bot, ảnh; x 128 đến 262 và y 8 đến 50 để trống cho iPhone.
Làm được: Bắt đầu; nhắn chữ; gửi ảnh từ máy; bấm nút dưới tin; bấm bàn phím của bot; bấm một lệnh trong tin; trả lời khi bot yêu cầu.
Thấy được: tin hai chiều, ảnh, tệp, chữ đậm nghiêng, tin đã sửa, bot đang gõ, dòng báo và hộp thoại khi app trả lời một lần bấm, bot chưa đọc được tin.
Trạng thái: lần đầu mở bot (hoặc đã chặn bot); đang gõ; bàn phím của bot; vừa bấm nút; hộp thoại. Đang tải và máy chủ không trả lời như mọi hãng.
Chuyển động: tin mới vào một lần, 200 ms; tin sửa thay tại chỗ; mở lại trang không diễn lại; người tắt chuyển động thì không có gì chạy.
Dữ liệu: `state.bots[0]` của GET /_sim/state/telegram; `start`, `messages`, `press` của POST /_sim/telegram; tên, ảnh, lời giới thiệu bot lấy từ cửa hàng.
Để ngoài: nhóm chat, chặn bot (ở Việc khác), danh sách lệnh, ghi âm.
Cỡ đo từ ảnh chụp Telegram trên một điện thoại rộng 390. Chưa có ảnh Telegram sáng trên iPhone, nên đầu trang, bàn phím, dòng báo và hộp thoại chưa đo.
Grammar: như brief 09; điện thoại nằm trong Fragment.
Xung đột: không.
