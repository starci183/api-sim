# Kết nối AI  (gallery: connect/ai, route /connect)
Mục tiêu: lời thầy: "có thêm 1 phần là mcp, /mcp trong backend để api làm, kiểu cho user xài". Người dùng nối Claude Code, Cursor hay Codex vào api-sim trong một phút, rồi nhờ AI thử giúp.
Thao tác: cần API (đang được làm ở nhánh khác): GET /mcp-keys, POST /mcp-keys (trả khoá đầy đủ đúng một lần), DELETE /mcp-keys/:id; cửa MCP là POST /mcp của máy chủ api.
Dữ liệu: khoá có tên, ngày tạo, lần dùng cuối, hết hạn (có thể không); tối đa 10 khoá còn sống. Mẫu: "Claude Code ở máy nhà", tạo 29/12/2026, dùng 5 phút trước; "Cursor công ty", tạo 28/12/2026, chưa dùng. Khoá trên bản vẽ viết apisim_…, không bao giờ một chuỗi trông như thật. Địa chỉ: https://api.api-sim.starci.org/mcp.
Trạng thái, mỗi cái một section: connect/ai (đã có hai khoá); connect/ai-empty (chưa có khoá, cả trang là ba bước); connect/ai-editing (hộp thoại đặt tên khoá, một lỗi); connect/ai-created (khoá mới hiện đúng một lần, kèm đoạn cấu hình đã điền sẵn khoá, chép một lần là xong); connect/ai-revoke (hỏi trước khi thu hồi, nói AI nào sẽ ngừng); connect/ai-limit (đủ 10 khoá); connect/ai-loading; connect/ai-error.
Quyền: mỗi người chỉ thấy khoá của mình. Dữ liệu giả lập dùng chung nên AI của bạn cũng đụng vào dữ liệu người khác đang thử: một câu, đặt cạnh nút tạo khoá.
Bố cục: khung như 03. (1) Đầu trang: một câu nói AI làm được gì, nút "Tạo khoá". (2) Cách nối: tab theo ứng dụng (Claude Code, Cursor, Codex, Ứng dụng khác), mỗi tab một đoạn cấu hình chép được; cú pháp thật do nhánh kia xác nhận, bản vẽ đặt chỗ bằng địa chỉ và header Authorization: Bearer. (3) Khoá của bạn: bảng tên, tạo lúc, dùng lần cuối, Thu hồi. (4) Thử nói với AI: ba câu mẫu chép được, giống trang giới thiệu. (5) Hàng gập: "AI làm được những gì", câu trả lời trên hàng là số công cụ, mở ra là danh sách tên và một câu.
Grammar: Page, Section, Tabs, CodeBlock, CopyField, DataTable, Dialog, AlertDialog, Accordion, EmptyNotice.
Hành động chính: "Tạo khoá".
Lọc: không (tối đa 10).
Việc đổi: trang mới.
Xung đột: không.
