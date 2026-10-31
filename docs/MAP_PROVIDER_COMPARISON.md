# SO SÁNH CÁC NHÀ CUNG CẤP BẢN ĐỒ SỐ CHO MUNASHI TOOLBOX

**Mục tiêu:** Đánh giá toàn diện các giải pháp bản đồ nền (Basemap Providers) cho hệ thống quản lý khảo sát và dữ liệu thực địa Munashi Toolbox, đối chiếu giữa tính kinh tế, tính pháp lý, tính ổn định và trải nghiệm người dùng.

---

## 1. BẢNG SO SÁNH TỔNG HỢP

| Tiêu Chí Đánh Giá | Google Maps Platform | Mapbox GL | CARTO Basemaps | OpenStreetMap Standard | **OpenFreeMap + MapLibre** (Đã Chọn) |
|:---|:---|:---|:---|:---|:---|
| **Mô hình chi phí** | Trả phí theo lượt dùng ($7/1,000 lượt sau $200 free tier) | Trả phí theo lượt dùng ($5/1,000 lượt sau 50,000 free) | Đăng ký hàng tháng ($199+/tháng cho gói Developer) | 100% Miễn phí (Phi lợi nhuận) | **100% Miễn phí & Open Source** |
| **Yêu cầu Thẻ tín dụng (Credit Card)** | **Bắt buộc** (Khóa tài khoản nếu hết hạn) | **Bắt buộc** | **Bắt buộc** | Không yêu cầu | **Không yêu cầu bất kỳ loại thẻ nào** |
| **Yêu cầu API Key** | **Bắt buộc** | **Bắt buộc** | **Bắt buộc** | Không | **Không cần API Key (Keyless)** |
| **Tình trạng Watermark** | Có logo Google và bản quyền | Có logo Mapbox | **Chèn watermark "API KEY REQUIRED" nếu thiếu key** | Không có watermark | **Hoàn toàn KHÔNG watermark** |
| **Công nghệ hiển thị** | Vector / Raster WebGL | Vector WebGL | Raster Tiles | Raster Tiles (PNG) | **Vector WebGL 60 FPS (MapLibre)** |
| **Độ sắc nét & Phóng to** | Rất cao, không vỡ hạt | Rất cao, không vỡ hạt | Mờ khi zoom sâu | Mờ chữ khi phóng to | **Vô cực (Vector), chữ và đường nét cực kỳ sắc sảo** |
| **Tiếng Việt & Địa danh** | Rất chuẩn xác, đầy đủ | Đầy đủ | Trung bình | Tốt nhưng font raster mờ | **Đầy đủ, chuẩn Unicode tiếng Việt qua OpenMapTiles** |
| **Khả năng tự Host (Self-hosting)** | Không thể | Rất khó / Giới hạn | Khó khăn | Có thể (cần cấu hình phức tạp) | **Cực kỳ dễ dàng qua Docker / Btrfs / Cloudflare R2** |
| **Nguy cơ rủi ro chi phí phát sinh** | **Rất cao** (Có thể phát sinh hóa đơn nghìn USD) | **Cao** | Trung bình | Không | **0% rủi ro (Hoàn toàn miễn phí)** |

---

## 2. PHÂN TÍCH CHI TIẾT TỪNG NHÀ CUNG CẤP

### 2.1. Google Maps Platform
- **Ưu điểm:** Độ nhận diện cao, kho dữ liệu POI phong phú nhất thế giới, người dùng quen thuộc.
- **Nhược điểm chí mạng:**
  - Bắt buộc phải gắn thẻ tín dụng quốc tế (Visa/Mastercard).
  - Chi phí cực kỳ đắt đỏ: Sau khi dùng hết khoản $200 miễn phí hàng tháng (tương đương khoảng 28.500 lượt xem bản đồ động), mỗi 100.000 lượt xem tiếp theo tốn **$700 USD/tháng (~17,5 triệu VNĐ)**.
  - Điều khoản cấm lưu trữ ngoại tuyến (Offline Caching) hoặc trích xuất dữ liệu GPS để phân tích nội bộ.
  - Nếu thẻ tín dụng bị khóa hoặc lỗi hạn mức, toàn bộ hệ thống bản đồ sẽ hiển thị bảng lỗi đen: *"For development purposes only"*.

