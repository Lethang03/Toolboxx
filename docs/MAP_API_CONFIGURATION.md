# MUNASHI TOOLBOX — GOOGLE MAPS API CONFIGURATION GUIDE
**Hướng dẫn Cấu hình Google Maps Platform & Quản lý Chi phí API**  
**Phiên bản:** v1.0.0  
**Môi trường:** Production / Staging / Local Development

---

## 1. TỔNG QUAN VỀ KIẾN TRÚC DUAL PROVIDER

Munashi Toolbox giải quyết bài toán phụ thuộc Google Maps API bằng cơ chế **Dual Engine**:
- **Chế độ Mặc định (CARTO Voyager Fallback):** Không yêu cầu bất kỳ API Key nào. Tự động kích hoạt khi `VITE_GOOGLE_MAPS_API_KEY` chưa được gán. Đảm bảo giao diện chuẩn Google Maps (màu sắc đường sá, rừng cây, thủy vực và font chữ) hoạt động vĩnh viễn, không lo bị khóa tài khoản hoặc vượt ngân sách.
- **Chế độ Native Google Maps Platform:** Tự động kích hoạt khi biến môi trường `VITE_GOOGLE_MAPS_API_KEY` có giá trị hợp lệ. Sử dụng các tính năng nâng cao như AdvancedMarkerElement, Vector WebGL Map và Google Places Autocomplete.

---

## 2. HƯỚNG DẪN KHỞI TẠO KHÓA API TRÊN GOOGLE CLOUD CONSOLE

### Bước 1: Tạo Dự án trên Google Cloud
1. Truy cập [Google Cloud Console](https://console.cloud.google.com/).
2. Tạo dự án mới: `munashi-toolbox-gis`.
3. Bật phương thức thanh toán (Billing Account) để nhận hạn mức miễn phí \$200/tháng của Google.

### Bước 2: Kích hoạt Thư viện API cần thiết
Vào mục **APIs & Services &rarr; Library** và kích hoạt các API sau:
- **Maps JavaScript API** (bắt buộc để dựng bản đồ).
- **Geocoding API** (tùy chọn: chuyển đổi tọa độ thành địa chỉ).
- **Places API (New)** (tùy chọn: tìm kiếm địa điểm buôn làng).

### Bước 3: Tạo Khóa API và Thiết lập Giới hạn Bảo mật
1. Vào **APIs & Services &rarr; Credentials &rarr; Create Credentials &rarr; API key**.
2. **Application restrictions (Giới hạn Ứng dụng):**
   - Chọn **Websites**.
   - Thêm các domain cho phép:
     - `http://localhost:5173/*` (Môi trường dev)
     - `http://127.0.0.1:5173/*`
     - `https://*.munashi.org/*` (Môi trường production)
3. **API restrictions (Giới hạn API):**
   - Chọn **Restrict key**.
   - Chỉ tích chọn **Maps JavaScript API**.

### Bước 4: Tạo Map ID (Tùy chọn cho Vector Map & Cloud-based Map Styling)
1. Vào **Map Management &rarr; Create Map ID**.
2. Đặt tên: `munashi_gis_map_2026`.
3. Loại bản đồ (Map type): Chọn **JavaScript &rarr; Vector**.
4. Sao chép chuỗi Map ID (ví dụ: `d8f9c2e1b4a09823`).

---

## 3. CẤU HÌNH VÀO ỨNG DỤNG MUNASHI TOOLBOX

Thêm các dòng sau vào file `frontend/.env` (hoặc cấu hình Environment Variables trên máy chủ CI/CD):

```env
# ==============================================================================
# GOOGLE MAPS PLATFORM CONFIGURATION (OPTIONAL)
# ==============================================================================
# Nếu để trống, Munashi Toolbox sẽ tự động chuyển sang lớp CARTO Voyager Fallback
VITE_GOOGLE_MAPS_API_KEY=AIzaSyD-YourOfficialGoogleMapsApiKeyHere
VITE_GOOGLE_MAPS_MAP_ID=munashi_gis_map_2026
```

---

## 4. CHI PHÍ VÀ BẢO VỆ NGÂN SÁCH (COST PROTECTION)

Google Maps Platform cấp \$200 tín dụng miễn phí mỗi tháng (tương đương khoảng 28.500 lượt tải Dynamic Maps).
Để đảm bảo an toàn tuyệt đối:
1. Thiết lập **Budget Alerts** tại Google Cloud Billing: cảnh báo ở mức \$50, \$100 và \$150.
2. Thiết lập **Quota Caps**: Giới hạn tối đa 1.000 requests/ngày trong giai đoạn thử nghiệm thực địa.
3. Nếu hết hạn mức, Munashi Toolbox sẽ tự động rơi về chế độ CARTO Voyager mà không làm gián đoạn công việc của điều tra viên.
