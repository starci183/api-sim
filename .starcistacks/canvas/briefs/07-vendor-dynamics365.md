# Trang Dynamics 365  (gallery: vendor/workbench-dynamics365, vendor/settings-dynamics365, route /dynamics365)
Mục tiêu: đóng vai nhân viên bán hàng hoặc khách điền form, bấm một việc, thấy app của mình nhận webhook gì; điền khoá và webhook ở tab Cấu hình.
Thao tác: cần API đã có: GET /_sim/actions, POST /_sim/dynamics365/:action, GET /_sim/dynamics365, PUT /_sim/app/dynamics365.
Dữ liệu: tám hành động trong be/src/modules/domain/dynamics365/dynamics365-action.policy.ts; bản ghi mẫu trong dynamics365-seed.policy.ts.
Trạng thái, mỗi cái một section: vendor/workbench-dynamics365 (vừa duyệt lead, app trả 200); vendor/settings-dynamics365 (tab Cấu hình).
Quyền: người đã đăng nhập.
Bố cục: khuôn trang hãng của brief 04. Menu có nhóm "Kế toán và CRM". Biểu tượng Dynamics 365 của Microsoft để nguyên, tên sản phẩm luôn đứng cạnh.
Grammar: như brief 04.
Hành động chính: tên của việc đang chọn; ở tab Cấu hình là "Lưu cấu hình".
Lọc: không.
Việc đổi: thêm một hãng, không đổi khuôn.
Xung đột: không.
