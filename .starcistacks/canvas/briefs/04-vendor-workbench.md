# Trang của một hãng  (gallery: vendor/workbench, route /sepay; cùng khuôn cho /meta, /google, /tiktok, /zalo)
Mục tiêu: đóng vai khách hoặc hãng, bấm một việc, thấy ngay app của mình nhận gì và trả gì.
Thao tác: cần API: GET /_sim/actions (đang được làm ở nhánh khác: danh mục hành động của mọi hãng, tên, một câu tóm tắt, JSON Schema, ví dụ); POST /_sim/:vendor/:action, GET /_sim/:vendor, PUT /_sim/app/:vendor, PUT mode, PUT retry-speed, POST clock, POST reset, GET /_sim/log, POST replay (có sẵn).
Dữ liệu: đọc các hành động thật của từng hãng trong be/src/modules/domain/<hãng>/*action*.policy.ts. Mẫu SePay: chuyển 250.000 đ, nội dung DH1042, vào tài khoản đầu tiên; app trả 200 sau 17 ms. Mẫu Zalo: khách nhắn "Shop còn áo size M không?".
Trạng thái, mỗi cái một section: vendor/workbench (SePay, vừa chuyển khoản, webhook 200); vendor/workbench-zalo (cùng khuôn, nhiều hành động hơn); vendor/workbench-no-webhook (chưa điền địa chỉ: ô điền đứng ngay tại chỗ, không bắt đổi tab); vendor/workbench-failed (app trả 500, lịch gửi lại, nút Gửi lại ngay); vendor/workbench-editing (một ô sai); vendor/workbench-settings (tab Cấu hình); vendor/workbench-loading; vendor/workbench-error.
Quyền: người đã đăng nhập.
Bố cục: khung như 03. Đầu trang: tên hãng, địa chỉ gọi chép được, hai tab "Làm thử" và "Cấu hình". Tab Làm thử ở 1440 hai cột: trái là việc làm được (chọn việc, rồi biểu mẫu ngắn sinh từ danh mục, ví dụ đã điền sẵn, một nút chính mang tên việc, thí dụ "Chuyển khoản"); phải là "App của bạn nhận được": dòng mới nhất mở sẵn, đủ mã trả về, thời gian, thân, chữ ký, rồi các dòng trước. Người đang đóng vai hiện ở đầu biểu mẫu, đổi được tại chỗ. Tình huống xấu (Gửi trùng, Chậm, Lỗi 500, Hết hạn token) là một chọn nhỏ phía trên cột phải, mặc định Bình thường; khi khác Bình thường thì đổi màu cảnh báo và có nút về Bình thường. Tua giờ, tốc độ gửi lại, xoá dữ liệu: gập, vì ít dùng.
Ở 390: việc làm trước, kết quả ngay dưới nút sau khi bấm.
Grammar: Page (tabs), Form, Select, Input, SegmentedControl, CodeBlock, Accordion, Alert, Chip, CopyField, EmptyNotice, Skeleton.
Hành động chính: tên của việc đang chọn.
Lọc: không ở đây; nhật ký đầy đủ ở /logs, có liên kết đã lọc sẵn hãng.
Việc đổi: bỏ các tab trống "Màn hình này chưa có nội dung"; năm hãng chung một khuôn nên cả năm dùng được cùng lúc.
Xung đột: plan.md muốn vẽ cửa sổ giống hãng thật; bản này là bàn thử chung, có trước, cửa sổ riêng của từng hãng thêm sau thành một tab nữa. Nói rõ trong note.
