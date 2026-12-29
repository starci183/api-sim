# Google, Preview  (gallery: preview/google-*, route /google, tab Preview)
Mục tiêu: khách xem một địa điểm trên app bản đồ: tên, sao, số bài, các bài và trả lời của chủ; viết, sửa, xóa bài của mình.
Thao tác (có sẵn): GET /_sim/shops (hồ sơ tại Google), GET /_sim/state/google?shop= , POST /_sim/google/reviews, POST /_sim/google/reviews-delete.
Trạng thái, mỗi cái một section: place, write, mine, delete, empty, loading, error. Từ chối của máy chủ đứng ngay trên nút.
Vẻ ngoài: theo trang địa điểm của app bản đồ trên điện thoại; phần sau đăng nhập không đo được nên là đoán. Không gọi bản đồ thật, không có ảnh bản đồ.
Không có chữ giả lập trên Preview.
