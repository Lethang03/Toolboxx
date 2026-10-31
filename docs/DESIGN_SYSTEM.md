# DESIGN SYSTEM SPECIFICATION — MUNASHI TOOLBOX

**Mục tiêu:** Quy chuẩn giao diện người dùng, đảm bảo tính nhất quán của hệ thống frontend Antigravity.  
**Nguyên tắc cốt lõi:** Giữ nguyên 100% màu sắc, bố cục, font chữ, kích thước component đã được nghiệm thu.  

---

## 1. BẢNG MÀU CHUẨN (COLOR PALETTE)
- **Primary / Brand:**
  - `primary-50`: `#eff6ff`
  - `primary-500`: `#3b82f6` (Blue - Màu thương hiệu chính)
  - `primary-600`: `#2563eb` (Hover state)
  - `primary-700`: `#1d4ed8` (Active state)
- **Neutral / Grayscale:**
  - `slate-50`: `#f8fafc` (Nền giao diện chính)
  - `slate-100`: `#f1f5f9` (Nền thẻ card phụ)
  - `slate-200`: `#e2e8f0` (Đường viền border)
  - `slate-600`: `#475569` (Màu chữ phụ / Subtitle)
  - `slate-900`: `#0f172a` (Màu chữ chính / Headings)
- **Status / Feedback:**
  - Success: `emerald-500` (`#10b981`) - Phiếu đã phê duyệt / Gửi thành công
  - Warning: `amber-500` (`#f59e0b`) - Cảnh báo / Phiếu chờ thẩm định
  - Danger / Error: `rose-500` (`#f43f5e`) - Lỗi xác thực / Phiếu bị từ chối / Xóa
  - Info: `sky-500` (`#0ea5e9`) - Thông báo thông tin

---

## 2. TYPOGRAPHY & LAYOUT
- **Font Family:** `Inter`, system-ui, -apple-system, sans-serif.
- **Font Sizes:**
  - Display: `24px` (font-bold) cho tiêu đề trang chính.
  - Heading: `18px` (font-semibold) cho tiêu đề thẻ và nhóm câu hỏi.
  - Body: `14px` (font-normal) cho nội dung văn bản và nhãn câu hỏi.
  - Caption: `12px` (font-medium) cho metadata, thời gian và badge trạng thái.
- **Layout Structure:**
  - Sidebar cố định bên trái (`w-64`), chứa navigation chính.
  - Topbar cố định phía trên (`h-16`), chứa Breadcrumbs, Tìm kiếm nhanh, Thông báo và Avatar tài khoản.
  - Content Area mở rộng (`flex-1 bg-slate-50 min-h-screen p-6`), tự động co giãn theo responsive (Desktop, Tablet, Mobile).

---

## 3. UI COMPONENTS CATALOG
1. **Buttons:** Primary, Secondary, Outline, Danger, Ghost. Luôn có trạng thái `is-loading` hiển thị icon Spinner xoay khi đang gửi API.
2. **Inputs & Form Controls:** Text, Number, Select One, Select Multiple, Datepicker, GPS Capture (tự động lấy vị trí hiện tại qua Geolocation API), File Upload dropzone.
3. **Data Table:** Hỗ trợ Sticky Header, Checkbox chọn nhiều dòng (Bulk Selection), Sắp xếp theo cột (Sortable), Phân trang (Pagination) và Bộ lọc nhanh.
4. **Modals & Drawers:** Hiển thị mượt mà với backdrop mờ (`backdrop-blur-sm`), tự động khóa cuộn trang nền (`overflow-hidden`).
5. **Toast Notifications:** Thông báo phản hồi xuất hiện góc trên bên phải, tự động biến mất sau 4.000ms.

---

## 4. MODERN FIELD SURVEY — DESIGN SPECIFICATION (BỔ SUNG REDESIGN)

Được áp dụng chuyên biệt cho phân hệ thu thập dữ liệu thực địa `/forms/:id/fill`:

1. **Thẻ Câu hỏi (Question Cards):**
   - Nền trắng tinh khiết (`bg-white`), góc bo 16px (`rounded-2xl`), đường viền mờ `border-slate-200/90`.
   - Khoảng đệm `p-5 sm:p-6`, hiệu ứng shadow nhẹ `shadow-xs`.
   - Trạng thái có lỗi: Viền đỏ `border-rose-400 bg-rose-50/15 ring-2 ring-rose-400/20` kết hợp animation rung cảnh báo (`animate-shake`).
