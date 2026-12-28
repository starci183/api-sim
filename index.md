# api-sim

Bộ giả lập chạy trên máy mình cho SePay, Facebook/Instagram, Google, TikTok và Zalo. Ứng dụng của bạn gọi API, nhận webhook và đăng nhập như với hãng thật, còn bạn đóng vai khách hàng trên màn hình: chuyển khoản, nhắn tin, bình luận, bấm cho phép. Không cần tài khoản hãng, không cần chờ duyệt app, không cần địa chỉ webhook công khai.

> **Trạng thái: mới có kế hoạch, chưa có code.** Chưa có gì để cài hay chạy.

## Đọc gì ở đây

| File | Nội dung |
|---|---|
| [plan.md](plan.md) | Kế hoạch đầy đủ: phạm vi, thiết kế, chi tiết từng hãng, luật an toàn, thứ tự làm và tiêu chí xong |

## Khi có code, nó làm được gì

1. **API** cùng đường dẫn, dữ liệu và mã lỗi như tài liệu chính thức của từng hãng.
2. **Webhook** gửi về ứng dụng của bạn, ký đúng cách hãng đó ký, gửi lại theo đúng lịch của hãng đó.
3. **Màn hình** theo bố cục và luồng của sản phẩm thật, để bấm thử cả quy trình bằng tay.
4. **Năm chế độ** đổi bằng một nút: bình thường, gửi trùng, chậm 10 giây, lỗi 500, hết hạn token. Kèm nhật ký trực tiếp và nút xoá dữ liệu.
5. **Điều khiển qua HTTP**, để test tự động làm được mọi thứ bạn bấm tay.

## Thứ tự làm

| Chặng | Nội dung | Trạng thái |
|---|---|---|
| 0 | Khung chung: máy chủ, nhật ký, năm chế độ, dải "Giả lập" | Chưa làm |
| 1 | SePay và Facebook/Instagram | Chưa làm |
| 2 | Google | Chưa làm |
| 3 | TikTok | Chưa làm |
| 4 | Zalo OA và tin mẫu | Chưa làm |
| 5 | Các hãng tiếp theo, chọn sau | Chưa chọn |

## Giấy phép

[MIT](LICENSE).

## Lưu ý

Dự án này không chính thức, không liên kết với SePay, Meta, Google, TikTok hay Zalo. Tên các hãng thuộc về chủ sở hữu của chúng. Bộ giả lập chỉ để thử nghiệm trên máy cá nhân. Nó không có ô nhập mật khẩu, mã OTP hay số thẻ, và mọi màn hình đều mang dải "Giả lập" không tắt được.
