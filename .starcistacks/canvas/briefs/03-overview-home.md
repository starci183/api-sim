# Tổng quan (gallery: overview/home, route /overview)

Mục tiêu: người đang nối ứng dụng tìm đúng hãng và thấy ngay webhook cần gửi lại.
Thao tác: GET /_sim/vendors, /_sim/log, /_sim/origins, /_sim/clock. Giữ lệnh gửi lại và tắt lỗi. Chép địa chỉ riêng với mở hãng.
Dữ liệu: dùng các mẫu sẵn có của SePay, Facebook, Google, TikTok và Zalo. Các nhóm theo VENDOR_GROUPS. Hiện nhắc dữ liệu dùng chung một lần.
Trạng thái: bình thường, lần đầu, đang tải, lỗi. Giữ hành động khắc phục trước danh sách.
Quyền: người đã đăng nhập. Giữ quyền và dữ liệu cũ.
Bố cục: giữ khung ứng dụng hiện hành không có dải GIẢ LẬP. Trong khối trắng, việc cần xem hoặc hướng dẫn, rồi từng nhóm hãng. Mỗi hàng là một liên kết với logo và tên bên trái, trạng thái webhook ngay dưới tên. Bỏ nút Mở lặp lại, dùng mũi tên cuối hàng. Địa chỉ và nút chép đứng riêng, trên điện thoại ở dòng dưới. Bảng đổi tên miền đứng trước Nối AI của bạn trong cột phụ vì người mới cần đổi địa chỉ trước. Điện thoại xếp cột phụ sau danh sách.
Grammar: Page panes, PaneGrid, PaneSection, Section list settings, IconButton, Badge, Accordion, CodeBlock.
Hành động chính: gửi lại webhook nếu cần, nếu không thì bước kết nối tiếp theo khi có.
Lọc: không có.
Việc đổi: bấm cả hàng để mở hãng, chép riêng, ưu tiên bảng tên miền.
Xung đột: chỉ thẻ xin quyền giải thích giả lập theo quyết định bỏ dải cảnh báo.
