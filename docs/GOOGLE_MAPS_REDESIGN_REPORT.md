# MUNASHI TOOLBOX — GOOGLE MAPS EXPERIENCE REDESIGN REPORT
**Phiên bản:** v1.0.0 — Bản phát hành hoàn thiện Trải nghiệm Bản đồ Thực địa  
**Tác giả:** Senior GIS Developer & Principal Frontend Architect  
**Ngày hoàn thành:** 31/10/2026  
**Dự án:** Munashi Toolbox (`F:\Toolbox\frontend`)

---

## 1. TỔNG QUAN VÀ ĐẶT VẤN ĐỀ

Trước đợt nâng cấp này, giao diện Bản đồ khảo sát (`MapViewTab.tsx`) gặp phải những hạn chế nghiêm trọng:
1. **Lỗi hiển thị toàn vùng biển (Ocean / Gulf of Guinea View):** Do Leaflet khởi tạo khi container chưa hoàn tất layout DOM bên trong tab ẩn, kích thước container bị nhận diện là `0x0`, dẫn đến việc bản đồ lấy tâm mặc định `(0, 0)` ngoài khơi Đại Tây Dương.
2. **Giao diện thô sơ, độ tương phản kém:** Sử dụng tile layer OpenStreetMap nguyên bản với đường sá mờ nhạt, thiếu phân cấp nhãn địa lý và không hỗ trợ các lớp vệ tinh hoặc địa hình.
3. **Thiếu khả năng gom cụm (Marker Clustering):** Khi nhiều điểm khảo sát nằm gần nhau (ví dụ: các hộ dân cùng một buôn làng tại Pleiku, Gia Lai), các ghim đè lên nhau khiến người dùng không thể bấm chọn chính xác.
4. **Không có thanh chỉ số KPI & Bộ lọc chuyên sâu:** Người dùng không nắm được số lượng điểm đã duyệt, chờ duyệt, bị từ chối hoặc các bản ghi phỏng vấn không có tọa độ GPS.
5. **Trải nghiệm thiếu đồng bộ:** Không có liên kết hai chiều giữa danh sách bảng điều tra viên bên trái và các ghim trên bản đồ.

---

## 2. KIẾN TRÚC GIẢI PHÁP & NÂNG CẤP TOÀN DIỆN

### 2.1. Khắc phục triệt để lỗi "Hiển thị biển" (Ocean View Bug)
- **Tự động đo lường kích thước với ResizeObserver:** Khởi tạo `ResizeObserver` gắn trực tiếp vào phần tử DOM container bản đồ. Bất cứ khi nào tab chuyển đổi, kích thước màn hình thay đổi hoặc thanh bên thu gọn, `map.invalidateSize()` được kích hoạt ngay lập tức.
- **Tính toán khung bao viền động (`fitBounds`):** Không bao giờ dùng tọa độ cứng. Thuật toán quét toàn bộ tọa độ GPS hợp lệ của dự án, tính `L.latLngBounds` và thực hiện `map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 })`.
- **Dự phòng thông minh:** Khi dự án có 1 điểm duy nhất, phóng to mức 15. Khi không có điểm nào, tự động căn giữa tọa độ thực địa Tây Nguyên (`13.9833, 108.0000`) và hiển thị thông báo trạng thái rỗng.

### 2.2. Kiến trúc Dual Provider (Google Maps Platform & CARTO Voyager Fallback)
- **Hỗ trợ Google Maps Platform:** Sẵn sàng nhận diện `VITE_GOOGLE_MAPS_API_KEY` và `VITE_GOOGLE_MAPS_MAP_ID` từ file môi trường `.env`.
- **Fallback CARTO Voyager Vector-Raster Tiles:** Khi chưa cấu hình API Key, hệ thống tự động tải lớp bản đồ CARTO Voyager với bảng màu, kiểu chữ và bố cục giống Google Maps (đường sá nổi bật, mảng xanh dịu mắt, nhãn hành chính tiếng Việt rõ nét, không tốn phí bản quyền).
- **Bộ chuyển đổi 4 lớp bản đồ (Layer Switcher):**
  1. *Bản đồ đường đi (Roadmap):* CARTO Voyager.
  2. *Ảnh vệ tinh sắc nét (Satellite):* Esri World Imagery (độ phân giải cao).
  3. *Hỗn hợp vệ tinh + nhãn (Hybrid):* Esri World Imagery kết hợp lớp nhãn ranh giới CARTO Labels.
  4. *Địa hình đồi núi (Terrain):* OpenTopoMap với đường bình độ và bóng đổ cao độ.

### 2.3. Thuật toán Gom cụm Marker Động (Dynamic Spatial Clustering)
- Thuật toán phân ô lưới tọa độ (`grid-based spatial clustering`) tự động điều chỉnh ngưỡng gom điểm theo cấp độ phóng to `zoom`.
- Khi phóng xa (`zoom < 14`), các điểm gần nhau được gộp thành vòng tròn huy hiệu:
  - 2–9 điểm: Huy hiệu Xanh lam (`#3b82f6`) có hiệu ứng sóng xung động (`ping animation`).
  - 10–29 điểm: Huy hiệu Xanh ngọc (`#10b981`).
  - 30+ điểm: Huy hiệu Tím (`#8b5cf6`).
- Khi click vào cụm: Tự động tính khung bao quanh các điểm con và zoom cận cảnh mượt mà (`flyToBounds`).
- Có nút bật/tắt gom cụm (`Cụm: BẬT / TẮT`) ngay trên thanh điều khiển nổi.

