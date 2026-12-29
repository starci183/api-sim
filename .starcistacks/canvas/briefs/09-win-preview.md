# Preview của một hãng  (gallery: vendor/preview, route /<hãng>/preview)
Mục tiêu: người thử app đóng vai khách ngay trên màn hình quen của hãng, và thấy liền app của mình nhận gì, gửi gì.
Trang: /zalo/preview, /meta/preview, /sepay/preview, /google/preview, /tiktok/preview, /telegram/preview. Mỗi hãng hai tab trên đầu trang: Preview (mở trước) và Cấu hình. Preview thay tab "Làm thử".
Khung chung, mọi hãng như nhau: trái là vào vai ai và gửi nhanh; giữa là điện thoại của khách trong khối trắng; phải là "App nhận và gửi", tình huống lỗi, giờ và xoá dữ liệu. Một hãng chỉ thay: điện thoại, câu gửi nhanh, tên các lần app gọi, và hàng chọn màn khi hãng có nhiều màn (Trang Facebook, Messenger, Instagram).
"Việc khác": việc mà điện thoại không làm được thì mở biểu mẫu cũ trong một ngăn kéo, vẫn thấy điện thoại phía sau. Không có trang thử thứ hai.
Bề rộng: đủ rộng thì ba cột; trang rộng từ 768 thì điện thoại bên trái, còn lại xếp thành một cột bên phải (960 khi thanh bên đã thu nhỏ); hẹp hơn, gồm 390, thì chỉ còn điện thoại, hai phần kia mở từ hai nút trên đầu.
Điện thoại rộng đúng cỡ thật; chỉ thu chiều cao theo cửa sổ để luôn thấy ô nhập.
Trạng thái, mỗi cái một section: vendor/preview; vendor/preview-no-webhook; vendor/preview-fault. Đang tải và máy chủ không trả lời dùng đúng cách của các trang hãng hiện nay.
Dữ liệu, có sẵn: GET /_sim/state/:vendor, GET /_sim/log, GET /_sim/profiles, GET /_sim/clock, POST /_sim/:vendor/:action, PUT /_sim/mode/:vendor, POST /_sim/deliveries/:id/replay. Cửa hàng lấy từ hợp đồng của nhánh sim-shops; tới lúc đó là cửa hàng mẫu.
Quyền: người đã đăng nhập và đã chọn người đóng vai; chưa chọn thì khung hiện nay đưa tới trang Người đóng vai.
Chữ: trang Preview không có chữ "giả lập" cạnh điện thoại (thầy quyết); thanh api-sim với logo và tên vẫn đứng trên cùng. Đồng hồ ở đây gọi là "Giờ và dữ liệu".
Chỉ vẽ điều API công bố của hãng thật sự có: không có nút hay trạng thái mà không webhook nào mang.
Grammar: Page chrome="panes" có tabs ở đầu trang, PaneGrid, Pane collapse="drawer", PaneSection, ListBox, Section kind="list", Select, Alert, Button, Drawer, DescriptionList; điện thoại nằm trong Fragment.
Hành động chính: gõ và gửi trong điện thoại. Chưa có webhook thì là "Điền webhook".
Xung đột: không.