2. **Thẻ Lựa chọn Cao cấp (Option & Checkbox Cards):**
   - Chiều cao $\ge 48$px, vùng bấm chiếm trọn chiều ngang.
   - Trạng thái chọn: Nền xanh dương dịu `bg-primary-50/40`, viền xanh đậm `border-primary-600`, vòng sáng `ring-1 ring-primary-500`, kèm biểu tượng Checkmark xác nhận.
3. **Thanh Điều hướng Dưới chân Di động (Sticky Bottom Navigation Bar):**
   - Nằm cố định ở đáy màn hình điện thoại (`sticky bottom-0 z-40`).
   - Nền kính mờ `bg-white/95 backdrop-blur-md`, viền trên `border-t border-slate-200/90`, bóng đổ nổi `shadow-lg`.
   - Đảm bảo vùng ngón tay cái dễ dàng bấm các nút "Quay lại", "Lưu nháp", "Tiếp tục".
4. **Thanh Tiến độ Thông minh (Dynamic Progress):**
   - Thanh trượt đồ họa gradient `from-primary-600 via-indigo-600 to-emerald-500`.
   - Tự động trừ các câu hỏi bị ẩn bởi Skip Logic ra khỏi mẫu số để tiến độ phản ánh đúng 100% khi điền xong.
5. **Thẻ Định vị GPS & Thước đo Sai số:**
   - 4 ô thông số: Vĩ độ (Lat), Kinh độ (Lng), Độ chính xác ($\pm$m), Chất lượng vệ tinh (Xuất sắc $\le 5$m, Tốt $5-15$m, Cần cải thiện $>15$m).
6. **Màn hình Thành công Chuẩn SaaS:**
   - Nút sao chép mã UUID 1-click, định dạng ngày giờ gửi chi tiết, các nút hành động tiếp theo.

## 5. GOOGLE MAPS GIS EXPERIENCE — DESIGN SPECIFICATION (BỔ SUNG MAP REDESIGN)

Được áp dụng chuyên biệt cho phân hệ bản đồ GIS (`MapViewTab.tsx`) và widget định vị (`GpsMapPreview.tsx`):

1. **Bảng màu Ghim Ghim (Status Marker Palette):**
   - Đã phê duyệt (Approved): Xanh ngọc Emerald (`#10b981`), viền trắng 2px, đổ bóng mềm mại `drop-shadow(0 3px 6px rgba(0,0,0,0.35))`.
   - Chờ duyệt / Mới gửi (Submitted): Xanh dương Blue (`#3b82f6`).
   - Cần xác minh (Flagged): Vàng hổ phách Amber (`#f59e0b`).
   - Bị từ chối (Rejected): Đỏ ruby Rose (`#ef4444`).
   - Trạng thái đang chọn (Active Pin): Phóng to 38px kèm vòng tròn đứt đoạn xoay tròn (`spin animation`).
2. **Huy hiệu Gom cụm (Clustering Badges):**
   - Cụm nhỏ (2–9 điểm): Huy hiệu tròn Xanh lam (`#3b82f6`) đường kính 36px kèm hiệu ứng sóng xung động (`ping animation`).
   - Cụm vừa (10–29 điểm): Huy hiệu tròn Xanh ngọc (`#10b981`) đường kính 44px.
   - Cụm lớn ($\ge 30$ điểm): Huy hiệu tròn Tím thẫm (`#8b5cf6`) đường kính 52px.
3. **Thẻ Thông tin Google Maps InfoWindow:**
   - Bo góc 14px (`rounded-xl`), đổ bóng đa lớp `box-shadow: 0 12px 30px -4px rgba(0, 0, 0, 0.18)`.
   - Nút "Chỉ đường (Google Maps)" màu xanh thương hiệu Google (`#1a73e8`), bo góc 6px, bóng đổ tinh tế.
   - Nút "Sao chép tọa độ" màu trắng viền xám nhẹ, phản hồi "Đã chép" trong 2.5s.
4. **Thanh Điều khiển Nổi (Floating Controls Group):**
   - Nền kính mờ `bg-white/95 backdrop-blur-sm`, bo góc 12px, viền xám mỏng `border-slate-200`, bóng đổ trung bình `shadow-md`.
   - Phím chức năng tối thiểu $36 \times 36$px, phản hồi di chuột `hover:bg-slate-50`.
5. **Dải Chỉ số KPI Ribbon (Metric Bar):**
   - Bố cục 5 cột responsive (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-5`), bo góc 12px, icon kích thước 20px nằm trong hộp nền màu mềm.

