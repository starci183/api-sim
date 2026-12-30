# SePay, app ngân hàng của khách: một nền, mỗi ngân hàng một bộ màu  (gallery: preview/bank-*, route /sepay)
Mục tiêu: khách được đóng vai chuyển tiền bằng chính kiểu app ngân hàng họ dùng. Chọn ở "Khách dùng ngân hàng nào", nhớ theo từng người.
Bước: trang chính, quét mã (hoặc lấy mã QR của cửa hàng), điền lệnh, "Tiếp tục", kiểm tra, "Xác nhận", xong, lịch sử; thêm tin báo biến động số dư.
Trang kiểm tra không ngân hàng nào công bố: vẽ theo nền chung và là phần đoán. Quét mã (VietinBank, Cake), xong, lịch sử, tin báo cũng phần lớn là đoán.
Giới hạn: không có đăng nhập, mật khẩu, PIN, OTP, thẻ. "Tiền mô phỏng, api-sim" nằm trong màn, là hoạ tiết chữ nhạt nghiêng đan sau và qua các chữ số, thêm một dòng thẳng ngay dưới số tiền (lịch sử: hoạ tiết phủ danh sách, một dòng ở đầu); không cài đặt nào bỏ được. Biên lai là bố cục riêng của api-sim; mã giao dịch bắt đầu bằng SIM.
Trang xong chỉ ghi tên ngân hàng bằng chữ. Logo ở trang chính và ô chọn lấy từ tệp của chính ngân hàng (MBBank: chữ "MB" do api-sim tự vẽ, vì trang của họ không cho lấy tệp). Mã QR ở màn quét là VietQR thật của tài khoản cửa hàng; số dư người chuyển giảm sau mỗi lần chuyển; trang chính chưa có giao dịch thì có tấm chữ của api-sim; tiêu đề trang xong là "Biên lai api-sim" ở mọi ngân hàng.
Phông: bản vẽ dùng phông có sẵn trên máy, chưa nạp phông của ngân hàng.
Bên nhận vẫn là SePay: tiền vào tài khoản của cửa hàng, webhook, danh sách của cửa hàng. Ngân hàng của khách không thêm trường nào vào webhook.

## Parts and order, bank by bank

One base draws all ten. What a bank has is data: its head (name, greeting, the person with offer cards, or a large picture of our own),
the parts of its home and their order, the columns of its grid, its foot (full bar, floating pill of three, or none), the parts of its
order form and their order, what stands under the camera, and whether a list of receivers comes first. A thing that is drawn but not
played opens a sheet that says it is not in the simulation. The balance stays hidden until the eye is pressed where the real app hides it.
The look of each bank is settled, and redrawn here, once it has been read from recordings of the real app. The done page and the
balance message keep our own layout; the words that say the money is simulated stand on the check, done, history and message.

All ten are settled: the page "preview/bank-themes" carries pictures of them as built (home, order, check, done, history, scan).
BIDV, ACB, MBBank, VPBank, Techcombank and TPBank each keep their own shape of order: stacked cards, sections, carded fields,
underlined fields, a sentence filled in, and a chat with an amount sheet. While the pad is up the field being typed into stays in sight. A wide bank mark takes no more room in a small
place than a square one. MoMo's check page is titled "Xác nhận thanh toán": no promise of safety stands under a vendor's name. Vietcombank's
list of balance notices stays greyed and says it is not in the simulation.
