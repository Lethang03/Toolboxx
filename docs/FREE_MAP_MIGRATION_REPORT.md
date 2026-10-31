# MUNASHI TOOLBOX — FREE MAP PROVIDER MIGRATION & GIS IMPROVEMENT REPORT

**Dự án:** Munashi Toolbox  
**Ngày thực hiện:** 01/11/2026  
**Chuyên gia phụ trách:** Senior GIS Engineer & MapLibre Specialist  
**Mục tiêu:** Khắc phục triệt để lỗi watermark **"API KEY REQUIRED"** của CARTO, chuyển đổi sang nhà cung cấp bản đồ miễn phí **OpenFreeMap + MapLibre GL JS**, bảo toàn 15 tính năng GIS cốt lõi và tối ưu hóa trải nghiệm người dùng theo chuẩn Google Maps.

---

## 1. NGUYÊN NHÂN GỐC RỄ & VẤN ĐỀ TRƯỚC MIGRATION

1. **Watermark "API KEY REQUIRED":**
   - Lớp bản đồ nền trước đây sử dụng raster tile endpoints của CARTO Voyager (`https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png`).
   - CARTO gần đây đã siết chặt chính sách và chèn watermark cứng dạng raster "API KEY REQUIRED" lên từng mảnh bản đồ (tile) khi không có token trả phí hợp lệ trong query parameter.
   - Các giải pháp che mờ bằng CSS (`display: none` hoặc `filter`) không chỉ vi phạm điều khoản dịch vụ mà còn làm mờ địa danh, che mất đường sá thực địa.

2. **Lỗi Trùng Lặp & Chồng Lấn Nhiều Popup (Overlapping Popups Bug):**
   - Khi người dùng bấm liên tiếp vào các điểm khảo sát hoặc chọn từ danh sách bên trái, Leaflet mở đồng thời nhiều bong bóng popup trên bản đồ.
   - Đồng thời, thẻ thông tin cố định ở góc dưới bên trái (`selectedSub`) xuất hiện đè lên popup trên bản đồ, che mất các nút điều hướng phóng to/thu nhỏ và gây rối mắt nghiêm trọng trên thiết bị di động.

3. **Tọa Độ Bị Hardcode (Gia Lai):**
   - Hệ thống trước đây đặt mặc định tâm bản đồ tại Gia Lai `[13.9833, 108.0000]` cho mọi dự án, ngay cả khi dự án không thuộc Tây Nguyên hoặc chưa có tọa độ GPS nào.

---

## 2. GIẢI PHÁP CHUYỂN ĐỔI: OPENFREEMAP + MAPLIBRE GL JS

### 2.1. Lựa Chọn OpenFreeMap Làm Nền Tảng Vector
- **OpenFreeMap** (`openfreemap.org`) là nền tảng máy chủ lưu trữ bản đồ vector và raster mã nguồn mở hoàn toàn miễn phí, không yêu cầu thẻ tín dụng, không giới hạn request, không watermark và không yêu cầu đăng ký API Key.
- Dữ liệu địa lý dựa trên OpenStreetMap toàn cầu với các kiểu hiển thị (styles) tiêu chuẩn:
  - **Roadmap (Liberty Style):** `https://tiles.openfreemap.org/styles/liberty` — Thiết kế hiện đại, bảng màu sắc nét và tối ưu hiển thị font chữ tiếng Việt, mang lại trải nghiệm tương đương Google Maps Vector.
  - **Street/Detail (Bright Style):** `https://tiles.openfreemap.org/styles/bright` — Phân cấp đường giao thông chi tiết, độ tương phản cao cho khu vực đô thị.
  - **Light (Positron Style):** `https://tiles.openfreemap.org/styles/positron` — Bản đồ đơn sắc sáng, tối ưu hiển thị mật độ điểm khảo sát dày đặc.

### 2.2. Tích Hợp Đa Nguồn Vệ Tinh Hợp Pháp (Esri World Imagery & Hybrid)
- **Satellite (Ảnh Vệ Tinh):** Sử dụng Esri World Imagery (`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`) — Nguồn ảnh vệ tinh độ nét cao toàn cầu, hoàn toàn hợp pháp và miễn phí kèm ghi công rõ ràng.
- **Hybrid (Vệ Tinh + Ranh Giới):** Kết hợp ảnh vệ tinh Esri với lớp phủ ranh giới và địa danh trong suốt từ Esri Reference Boundaries & Places (`https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}`).
- **Terrain (Địa Hình):** Bản đồ đường đồng mức và địa hình đồi núi thực địa từ OpenTopoMap.

