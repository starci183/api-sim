# Dùng trong kiểm thử đầu cuối

Bài kiểm thử ứng dụng của bạn có thể lấy api-sim làm thế giới bên ngoài: một cửa hàng riêng, một khách do nó đóng vai, phần đọc những gì ứng dụng đã thay đổi ở nhà cung cấp, chờ mà không cần ngủ, và xong thì không để lại gì.

## Cần có

- Một khóa truy cập: đăng nhập web, mở **Kết nối AI** (`/connect`) rồi tạo khóa. Đặt khóa vào biến môi trường, ví dụ `SIM_KEY`, và không commit. Khóa chỉ mở những cửa hàng do chính nó tạo: không mở cửa hàng khác, tài khoản hay các khóa của bạn.
- Địa chỉ API, ví dụ `http://127.0.0.1:4901`, trong `SIM_URL`.
- Node 22 trở lên và TypeScript. Tệp nó dùng không import gì.

## Một bài kiểm thử

```ts
const shop = await openSimShop({ url: process.env.SIM_URL ?? "", key: process.env.SIM_KEY ?? "" }, "Bài của tôi")
try {
    await shop.webhook("meta", "http://127.0.0.1:3000/webhooks/meta")
    await shop.act("meta", "messages", { profileId: "p-an", platform: "messenger", text: "Phòng 2 còn trống không?" })
    // ứng dụng nhận webhook rồi trả lời; chờ câu trả lời, tối đa 30 giây
    await shop.until("meta", (now) => now.messages.some(({ to }) => to === "p-an"), 30)
} finally {
    await shop.close()
}
```

Nối ứng dụng bằng khóa của cửa hàng: `await shop.connection("meta")` cho địa chỉ nhà cung cấp trả lời và các cài đặt của nó.

## Điều được bảo đảm

- Mỗi cửa hàng có khóa, dữ liệu và địa chỉ webhook riêng, nên hai bài mỗi bài một cửa hàng chạy cùng lúc được. Một khóa truy cập giữ tối đa 3 cửa hàng cùng lúc, trong tổng 10 cửa hàng của bản cài dùng chung, hoặc 6 cửa hàng của chủ khóa khi [mỗi người có cửa hàng riêng](./server.md#ai-thấy-gì); quá số đó thì việc tạo bị từ chối kèm lý do. Đóng cửa hàng trong `finally`; cửa hàng còn lại sau một lần chạy lỗi vẫn hiện ở `GET /_sim/shops` với cùng khóa và xóa được.
- Gọi bằng khóa, `/_sim` trả lời "không tìm thấy" cho mọi cửa hàng khóa không tạo, và cho các cửa dùng chung (đồng hồ, dữ liệu mẫu, người đóng vai, đặt lại, kịch bản). Khóa được xem danh sách thao tác (`GET /_sim/actions`), đọc nhật ký của một cửa hàng của nó (`GET /_sim/log?shop=<id>`) và gửi lại một lần gửi webhook của cửa hàng của nó.
- Người đăng nhập vẫn thấy cửa hàng do khóa tạo, và vẫn giữ chúng khi khóa bị thu hồi.
- Đồng hồ và những người được đóng vai là chung cho mọi cửa hàng và không mở cho khóa.
- `read` chỉ trả các trường có tên trong `Outcomes`. Cần thứ khác thì dùng `data`, dạng theo nhà cung cấp và có thể đổi.
- Chờ không được thì lỗi nói rõ nhà cung cấp đang giữ gì.

## Tệp

Chép `ext/docs/end-to-end/api-sim-test.ts` trong kho mã của api-sim vào thư mục kiểm thử của bạn. Bộ kiểm thử đầu cuối của api-sim import đúng tệp đó, nên nó chạy được với phiên bản bạn đang đọc. Tệp `api-sim-app.ts` bên cạnh cho thấy các lời gọi mà ứng dụng được kiểm thử gửi đến nhà cung cấp mô phỏng.
