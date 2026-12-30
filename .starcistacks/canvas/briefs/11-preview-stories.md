# Tình huống  (gallery: vendor/preview-stories, route /<hãng>/preview; gallery: preview/stories, route /preview)
Mục tiêu: bấm một lần là thấy một việc có thật chạy ở hãng, từng bước: khách nhắn rồi đặt hàng trên Zalo, tiền vào ở SePay, một đánh giá trên Google. Điện thoại và webhook chuyển động theo.
Thao tác: GET /_sim/scenarios (danh sách), POST /_sim/scenarios/:id/runs (chạy, trả mã lần chạy ngay), GET /_sim/scenarios/runs?shop= (lần chạy của cửa hàng), DELETE /_sim/scenarios/runs/:run (dừng). Luồng GET /_sim/stream báo khung `scenario`, trang đọc lại lần chạy.
Dữ liệu: 23 tình huống đang có, tên và bước lấy nguyên từ máy chủ, vi và en.
Trạng thái của một lần chạy: đang chạy, đã chạy xong, đã dừng, dừng giữa chừng vì hãng từ chối. Của một bước: chưa tới, đang tới, xong, app chưa làm, chưa nối app. Màn vẽ: danh sách, đang chạy (thường và phóng to), chạy xong khi chưa nối app, chạy xong mà app trả lỗi, tình huống qua nhiều hãng lúc khách chuyển tiền và lúc chuyển xong, mọi tình huống, mọi tình huống lúc đang chạy. Không vẽ: đang tải và máy chủ không trả lời, dùng đúng cách của các khối bên cạnh; đã dừng, chỉ khác một câu trên đầu.
Quyền: người đã đăng nhập. Ở /preview người chưa đăng nhập không thấy phần này.
Grammar: Section kind="list" với IconButton Chạy ở mỗi dòng, Tabs appearance="primary" cho tốc độ, Stepper dọc cỡ dense cho các bước, Button. Không thiếu gì.
Hành động chính: Chạy; khi đang chạy là Dừng.
Lọc: không. Trang của một hãng chỉ có tình huống đi qua hãng đó; /preview có tất cả, chia theo hãng.
Việc đổi: thêm danh sách tình huống. Chỗ chỉnh lỗi đã tên là Cách <hãng> trả lời. Câu trả lời do máy giả lập gửi thay app hiện trong App nhận và gửi với nhãn Trả lời mẫu.
Người khách: mỗi tình huống có khách của nó; bấm Chạy thì điện thoại chuyển sang đúng người đó.
Chỗ đứng: danh sách ở trên Cách <hãng> trả lời; lần đang chạy lên đầu cột, trên App nhận và gửi, để webhook tới nhiều vẫn thấy các bước.
Phóng to: từ 1200 trở lên tình huống đứng bên trái, điện thoại ở giữa, App nhận và gửi bên phải; hẹp hơn thì tình huống đứng trên App nhận và gửi.
Xung đột: bản vẽ 09 để tình huống trên App nhận và gửi khi phóng to; ở đây theo lời dặn sau, chia hai bên điện thoại.
Đi theo tình huống: mỗi bước mang tên hãng và màn hình của nó, điện thoại trên trang là của nơi bước đó xảy ra: chat Zalo, app ngân hàng của khách, lại Zalo, rồi Google. Trang của hãng không đổi, chỉ đổi điện thoại. Xong thì đứng ở nơi cuối; Về danh sách thì điện thoại của trang trở lại.
Chuyển tiền: thấy được khách chuyển trong app ngân hàng, mỗi trang khoảng một giây ở 1x: trang chính, điền lệnh, kiểm tra lại, xong kèm tin biến động số dư. Số tiền và mã đơn là của app vừa báo. Ngân hàng là của người đang chọn ở trang, chưa chọn thì Vietcombank. Máy chủ chỉ chuyển một lần; lúc tự chuyển thì các nút trong app ngân hàng chờ.
App nhận và gửi: của mọi hãng trong tình huống đang chạy, mỗi dòng có logo của hãng. Ngoài lúc đó danh sách chỉ của một hãng nên không có logo.
/preview: đang chạy thì các bước, điện thoại và App nhận và gửi đứng cạnh nhau trên danh sách; hẹp thì xếp dọc. Vì vậy không còn nút dẫn sang điện thoại của hãng khác.
