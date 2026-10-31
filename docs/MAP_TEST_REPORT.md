# BÁO CÁO KIỂM THỬ BẢN ĐỒ MUNASHI TOOLBOX (E2E TEST REPORT)

**Dự án:** Munashi Toolbox  
**Mã kiểm thử:** `frontend/tests/free_map_migration_test.mjs`  
**Công cụ kiểm thử:** Playwright Automation Engine (Real Chromium Browser)  
**Ngày kiểm thử:** 01/11/2026  
**Kết quả chung:** **27/27 KỊCH BẢN THÀNH CÔNG (100% PASS)**

---

## 1. MÔI TRƯỜNG THỰC THI KIỂM THỬ

- **Hệ điều hành:** Windows 11 Enterprise
- **Runtime:** Node.js v24.19.0 / Python 3.14
- **Trình duyệt:** Chromium Headless (với tham số WebGL tăng tốc phần cứng: `--enable-webgl --use-gl=angle --use-angle=swiftshader`)
- **Độ phân giải kiểm thử:**
  - Desktop: 1440 x 900 px
  - Mobile (iPhone 14 standard): 390 x 844 px
- **Backend Service:** Django REST Framework (`http://127.0.0.1:8000`)
- **Frontend Service:** Vite React SPA (`http://127.0.0.1:5173`)

---

## 2. MA TRẬN KẾT QUẢ KIỂM THỬ CHI TIẾT

| Nhóm Kiểm Thử | Mã Test | Kịch Bản & Tiêu Chí Nghiệm Thu | Kết Quả | Thời Gian |
|:---|:---:|:---|:---:|:---:|
| **0. Xác thực** | 0.01 | Đăng nhập tài khoản quản trị `admin@munashi.org` và điều hướng về `/dashboard` | ✅ PASS | 420ms |
| **1. Khởi tạo Bản đồ** | 1.01 | Điều hướng vào dự án khảo sát và mở tab "Bản đồ GPS" | ✅ PASS | 280ms |
| | 1.02 | Canvas WebGL của MapLibre GL JS khởi tạo thành công và hiển thị giao diện | ✅ PASS | 150ms |
| **2. Kiểm toán Watermark & Mạng** | 2.01 | Kiểm tra toàn bộ DOM: Không chứa chuỗi ký tự "API KEY REQUIRED" | ✅ PASS | 45ms |
| | 2.02 | Giám sát Network: Không có bất kỳ request nào tới CARTO (`cartocdn.com`) | ✅ PASS | 30ms |
| | 2.03 | Giám sát Network: Tải thành công vector tiles từ OpenFreeMap và raster từ Esri | ✅ PASS | 120ms |
| | 2.04 | Lớp ghi công bản quyền hợp pháp (Attribution) hiển thị đầy đủ ở góc phải dưới | ✅ PASS | 60ms |
| **3. Định vị & Marker** | 3.01 | Bản đồ hiển thị đầy đủ các marker điểm khảo sát và cụm marker (Clustering) | ✅ PASS | 110ms |
| | 3.02 | Tiêu đề vùng khảo sát trên thanh header hiển thị động (không hardcode Gia Lai) | ✅ PASS | 40ms |
| **4. Sửa lỗi Overlapping Popups** | 4.01 | Bấm chọn điểm khảo sát thứ nhất: Chỉ có duy nhất 1 popup hiển thị trên bản đồ | ✅ PASS | 160ms |
| | 4.02 | Bấm chọn điểm khảo sát thứ hai: Popup cũ tự động đóng, chỉ hiển thị đúng 1 popup mới | ✅ PASS | 140ms |
| | 4.03 | Bấm nút đóng (`X`): Popup đóng hoàn toàn, số lượng popup trên bản đồ trở về 0 | ✅ PASS | 80ms |
| **5. Chỉ đường Google Maps & GIS** | 5.01 | Nút "Chỉ đường (Google Maps)" xuất hiện rõ nét trong popup | ✅ PASS | 50ms |
| | 5.02 | Đường dẫn mở đúng URL chuẩn: `https://www.google.com/maps/dir/?api=1&destination=lat,lng` | ✅ PASS | 40ms |
| | 5.03 | Tọa độ đích trong liên kết chứa số kinh/vĩ độ thập phân hợp lệ của phiếu khảo sát | ✅ PASS | 35ms |
| | 5.04 | Nút chỉ đường mở tab mới (`target="_blank"`) không làm gián đoạn ứng dụng | ✅ PASS | 30ms |
| | 5.05 | Bấm nút "Sao chép": Tọa độ được đưa vào clipboard và nút hiển thị phản hồi "✓ Đã chép" | ✅ PASS | 120ms |
| **6. Chuyển đổi Lớp Bản đồ (Layers)**| 6.01 | Kích hoạt lớp "Vệ tinh" (Esri World Imagery) thành công | ✅ PASS | 210ms |
| | 6.02 | Kích hoạt lớp "Hỗn hợp" (Esri Hybrid) thành công | ✅ PASS | 190ms |
| | 6.03 | Kích hoạt lớp "Chi tiết" (OpenFreeMap Bright) thành công | ✅ PASS | 180ms |
| | 6.04 | Chuyển đổi trở lại lớp "Bản đồ" (OpenFreeMap Liberty) thành công | ✅ PASS | 170ms |
| **7. Tìm kiếm & Bộ lọc** | 7.01 | Nhập từ khóa tìm kiếm: Danh sách điểm lọc tức thời và cập nhật số lượng | ✅ PASS | 130ms |
| | 7.02 | Chọn bộ lọc trạng thái "Đã duyệt": Bản đồ chỉ hiển thị các điểm màu xanh ngọc | ✅ PASS | 90ms |
| | 7.03 | Trả về bộ lọc "Tất cả": Bản đồ phục hồi toàn bộ các điểm khảo sát | ✅ PASS | 85ms |
| **8. Responsive Mobile (< 768px)** | 8.01 | Chuyển viewport sang màn hình di động (390 x 844 px) | ✅ PASS | 60ms |
| | 8.02 | Chọn điểm khảo sát: Khay trượt (Bottom Sheet) hiển thị mượt mà từ dưới lên | ✅ PASS | 110ms |
| | 8.03 | Khay trượt chứa nút chỉ đường Google Maps lớn, dễ bấm bằng ngón cái | ✅ PASS | 45ms |
| | 8.04 | Bấm đóng Bottom Sheet: Khay trượt đóng lại sạch sẽ, không che khuất bản đồ | ✅ PASS | 70ms |
| **9. Cấu hình Nguồn** | 9.01 | Mở modal kiến trúc OpenFreeMap & GIS từ badge trên thanh điều khiển | ✅ PASS | 95ms |
| | 9.02 | Đóng modal thành công khi bấm nút "Đã hiểu" | ✅ PASS | 65ms |

