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

## 2. DATA COLLECTION & FIELD SURVEY INTERACTION SPEC (NÂNG CẤP MỚI)

1. **Quy trình Điều hướng Từng bước (Step-by-Step Flow):**
   - Hệ thống tự động chia biểu mẫu thành 4–5 bước chuyên đề.
   - Khi người dùng nhấn nút **"Tiếp tục"**:
     - Hệ thống kích hoạt hàm `validateStep(currentStepIndex)`.
     - Nếu có lỗi (thiếu câu bắt buộc, tuổi < 18, diện tích $\le 0$): Thẻ câu hỏi bị rung nhẹ (`animate-shake`), đóng khung viền đỏ, và tự động cuộn màn hình mượt mà (`scrollIntoView({ behavior: 'smooth', block: 'center' })`) tới câu hỏi lỗi đầu tiên.
     - Nếu hợp lệ: Tự động chuyển bước tiếp theo, cuộn về đầu trang `window.scrollTo(0, 0)`, thanh tiến độ cập nhật % hoàn thành.
2. **Chế độ Xem Toàn bộ Biểu mẫu (Full Form Mode Toggle):**
   - Người dùng có thể bấm nút **"Toàn bộ"** trên thanh tiêu đề bất cứ lúc nào.
   - Hệ thống chuyển đổi ngay lập tức sang hiển thị tất cả các phần trên một trang duy nhất.
   - Toàn bộ dữ liệu đã nhập, trạng thái thẩm định và tọa độ GPS được bảo toàn 100%.
3. **Tương tác Thẻ Lựa chọn (Option & Checkbox Cards):**
   - Chạm vào bất kỳ vị trí nào trên thẻ để chọn/bỏ chọn.
   - Phản hồi thị giác tức thì trong vòng 50ms: viền xanh dương đậm, nền xanh pastel, biểu tượng dấu tích xuất hiện.
4. **Lưu nháp Tự động & Khôi phục Sau khi Mất Điện/Tải lại Trang:**
   - Debounce 800ms sau mỗi thao tác nhập liệu: Hệ thống ghi toàn bộ state vào `localStorage` (khóa `munashi_survey_draft_${id}`).
   - Khi tải lại trang (F5): Hệ thống kiểm tra và hiển thị thanh thông báo màu hổ phách: *"Phát hiện bản nháp chưa gửi lưu lúc HH:mm:ss"*.
   - Nhấn **"Khôi phục bản nháp"**: Toàn bộ câu trả lời, tọa độ GPS và bước đang điền dở được khôi phục nguyên vẹn.
5. **Màn hình Rà soát Thông tin Trước khi Gửi (Review Screen):**
   - Tại bước cuối cùng, người dùng bấm **"Rà soát thông tin"** để vào màn hình tổng kết.
   - Mỗi phần được gói gọn trong 1 Card tóm tắt có nút **"Chỉnh sửa"** (nhấp vào sẽ quay thẳng về bước đó).
   - Nếu còn thiếu câu hỏi bắt buộc, hệ thống hiển thị huy hiệu đỏ *"Chưa điền (Bắt buộc)"* và vô hiệu hóa nút gửi cho đến khi thông tin đầy đủ.
6. **Xác nhận Thành công (Success Screen):**
   - Hiển thị mã UUID định danh phiếu kèm nút sao chép nhanh vào clipboard.
   - Lựa chọn linh hoạt: "Điền phiếu khảo sát mới" hoặc "Về trang dự án".

---

## 3. SUBMISSIONS MANAGEMENT INTERACTION SPEC
1. **Lọc và tìm kiếm:**
   - Ô tìm kiếm hỗ trợ debounce 300ms, tự động lọc danh sách phiếu.
   - Bộ lọc theo cột cho phép chọn nhanh các trạng thái thẩm định: `Đã gửi (Submitted)`, `Đã duyệt (Approved)`, `Bị từ chối (Rejected)`.
2. **Thao tác hàng loạt (Bulk Actions):**
   - Khi chọn ít nhất 1 checkbox trong bảng, thanh công cụ `Bulk Action Toolbar` trượt từ đáy màn hình lên, cung cấp các nút: "Duyệt tất cả đã chọn", "Từ chối đã chọn", "Xóa đã chọn".
   - Thao tác xóa hàng loạt bắt buộc hiển thị modal xác nhận an toàn.
