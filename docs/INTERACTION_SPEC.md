# INTERACTION SPECIFICATION — MUNASHI TOOLBOX

**Mục tiêu:** Mô tả hành vi tương tác động, luồng người dùng (User Flows), chuyển đổi trạng thái và xử lý lỗi trên giao diện.  

---

## 1. FORM BUILDER INTERACTION SPEC
1. **Thêm câu hỏi mới:**
   - Người dùng bấm nút "+ Thêm câu hỏi" -> Modal chọn loại câu hỏi (20 loại) xuất hiện.
   - Khi chọn loại câu hỏi, câu hỏi được chèn vào cuối canvas với nhãn mặc định và mã định danh tự sinh dạng `q_<timestamp>`.
2. **Kéo thả sắp xếp thứ tự câu hỏi (Drag and Drop):**
   - Người dùng giữ icon tay cầm (Grip icon) để di chuyển câu hỏi lên/xuống hoặc kéo thả vào trong/ngoài Nhóm (Group / Repeat Group).
   - Thứ tự hiển thị tự động cập nhật trong thuộc tính `order` của schema JSON.
3. **Thiết lập Skip Logic:**
   - Tại tab "Logic", người dùng chọn câu hỏi điều kiện, toán tử (`bằng`, `khác`, `lớn hơn`, `chứa trong`), và giá trị so sánh.
   - Hệ thống tự động sinh biểu thức XPath chuẩn ODK: `selected(${farming}, 'yes')`.
4. **Kiểm tra tính hợp lệ biểu mẫu (Form Validation):**
   - Khi bấm "Validate", hệ thống gửi schema tới `/api/v1/forms/{id}/validate/`.
   - Nếu có lỗi (ví dụ: vòng lặp logic vô tận, trùng mã câu hỏi), giao diện hiển thị banner cảnh báo màu đỏ và highlight trực tiếp câu hỏi gây lỗi.

---

## 2. DATA COLLECTION & SUBMISSION INTERACTION SPEC
1. **Thu thập dữ liệu Web Form (Online & Offline):**
   - Khi người dùng điền câu hỏi, nếu câu hỏi vi phạm ràng buộc (ví dụ: tuổi ngoài khoảng 18-120), dòng chữ cảnh báo màu đỏ xuất hiện ngay lập tức bên dưới ô nhập liệu.
   - Khi mất mạng (Offline), biểu tượng wifi gạch chéo xuất hiện ở thanh tiêu đề, nút "Gửi phiếu" chuyển thành "Lưu ngoại tuyến". Bản ghi được lưu an toàn vào `IndexedDB`.
   - Khi có mạng trở lại, hệ thống hiển thị thanh thông báo: "Đã có kết nối mạng. Bạn có 3 phiếu đang chờ gửi. [Bấm để đồng bộ]".
2. **Gửi phiếu thành công:**
   - Hiển thị màn hình xác nhận với mã UUID của phiếu, cung cấp 2 lựa chọn: "Điền phiếu mới" hoặc "Xem danh sách đã gửi".

---

## 3. SUBMISSIONS MANAGEMENT INTERACTION SPEC
1. **Lọc và tìm kiếm:**
   - Ô tìm kiếm hỗ trợ debounce 300ms, tự động gửi query `?search=...` lên server.
   - Bộ lọc theo cột cho phép chọn nhanh các trạng thái thẩm định: `Đã gửi (Submitted)`, `Đã duyệt (Approved)`, `Bị từ chối (Rejected)`.
2. **Thao tác hàng loạt (Bulk Actions):**
   - Khi chọn ít nhất 1 checkbox trong bảng, thanh công cụ `Bulk Action Toolbar` trượt từ đáy màn hình lên, cung cấp các nút: "Duyệt tất cả đã chọn", "Từ chối đã chọn", "Xóa đã chọn".
   - Thao tác xóa hàng loạt bắt buộc hiển thị modal xác nhận yêu cầu người dùng gõ từ "XAC NHAN" để tránh bấm nhầm.

