# Preview của một hãng  (gallery: vendor/preview, route /<hãng>/preview)
Mục tiêu: người thử app đóng vai khách ngay trên màn hình quen của hãng, và thấy liền app của mình nhận gì, gửi gì.
Trang: /zalo/preview, /meta/preview, /sepay/preview, /google/preview, /tiktok/preview, /telegram/preview. Mỗi hãng hai tab trên đầu trang: Preview (mở trước) và Cấu hình. Preview thay tab "Làm thử".
Khung chung, mọi hãng như nhau: trái là vào vai ai và gửi nhanh; giữa là điện thoại của khách trong khối trắng; phải là "App nhận và gửi", "Tình huống", "Cách <hãng> trả lời", giờ và xoá dữ liệu. Một hãng chỉ thay: điện thoại, câu gửi nhanh, tên các lần app gọi, và hàng chọn màn khi hãng có nhiều màn (Trang Facebook, Messenger, Instagram).
"Việc khác": việc mà điện thoại không làm được thì mở biểu mẫu cũ trong một ngăn kéo, vẫn thấy điện thoại phía sau. Không có trang thử thứ hai.
Bề rộng: đủ rộng thì ba cột; trang rộng từ 768 thì điện thoại bên trái, còn lại xếp thành một cột bên phải (960 khi thanh bên đã thu nhỏ); hẹp hơn, gồm 390, thì chỉ còn điện thoại, hai phần kia mở từ hai nút trên đầu.
Cửa sổ thấp (1366 x 650): cả điện thoại vẫn nằm trong khung nhìn, chỉ nhỏ lại; hai cột bên tự cuộn, trang không cuộn. Hãng có nhiều màn (Meta, SePay): nút chọn màn ở đầu cột đóng vai, không lấy chiều cao của điện thoại, không viết lại tên màn.
Điện thoại: màn hình luôn được dàn ở đúng 390 x 780 (9:18) rồi thu phóng nguyên khối cho vừa khối trắng, không dàn lại bên trong. Quanh màn hình là khung điện thoại vẽ bằng CSS: viền kim loại tối, nút cạnh, đảo đen trên thanh trạng thái, vạch dưới cùng; cả khung 426 x 810. Không có logo hay tên hãng máy. Ở 390 không vẽ khung, chỉ có màn hình.
Phóng to: nút cạnh điện thoại, tên "Phóng to" / "Thu nhỏ". Điện thoại lớn lên bằng chiều cao cửa sổ, được vượt cỡ 1; "Tình huống" ở bên trái, "App nhận và gửi" ở bên phải, điện thoại đứng giữa; dưới 1280 hai danh sách chồng nhau ở bên phải, "Tình huống" ở trên; ở 390 chỉ còn điện thoại, sát hai mép nên góc vuông. Vẫn là cuộc trò chuyện đang mở, không nạp lại; lớn lên trong khoảng 250 ms, máy đặt giảm chuyển động thì đổi ngay. Esc hoặc bấm lại nút thì trở về, con trỏ vẫn ở chỗ cũ.
Việc mới tới (SSE của nhánh sim-live): bong bóng hoặc dòng mới vào một lần, 150 tới 250 ms; không chạy lại khi tải trang, đổi tab hay nối lại. Tin đang gửi mang nhãn "Đang gửi" rồi đổi thành kết quả ngay tại dòng đó.
"Tình huống" là các câu chuyện mẫu của nhánh sim-scenarios, đứng trên chỗ chỉnh lỗi; chưa có dữ liệu thì không vẽ phần này. Chỗ chỉnh lỗi gọi là "Cách <hãng> trả lời".
Trạng thái, mỗi cái một section: vendor/preview; vendor/preview-zoom; vendor/preview-no-webhook; vendor/preview-fault. Đang tải và máy chủ không trả lời dùng đúng cách của các trang hãng hiện nay.
Dữ liệu, có sẵn: GET /_sim/state/:vendor, GET /_sim/log, GET /_sim/profiles, GET /_sim/clock, POST /_sim/:vendor/:action, PUT /_sim/mode/:vendor, POST /_sim/deliveries/:id/replay. Cửa hàng lấy từ hợp đồng của nhánh sim-shops; tới lúc đó là cửa hàng mẫu.
Quyền: người đã đăng nhập và đã chọn người đóng vai; chưa chọn thì khung hiện nay đưa tới trang Người đóng vai.
Chữ: trang Preview không có chữ "giả lập" cạnh điện thoại (thầy quyết); thanh api-sim với logo và tên vẫn đứng trên cùng. Đồng hồ ở đây gọi là "Giờ và dữ liệu".
Chỉ vẽ điều API công bố của hãng thật sự có: không có nút hay trạng thái mà không webhook nào mang.
Grammar: Page chrome="panes" có tabs ở đầu trang, PaneGrid, Pane collapse="drawer", PaneSection, ListBox, Section kind="list", Select, Alert, Button, Drawer, DescriptionList; điện thoại nằm trong Fragment.
Hành động chính: gõ và gửi trong điện thoại. Chưa có webhook thì là "Điền webhook".
Xung đột: không.