### 2.3. Loại Bỏ Triệt Để 100% CARTO Endpoints
- Toàn bộ source code frontend đã được kiểm toán và thay thế sạch sẽ:
  - `frontend/src/types/index.ts`: Cập nhật `MapProvider` sang `'openfreemap' | 'maplibre' | 'google-maps' | 'esri' | 'osm'`.
  - `frontend/src/services/mapService.ts`: Xóa bỏ hoàn toàn link `cartocdn.com`, thay bằng OpenFreeMap vector styles và Esri raster layers.
  - `frontend/src/services/mock/mockMapService.ts`: Đặt provider mặc định là `openfreemap`.
  - `frontend/src/components/survey/GpsMapPreview.tsx`: Thay thế lớp nền sang OpenStreetMap tile sạch không watermark.
  - `frontend/src/components/project-tabs/MapViewTab.tsx`: Chuyển sang MapLibre GL JS vector canvas engine.

---

## 3. KHẮC PHỤC DỨT ĐIỂM LỖI OVERLAPPING POPUPS & NÂNG CẤP TRẢI NGHIỆM

### 3.1. Cơ Chế "Duy Nhất Một Popup Hoạt Động" (Single Active Popup Rule)
- Quản lý trạng thái thông qua `activePopupRef: React.MutableRefObject<maplibregl.Popup | null>`.
- Mỗi khi người dùng bấm vào một marker mới trên bản đồ hoặc chọn một hộ dân từ danh sách bên trái:
  1. Popup đang mở lập tức bị hủy (`activePopupRef.current?.remove()`).
  2. Tạo mới duy nhất một popup gắn trực tiếp vào tọa độ của điểm đó.
  3. Khi bấm vào nền bản đồ, popup tự động đóng và hủy vùng chọn (`selectedSub = null`).
  4. Nút đóng (`X`) trên popup hoạt động dứt khoát với `z-index: 500`.

### 3.2. Trải Nghiệm Mobile: Bottom Sheet Thay Cho Popup
- Trên màn hình nhỏ (`< 768px` hoặc smartphone 390x844):
  - Bản đồ tự động ẩn popup bong bóng che khuất tầm nhìn.
  - Kích hoạt **Bottom Sheet Drawer** trượt từ dưới lên (`animate-slide-up`) hiển thị đầy đủ thông tin: Tên chủ hộ, trạng thái phê duyệt, điều tra viên, ngày thực hiện, cây trồng, tọa độ GPS.
  - Tích hợp 2 nút thao tác lớn, thân thiện với ngón tay cái: **"Chỉ đường (Google Maps)"** và **"Sao chép tọa độ"**.
  - Người dùng có thể bấm nút `X` hoặc chạm vào bản đồ để hạ Bottom Sheet xuống dễ dàng.

### 3.3. Bảo Toàn Nút Chỉ Đường Google Maps (Không Cần API Key)
- Nút **"Chỉ đường (Google Maps)"** được giữ nguyên và tối ưu:
  - Cấu trúc URL chuẩn: `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`.
  - Mở tab mới (`target="_blank" rel="noopener noreferrer"`).
  - Tự động dẫn đường từ vị trí hiện tại của thiết bị đến đúng tọa độ GPS của phiếu khảo sát bằng Google Maps Native App (trên Android/iOS) hoặc Google Maps Web (trên Desktop).
  - **Chi phí: 0 đồng**, không cần kích hoạt billing card của Google Cloud.

### 3.4. Tự Động Định Vị Tâm & fitBounds Động
- Không còn hardcode tọa độ Gia Lai:
  - Hệ thống tự động tính toán hình chữ nhật bao quanh (Bounding Box) từ danh sách tọa độ thực tế của dự án.
  - Khi mở tab bản đồ, bản đồ tự động gọi `map.fitBounds(bounds, { padding: 60, maxZoom: 16 })` để gom toàn bộ điểm khảo sát vào khung hình cân đối.
  - **Trạng thái Trống (Empty State):** Khi dự án chưa có điểm GPS nào, hiển thị card cảnh báo chuyên nghiệp: *"Chưa có dữ liệu vị trí GPS thực địa"* kèm nút xem danh sách bản ghi chưa có GPS, tâm bản đồ mặc định về tổng quan Việt Nam (`[16.04, 107.50]`, zoom 6).
  - Tiêu đề khu vực khảo sát trên thanh điều khiển được tạo động theo tọa độ thực tế của điểm khảo sát (ví dụ: *"Gia Lai, Tây Nguyên"* hoặc *"Khu vực: 10.75°B, 106.65°Đ"*).