### 2.4. Thiết kế Ghim Ghim & Thẻ Thông tin Google Maps InfoWindow
- **Ghim giọt nước SVG Material Design:**
  - Xanh ngọc (`#10b981`): Đã phê duyệt (Approved).
  - Xanh dương (`#3b82f6`): Chờ duyệt (Submitted).
  - Vàng cam (`#f59e0b`): Cần xác minh (Flagged).
  - Đỏ ruby (`#ef4444`): Bị từ chối (Rejected).
  - Khi được chọn: Ghim mở rộng kích thước lên 38px kèm vòng hào quang xoay tròn.
- **Thẻ thông tin InfoWindow / Info Card:**
  - Tên chủ hộ, huy hiệu trạng thái, UUID hồ sơ.
  - Tên điều tra viên, ngày khảo sát, diện tích canh tác, nguồn nước, cây trồng.
  - Tọa độ kèm sai số thực tế (`±3.8m`).
  - **Nút "Chỉ đường (Google Maps)":** Mở trực tiếp lộ trình định vị `https://www.google.com/maps/dir/?api=1&destination=lat,lng` trên tab mới.
  - **Nút "Sao chép tọa độ":** Copy nhanh tọa độ vào bộ nhớ tạm kèm thông báo phản hồi.

### 2.5. Thanh chỉ số KPI Ribbon & Phân tích Bản ghi Không có GPS
- Ribbon 5 chỉ số nổi bật trên đầu trang:
  1. Tổng điểm GPS thu thập.
  2. Số lượng Đã phê duyệt.
  3. Số lượng Chờ thẩm tra.
  4. Số lượng Bị từ chối.
  5. Số lượng Chưa có GPS (Click vào sẽ mở modal hiển thị danh sách các phiếu phỏng vấn văn phòng không có tọa độ).

### 2.6. Đồng bộ Hai chiều với Danh sách Bên trái (Left Panel Sync)
- Thanh tìm kiếm thời gian thực theo tên hộ dân, điều tra viên, số điện thoại, UUID hoặc loại cây trồng.
- Bộ lọc nhanh theo trạng thái (`Tất cả`, `Đã duyệt`, `Chờ duyệt`, `Từ chối`).
- Click vào bản ghi bên trái: Bản đồ bay đến tọa độ đó (`map.flyTo`), làm nổi bật ghim và mở thẻ thông tin chi tiết.
- Nút thu gọn / mở rộng thanh bên để mở rộng tối đa không gian quan sát bản đồ.
- Trên thiết bị di động (< 768px): Tự động chuyển đổi dạng tab mượt mà (`Bản đồ` / `Danh sách`).

### 2.7. Tích hợp Bản đồ Thu nhỏ trong Phiếu Khảo sát (Survey Form Geopoint)
- Nâng cấp component `QuestionRenderer.tsx` với widget `GpsMapPreview.tsx`.
- Khi điều tra viên bấm "Lấy tọa độ GPS" tại `/forms/:id/fill`, hệ thống vừa ghi nhận kinh vĩ độ và độ chính xác, vừa hiển thị ngay bản đồ thu nhỏ định vị vị trí hiện tại với ghim xanh và vòng tròn bán kính sai số.

---

## 3. KẾT QUẢ KIỂM THỬ THỰC TẾ

Toàn bộ **35/35 kịch bản kiểm thử** trong Playwright Test Suite (`google_maps_redesign_test.mjs`) đã vượt qua thành công:

| Nhóm Kiểm thử | Số kịch bản | Kết quả | Ghi chú |
|---|:---:|:---:|---|
| Khởi tạo & Tránh Ocean View | 3 | PASS (100%) | Không bao giờ rơi vào tọa độ biển (0, 0) |
| KPI Metric Ribbon | 5 | PASS (100%) | Đầy đủ 5 chỉ số và modal bản ghi không GPS |
| Provider Badge & Cấu hình | 2 | PASS (100%) | Hiển thị CARTO Fallback & Modal hướng dẫn API |
| Danh sách & Đồng bộ Hai chiều | 6 | PASS (100%) | Tìm kiếm, lọc trạng thái, click chuyển tọa độ |
| Ghim, Cụm & InfoWindow | 6 | PASS (100%) | Ghim SVG, gom cụm theo zoom, chỉ đường Google Maps |
| Đổi lớp bản đồ (Layers) | 4 | PASS (100%) | Roadmap, Satellite, Hybrid, Terrain mượt mà |
| Điều khiển nổi (Zoom, Reset, Fit) | 4 | PASS (100%) | Thu phóng, về tâm khảo sát, thu phóng bao quát |
| Responsive & Trình duyệt | 5 | PASS (100%) | 1440px, 1024px, 768px, 430px, 390px, 360px |
| **Tổng cộng** | **35** | **PASS (100%)** | **0 lỗi Console, 0 xung đột giao diện** |

---

## 4. TÀI LIỆU MINH CHỨNG HÌNH ẢNH

Hệ thống đã lưu trữ các hình ảnh chụp màn hình kiểm chứng tại thư mục `frontend/tests/screenshots/`:
- `map-before.png`: Giao diện Leaflet thô sơ ban đầu trước khi nâng cấp.
- `map-after-desktop.png`: Giao diện bản đồ Google Maps Experience hoàn chỉnh trên máy tính để bàn (1440x900).
- `map-after-mobile.png`: Giao diện tương thích điện thoại di động (390x844).
- `map-marker-popup.png`: Thẻ Google Maps InfoWindow hiển thị chi tiết hộ dân, nút chỉ đường và sao chép.
- `map-clustering.png`: Các huy hiệu gom cụm điểm khảo sát khi thu nhỏ bản đồ.
- `map-layers.png`: Chuyển đổi lớp vệ tinh sắc nét và thanh chọn lớp nổi.