### 2.2. Mapbox GL
- **Ưu điểm:** Khả năng tùy biến giao diện mạnh mẽ, hiệu ứng 3D đẹp mắt, tài liệu SDK hoàn chỉnh.
- **Nhược điểm:**
  - Mô hình định giá lũy tiến phức tạp, bắt buộc nhập thẻ thanh toán.
  - Sau phiên bản Mapbox GL JS v2.0, Mapbox đã đổi giấy phép sang nguồn đóng thương mại độc quyền, theo dõi telemetries và tính phí theo lượt khởi tạo map instance.

### 2.3. CARTO Basemaps
- **Ưu điểm:** Bản đồ nền Voyager có phong cách màu sắc khá tương đồng với Google Maps.
- **Nhược điểm chí mạng:**
  - CARTO đã chính thức chặn các endpoint miễn phí và áp dụng kỹ thuật chèn watermark raster cứng: **"API KEY REQUIRED"**.
  - Việc che watermark bằng CSS là hành vi vi phạm điều khoản dịch vụ (ToS) và làm hỏng thẩm mỹ của hệ thống.
  - Gói đăng ký chính thức có chi phí tối thiểu $199/tháng, không phù hợp cho các dự án cộng đồng và nghiên cứu.

### 2.4. OpenStreetMap Standard (OSM)
- **Ưu điểm:** Nguồn dữ liệu mở lớn nhất hành tinh, miễn phí, độc lập.
- **Nhược điểm:**
  - Máy chủ tile OSM (`tile.openstreetmap.org`) được duy trì bằng quỹ đóng góp của cộng đồng và có chính sách sử dụng nghiêm ngặt (Tile Usage Policy): Cấm các ứng dụng có lưu lượng truy cập cao hoặc tự động tải hàng loạt.
  - Chỉ cung cấp raster tile ảnh PNG 256x256, độ phân giải thấp, chữ bị nhòe trên màn hình Retina/High-DPI và không xoay/nghiêng được.

### 2.5. OpenFreeMap + MapLibre GL JS (Giải Pháp Được Chọn)
- **OpenFreeMap** là dự án hạ tầng bản đồ mã nguồn mở toàn cầu, cung cấp vector tile miễn phí dựa trên nền tảng đám mây phân tán tốc độ cao.
- **MapLibre GL JS** là thư viện bản đồ vector mã nguồn mở (Open Source) hoàn toàn độc lập, tách ra từ Mapbox GL v1, được cộng đồng Amazon Web Services, Meta, Microsoft và MapTiler đồng tài trợ phát triển.
- **Lý do lựa chọn tối ưu cho Munashi Toolbox:**
  1. **Thẩm mỹ xuất sắc:** Style `liberty` được thiết kế dựa trên ngôn ngữ Material Design, màu sắc đường sá, sông ngòi, công viên hài hòa và gần gũi với Google Maps.
  2. **An toàn tài chính 100%:** Hoàn toàn không cần thẻ thanh toán, không lo rủi ro vượt ngân sách.
  3. **Tương thích cao:** Dễ dàng kết hợp với ảnh vệ tinh của Esri (`Esri World Imagery`) để tạo ra chế độ Vệ tinh & Hỗn hợp (Hybrid) chuyên nghiệp.
  4. **Không phụ thuộc nhà cung cấp (Vendor Lock-in):** Khi cần triển khai nội bộ hoàn toàn (On-premise / Air-gapped), tổ chức chỉ cần tải file dữ liệu `.pmtiles` của OpenFreeMap và tự chạy máy chủ Docker cục bộ mà không cần sửa đổi mã nguồn frontend.

---

## 3. TỔNG KẾT KHUYẾN NGHỊ

OpenFreeMap + MapLibre GL JS là sự lựa chọn vượt trội và bền vững nhất cho Munashi Toolbox. Giải pháp này vừa đáp ứng hoàn hảo tiêu chí trải nghiệm mượt mà tương đương Google Maps, vừa bảo vệ dự án khỏi các rủi ro tài chính và pháp lý về bản quyền.

