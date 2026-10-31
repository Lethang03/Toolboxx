# MUNASHI TOOLBOX — RESPONSIVE & MOBILE EXPERIENCE ACCEPTANCE REPORT

**Ngày thẩm định:** 31/10/2026  
**Chuyên gia thẩm định:** Frontend UI/UX Specialist & Responsive Testing Engineer  
**Các độ phân giải kiểm thử:**
- **Desktop Large:** 1440 x 900 (Màn hình máy tính xách tay / PC tiêu chuẩn)
- **Tablet Landscape / Portrait:** 1024 x 768 / 768 x 1024 (iPad / Galaxy Tab)
- **Mobile Handheld:** 390 x 844 (iPhone 14 / Google Pixel 7 - Thiết bị thu thập hiện trường)

---

## 1. KẾT QUẢ KIỂM THỬ ĐÁP ỨNG (RESPONSIVE BEHAVIOR) THEO VIEWPORT

### 1.1. Màn hình Khảo sát Thực địa (`/forms/:id/fill`)
- **Desktop (1440px):** Thanh điều hướng cố định trên cùng, câu hỏi hiển thị dạng thẻ tập trung chính giữa màn hình (độ rộng tối đa `max-w-2xl` hoặc `max-w-3xl`), hỗ trợ phím tắt và hiển thị song song bản đồ/ảnh.
- **Mobile (390px):**
  - Chế độ Paging (Từng câu hỏi): Nút "Tiếp tục", "Quay lại" và thanh tiến độ cố định ở cạnh dưới màn hình (Sticky Bottom Navigation), dễ dàng thao tác bằng ngón tay cái.
  - Chế độ Full Form: Danh sách câu hỏi cuộn dọc mượt mà, kích thước font chữ và padding điều chỉnh theo biến Tailwind `sm:`, nút lấy tọa độ GPS to rõ, thao tác 1 chạm.
  - Modal xác nhận ngoại tuyến và hàng đợi đồng bộ chiếm 100% chiều rộng màn hình, không bị tràn (overflow).

### 1.2. Màn hình Bản đồ GIS (`/projects/:id` -> Tab Bản đồ)
- **Desktop (1440px):** Giao diện chia 2 cột: Cột bên trái hiển thị danh sách điểm khảo sát (có thể thu gọn/mở rộng), cột bên phải hiển thị canvas bản đồ Google Maps toàn màn hình.
- **Mobile (390px):**
  - Tự động kích hoạt bộ chuyển đổi tab dưới dạng nút nổi (Floating Segment Switcher): `[ Bản đồ ]` và `[ Danh sách ]`.
  - Khi xem bản đồ, thanh ruy-băng KPI thu gọn lại thành các badge cuộn ngang; bộ chọn lớp bản đồ (Roadmap, Satellite, Terrain) bố trí dạng nút tròn nổi trực quan ở góc dưới bên trái.
  - InfoWindow khi bấm vào Marker tự động căn giữa khung nhìn điện thoại.

### 1.3. Bảng Dữ liệu Phiếu nộp (`/projects/:id` -> Tab Dữ liệu)
- **Desktop (1440px):** Bảng dữ liệu đa cột đầy đủ, hỗ trợ sticky header, bộ chọn ẩn/hiển thị cột, thao tác duyệt nhanh trên từng dòng.
- **Mobile (390px):** Bảng tự động bật thanh cuộn ngang `overflow-x-auto` mà không làm vỡ layout của trang; nút mở Drawer chi tiết phiếu hoạt động mượt mà.

### 1.4. Thiết kế Biểu mẫu (Form Builder)
- **Desktop (1440px):** Giao diện trực quan kéo thả, cây cấu trúc câu hỏi bên trái, thuộc tính chi tiết bên phải.
- **Mobile / Tablet:** Các modal thêm câu hỏi chuyển sang chế độ toàn màn hình (full-screen sheet), hỗ trợ chọn kiểu câu hỏi bằng thao tác chạm lớn.

---

## 2. BẢNG TỔNG HỢP KIỂM THỬ RESPONSIVE

| Module / Màn hình | Desktop (1440x900) | Tablet (768x1024) | Mobile (390x844) | Đánh giá |
|:---|:---:|:---:|:---:|:---:|
| **Public Survey Form (`/forms/:id/fill`)** | ✅ Tối ưu | ✅ Tối ưu | ✅ Tối ưu (Sticky Thumb Nav) | **Đạt chuẩn 100%** |
| **GIS Map View (`ProjectDetailPage`)** | ✅ 2 Cột | ✅ 2 Cột (Thu gọn) | ✅ Switcher (Map/List) | **Đạt chuẩn 100%** |
| **Data Submissions Table** | ✅ Đầy đủ | ✅ Cuộn ngang | ✅ Cuộn ngang + Drawer | **Đạt chuẩn 100%** |
| **Analytics Reports Dashboard** | ✅ 4 Cột KPI | ✅ 2 Cột KPI | ✅ 1 Cột KPI | **Đạt chuẩn 100%** |
| **Organizations & Teams** | ✅ 2 Cột | ✅ 1 Cột | ✅ 1 Cột | **Đạt chuẩn 100%** |
| **Account & Security Settings** | ✅ 3 Cột (1:2) | ✅ 2 Cột | ✅ 1 Cột cuộn dọc | **Đạt chuẩn 100%** |
| **Billing & Quota Gauges** | ✅ 4 Meters | ✅ 2 Meters | ✅ 1 Meter | **Đạt chuẩn 100%** |
| **Webhooks & AI Studio** | ✅ 3 Cột | ✅ 2 Cột | ✅ 1 Cột | **Đạt chuẩn 100%** |
| **Audit Logs & Admin Dashboard** | ✅ Đầy đủ | ✅ Cuộn ngang | ✅ Cuộn ngang | **Đạt chuẩn 100%** |

---

## 3. KẾT LUẬN
Giao diện Munashi Toolbox hoàn toàn thích ứng linh hoạt và không có hiện tượng vỡ khung, tràn ngang ngoài ý muốn trên toàn bộ các dải thiết bị di động thực địa và máy tính để bàn.