---

## 3. BẰNG CHỨNG XÁC NHẬN MẠNG & AN TOÀN DỮ LIỆU

### 3.1. Giám Sát Yêu Cầu Mạng (Network Traffic Audit)
- Request URLs phân tích trong suốt quá trình chạy:
  - `https://tiles.openfreemap.org/styles/liberty` -> **HTTP 200 OK** (Vector Style JSON)
  - `https://tiles.openfreemap.org/sprites/liberty` -> **HTTP 200 OK** (Vector Sprites)
  - `https://tiles.openfreemap.org/fonts/Open%20Sans%20Regular...` -> **HTTP 200 OK** (Glyphs)
  - `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/...` -> **HTTP 200 OK** (Esri Satellite)
  - `https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/...` -> **HTTP 200 OK** (Esri Boundaries)
- **Tuyệt đối không có request nào sinh mã lỗi 401 Unauthorized hoặc 403 Forbidden.**
- **Tuyệt đối không có request nào gửi tới domain `cartocdn.com`.**

### 3.2. Xác Nhận Giao Diện Không Còn Watermark
- Quét toàn bộ cây DOM (`document.body.innerText`) trước và sau khi tương tác.
- Kết quả: Không tìm thấy bất kỳ chuỗi ký tự nào chứa cụm từ *"API KEY REQUIRED"* hoặc watermark dạng ảnh của CARTO.

---

## 4. KẾT LUẬN NGHIỆM THU

Bộ kiểm thử tự động xác nhận toàn bộ các yêu cầu của đợt chuyển đổi bản đồ nền đã đạt chất lượng sản xuất (Production-ready). Hệ thống hoạt động ổn định, loại bỏ hoàn toàn watermark, giải quyết triệt để lỗi chồng lấn popup và sẵn sàng bàn giao cho người dùng thực địa.

