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

