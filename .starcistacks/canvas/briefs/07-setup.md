# Cấu hình từng hãng và đổi cửa hàng  (gallery: vendor/setup, route /<hãng>?tab=settings)
Mục tiêu: lời thầy: "Riêng từng hãng". Mỗi hãng tự cấu hình trong tab "Cấu hình"; không có trang "Cửa hàng", không có gì gọi là chung cho mọi hãng; đổi ở hãng nào chỉ ghi giá trị của hãng đó.
Thao tác: GET /_sim/shops, PATCH /_sim/shops/:id, PUT /_sim/app/:vendor, GET /_sim/state/:vendor, POST/DELETE /_sim/shops, GET/POST /_sim/world.
Bố cục: khung như 07. Cột chính (một pane trắng): "khách thấy gì ở đây" theo từ của hãng, rồi "Nối với app" (địa chỉ, webhook, mã, khoá), rồi khối chế độ lỗi và khối giờ giả lập như đang có. Cột phải: "Khách sẽ thấy" với điện thoại của Zalo và Messenger; hãng khác chưa có điện thoại nên bỏ cột.
Grammar: Page, PaneGrid, Section (list, settings), Dialog, Input, Textarea, Select, RadioGroup, Switch, FileButton, AlertDialog, Popover, ListBox, Avatar.
Trạng thái, mỗi cái một section: setup-zalo, setup-zalo-phone, setup-sepay, setup-edit, setup-shops, setup-shop-remove, setup-shop-load, setup-shop-save, setup-only-unknown.
Một cửa hàng (?only=): nút đổi cửa hàng thành tên và logo thường, không menu.
Hành động chính: "Đổi" ở cuối mỗi dòng.
Việc đổi: thay tab "Cấu hình" cũ (một form) bằng danh sách.
Xung đột: không.