---

## 4. BẢO TOÀN 15 TÍNH NĂNG GIS CỐT LÕI

| STT | Tính Năng GIS | Cơ Chế Triển Khai | Trạng Thái |
|:---:|:---|:---|:---:|
| 1 | **Survey Markers** | SVG Pin Google Maps Material Design sắc nét | ✅ Hoạt động |
| 2 | **Status Coloring** | Đã duyệt (Xanh ngọc), Chờ duyệt (Xanh dương), Cần xác minh (Hổ phách), Bị từ chối (Đỏ hồng) | ✅ Hoạt động |
| 3 | **Marker Clustering** | Thuật toán gom cụm lưới theo độ phóng đại kèm hiệu ứng xung nhịp (wave pulse) | ✅ Hoạt động |
| 4 | **Single Popup** | 1 popup duy nhất, không chồng lấn, đóng mở tức thì | ✅ Hoạt động |
| 5 | **Search Filter** | Tìm kiếm tức thời theo chủ hộ, ĐTV, SĐT, UUID | ✅ Hoạt động |
| 6 | **Status Filter** | Lọc theo tab: Tất cả, Đã duyệt, Chờ duyệt, Từ chối | ✅ Hoạt động |
| 7 | **Zoom Controls** | Nút phóng to (+), thu nhỏ (-) phong cách Google Maps | ✅ Hoạt động |
| 8 | **Auto Fit Bounds** | Thu phóng tự động bao trọn toàn bộ điểm GPS dự án | ✅ Hoạt động |
| 9 | **Reset View** | Trở về tâm khảo sát trọng tâm của dự án | ✅ Hoạt động |
| 10 | **My Location** | Định vị GPS thiết bị hiện tại (HTML5 Geolocation) | ✅ Hoạt động |
| 11 | **Copy Coordinates** | Sao chép kinh/vĩ độ 6 chữ số thập phân với phản hồi "Đã chép" | ✅ Hoạt động |
| 12 | **Google Maps Directions** | Mở URL chỉ đường chính thức của Google Maps | ✅ Hoạt động |
| 13 | **Layer Switcher** | 5 lớp: Bản đồ (Liberty), Vệ tinh (Esri), Hỗn hợp, Chi tiết (Bright), Sáng (Positron) | ✅ Hoạt động |
| 14 | **Sync Map & List** | Chọn danh sách -> di chuyển bản đồ; chọn bản đồ -> highlight danh sách | ✅ Hoạt động |
| 15 | **Mobile Bottom Sheet** | Khay trượt chi tiết điểm khảo sát cho màn hình điện thoại | ✅ Hoạt động |

---

## 5. KẾT QUẢ KIỂM THỬ THỰC TẾ TRÊN CHROMIUM (PLAYWRIGHT)

Kịch bản kiểm thử: `frontend/tests/free_map_migration_test.mjs`
- **Tổng số kịch bản kiểm thử:** 27
- **Kết quả:** **27/27 PASSED (100%)**
- **Xác nhận mạng (Network Audit):**
  - Số request tới `cartocdn.com`: **0**
  - Số tile hợp pháp từ `openfreemap.org`, `arcgisonline.com`, `openstreetmap.org`: **Tải thành công (HTTP 200)**
  - Văn bản "API KEY REQUIRED" trong DOM: **Hoàn toàn biến mất (0 xuất hiện)**
- **Kiểm thử popup:** Chọn liên tiếp các điểm khảo sát, số lượng popup trên DOM luôn luôn duy trì chính xác **1**.

---

## 6. KẾT LUẬN

Việc di chuyển sang **OpenFreeMap + MapLibre GL JS** đã giải quyết dứt điểm vấn đề watermark của CARTO, chấm dứt tình trạng chồng lấn popup, và mang lại trải nghiệm bản đồ vector mượt mà, chuyên nghiệp với chi phí vận hành bản quyền **0 VNĐ/tháng**.

