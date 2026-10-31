# PHÂN TÍCH CHI PHÍ, GIỚI HẠN & HƯỚNG DẪN TỰ HOST BẢN ĐỒ (MUNASHI TOOLBOX)

**Mục tiêu:** Cung cấp tài liệu chi tiết về chi phí vận hành $0, phân tích các giới hạn kỹ thuật và hướng dẫn triển khai máy chủ bản đồ nội bộ (Self-hosted Tile Server) cho hệ thống Munashi Toolbox.

---

## 1. PHÂN TÍCH CHI PHÍ VẬN HÀNH ($0 / THÁNG)

Khác với các hệ thống phụ thuộc vào Google Maps Platform hoặc Mapbox thương mại, kiến trúc bản đồ mới của Munashi Toolbox được thiết kế để triệt tiêu toàn bộ chi phí định kỳ:

| Thành Phần Bản Đồ | Nhà Cung Cấp | Cơ Chế Tính Phí | Chi Phí Hàng Tháng (Dự Kiến 500k Views) | Ghi Chú Bản Quyền & Điều Khoản |
|:---|:---|:---|:---:|:---|
| **Bản đồ nền Vector** (Roadmap, Bright, Positron) | **OpenFreeMap** | Miễn phí 100%, không giới hạn request, không yêu cầu thẻ tín dụng | **0 VNĐ ($0.00)** | Dữ liệu mở OpenStreetMap theo giấy phép ODbL |
| **Ảnh chụp vệ tinh** (Satellite) | **Esri World Imagery** | Miễn phí truy cập công khai cho ứng dụng web | **0 VNĐ ($0.00)** | Giữ nguyên attribution hiển thị trên bản đồ theo quy định của Esri |
| **Lớp ranh giới & nhãn** (Hybrid) | **Esri Reference** | Miễn phí truy cập | **0 VNĐ ($0.00)** | Tương tự lớp ảnh vệ tinh |
| **Dịch vụ Chỉ đường** (Directions) | **Google Maps URL Scheme** | Miễn phí thông qua Universal Link | **0 VNĐ ($0.00)** | Sử dụng URL trực tiếp `https://www.google.com/maps/dir/?api=1&destination=...`, không gọi Maps JavaScript API |
| **Thư viện hiển thị** | **MapLibre GL JS** | Mã nguồn mở (Open Source) | **0 VNĐ ($0.00)** | Giấy phép BSD-3-Clause, không theo dõi (no telemetries) |
| **TỔNG CỘNG** | | | **0 VNĐ / THÁNG** | **Tiết kiệm ~$3,500 USD/năm so với Google Maps API** |

---

## 2. GIỚI HẠN KỸ THUẬT & GIẢI PHÁP TỐI ƯU HÓA

### 2.1. Giới Hạn Tần Suất Yêu Cầu (Rate Limits)
- **Hiện trạng:** OpenFreeMap cung cấp dịch vụ miễn phí và phân phối qua mạng lưới máy chủ CDN toàn cầu (Cloudflare).
- **Chính sách:** Không áp dụng giới hạn ngặt nghèo (hard rate limits) đối với người dùng thông thường, nhưng có cơ chế chống tấn công từ chối dịch vụ (DDoS protection).
- **Giải pháp Munashi Toolbox:**
  - Kích hoạt cơ chế **Browser Cache-Control** (Vector tiles được lưu trong bộ nhớ đệm trình duyệt tối thiểu 7 ngày).
  - Tích hợp kỹ thuật gom cụm điểm khảo sát (**Marker Clustering**) để giảm số lượng vẽ lại (repaint) khi người dùng di chuyển hoặc thu phóng bản đồ.

### 2.2. Hoạt Động Ngoại Tuyến Tại Thực Địa (Offline Fieldwork)
- **Đặc thù khảo sát:** Điều tra viên tại vùng sâu vùng xa (Tây Nguyên, hải đảo) có thể bị mất sóng di động hoặc kết nối 4G chập chờn.
- **Giải pháp:**
  - MapLibre GL JS tự động lưu cache vector tiles đã xem gần nhất vào IndexedDB của trình duyệt.
  - Tọa độ GPS của người dùng vẫn được chip định vị phần cứng của điện thoại ghi nhận chính xác kể cả khi không có mạng Internet.
  - Khi có mạng trở lại, bản đồ sẽ tự động đồng bộ và tải bù các mảnh bản đồ còn thiếu.

---

## 3. HƯỚNG DẪN TỰ HOST MÁY CHỦ BẢN ĐỒ NỘI BỘ (SELF-HOSTING ENTERPRISE GUIDE)

Đối với các dự án nghiên cứu nhạy cảm hoặc cơ quan nhà nước yêu cầu triển khai trong môi trường mạng nội bộ hoàn toàn biệt lập (Air-gapped Network / On-Premise), Munashi Toolbox hỗ trợ chuyển đổi sang Tile Server nội bộ chỉ với vài bước đơn giản:

### Bước 1: Tải File Dữ Liệu Bản Đồ Toàn Cầu (.pmtiles)
OpenFreeMap cung cấp toàn bộ dữ liệu vector thế giới nén trong định dạng `PMTiles` (khoảng 110 GB toàn cầu, hoặc chỉ khoảng 800 MB riêng vùng lãnh thổ Việt Nam):
```bash
# Tải dữ liệu bản đồ Việt Nam (hoặc toàn cầu từ OpenFreeMap)
curl -O https://r2-tiles.openfreemap.org/planet.pmtiles
```

### Bước 2: Chạy Máy Chủ Bản Đồ Bằng Docker
Khởi chạy máy chủ phân phối vector tile nội bộ cực kỳ gọn nhẹ bằng container:
```bash
docker run -d \
  --name munashi-tile-server \
  -p 8080:8080 \
  -v /path/to/planet.pmtiles:/data/planet.pmtiles \
  ghcr.io/openfreemap/server:latest
```

### Bước 3: Cấu Hình Frontend Munashi Toolbox
Chỉ cần cập nhật biến môi trường tại file `frontend/.env` mà không cần thay đổi bất kỳ dòng mã nguồn nào:
```env
# Trỏ từ máy chủ OpenFreeMap công cộng về máy chủ nội bộ
VITE_MAP_STYLE_URL=http://192.168.1.100:8080/styles/liberty
```
Munashi Toolbox sẽ tự động chuyển hướng toàn bộ lưu lượng tải bản đồ về hạ tầng mạng nội bộ của tổ chức.

---

## 4. TỔNG KẾT

Kiến trúc bản đồ OpenFreeMap + MapLibre GL JS mang lại cho Munashi Toolbox:
1. **Độc lập tài chính 100%:** Chi phí $0 trọn đời.
2. **Loại bỏ triệt để rủi ro bản quyền:** Không còn tình trạng watermark bất ngờ như CARTO.
3. **Khả năng mở rộng không giới hạn:** Dễ dàng tự host nội bộ khi dự án mở rộng quy mô toàn quốc.

