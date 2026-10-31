# SURVEY RESPONSIVE REPORT — MUNASHI TOOLBOX
## CROSS-DEVICE & FIELD ERGONOMICS EVALUATION

**Mã tài liệu:** RESPONSIVE-SURVEY-001  
**Ngày thực hiện:** 31/10/2026  
**Công cụ đo kiểm:** Playwright Chromium Multi-Device Emulation Suite  
**Số lượng Viewport kiểm tra:** 6 kích thước tiêu chuẩn (từ 360px đến 1440px)

---

## 1. BẢNG TỔNG HỢP KIỂM ĐỊNH TƯƠNG THÍCH ĐA THIẾT BỊ

| Tên Cấu hình Màn hình | Kích thước Viewport | Thiết bị Tiêu biểu trong Thực địa | Độ Tràn ngang (Overflow) | Vùng Chạm Ngón tay (Touch Targets) | Sticky Navigation | Kết quả Nghiệm thu | File Ảnh Bằng chứng |
|---|---|---|:---:|:---:|:---:|:---:|---|
| **Desktop Tiêu chuẩn** | 1440 × 900 px | Laptop kỹ sư, màn hình văn phòng | **0 px** (`1440/1440`) | Chuột / Trackpad | Cố định trên đỉnh & chân form | **PASSED** | [survey_1440_desktop.png](file:///F:/Toolbox/frontend/tests/screenshots/responsive/survey_1440_desktop.png) |
| **Tablet Ngang** | 1024 × 768 px | iPad Pro ngang, Galaxy Tab S9 | **0 px** (`1024/1024`) | Đạt chuẩn $\ge$ 48px | Cố định 2 đầu | **PASSED** | [survey_1024_tablet_landscape.png](file:///F:/Toolbox/frontend/tests/screenshots/responsive/survey_1024_tablet_landscape.png) |
| **Tablet Đứng** | 768 × 1024 px | iPad Mini, iPad 10.2" đứng | **0 px** (`768/768`) | Đạt chuẩn $\ge$ 48px | Cố định 2 đầu | **PASSED** | [survey_768_tablet_portrait.png](file:///F:/Toolbox/frontend/tests/screenshots/responsive/survey_768_tablet_portrait.png) |
| **Smartphone Lớn** | 430 × 932 px | iPhone 14/15/16 Pro Max, Pixel 8 Pro | **0 px** (`430/430`) | Đạt chuẩn $\ge$ 52px | Sticky Bottom Bar nổi | **PASSED** | [survey_430_mobile_pro_max.png](file:///F:/Toolbox/frontend/tests/screenshots/responsive/survey_430_mobile_pro_max.png) |
| **Smartphone Chuẩn**| 390 × 844 px | iPhone 12/13/14/15 Standard | **0 px** (`390/390`) | Đạt chuẩn $\ge$ 48px | Sticky Bottom Bar nổi | **PASSED** | [survey-after-mobile.png](file:///F:/Toolbox/frontend/tests/screenshots/survey-after-mobile.png) |
| **Smartphone Nhỏ** | 360 × 740 px | Samsung Galaxy A14/A05, Xiaomi Redmi | **0 px** (`360/360`) | Đạt chuẩn $\ge$ 44px | Sticky Bottom Bar nổi | **PASSED** | [survey_360_mobile_small_android.png](file:///F:/Toolbox/frontend/tests/screenshots/responsive/survey_360_mobile_small_android.png) |

---

## 2. PHÂN TÍCH TRẢI NGHIỆM THỰC ĐỊA TRÊN THIẾT BỊ DI ĐỘNG (MOBILE FIELD UX)

### 2.1. Thao Tác Bằng Một Tay (Single-Hand Usability)
- **Vấn đề của bản cũ:** Nút gửi phiếu nằm ở tận đáy trang cuộn dài vô tận. Điều tra viên phải cuộn mỏi tay qua hàng chục câu hỏi mới thấy nút gửi.
- **Giải pháp của bản mới:** Thanh điều hướng dưới cùng (**Sticky Bottom Action Bar**) luôn cố định ở chân màn hình điện thoại với bóng đổ nổi bật (`shadow-lg`, `z-40`, nền mờ kính `backdrop-blur-md`).
- Các nút *"Quay lại"*, *"Lưu nháp"*, và *"Tiếp tục"* nằm ngay trong tầm với tự nhiên của ngón tay cái người dùng khi cầm điện thoại bằng một tay.

### 2.2. Vùng Bấm Rộng Rãi (Generous Touch Targets)
- Các thẻ lựa chọn (Option Cards) có chiều cao từ 48px đến 54px, bề rộng chiếm trọn 100% chiều ngang màn hình.
- Người dùng không cần phải cẩn thận nhắm trúng cái chấm tròn radio 16px nhỏ xíu như trước; chỉ cần chạm nhẹ vào bất cứ đâu trên thẻ là lựa chọn được kích hoạt ngay lập tức.

### 2.3. Bàn Phím Số Chuyên Dụng (Virtual Numeric Keypad)
- Các câu hỏi kiểu `integer` và `decimal` (như tuổi chủ hộ, diện tích đất, số nhân khẩu) được tích hợp thuộc tính HTML5 `inputMode="numeric"` và `inputMode="decimal"`.
- Khi người dùng chạm vào ô nhập, hệ thống tự động kích hoạt bàn phím số to, rõ ràng của hệ điều hành iOS / Android thay vì hiển thị bàn phím chữ cái rườm rà.

### 2.4. Tránh Vỡ Khung & Tràn Ngang (No Horizontal Overflow)
- Hệ thống áp dụng Tailwind utilities `max-w-4xl mx-auto px-4`, kết hợp các thẻ lưới co giãn linh hoạt:
  - Bảng GPS: 4 cột trên Desktop (`grid-cols-4`) tự động chuyển thành 2 cột trên điện thoại (`grid-cols-2`).
  - Thẻ chọn nhiều (Select Multiple): 2 cột trên Desktop tự động chuyển thành 1 cột xếp dọc trên màn hình nhỏ.
- Đo đạc thực tế bằng Playwright xác nhận: Sai số tràn ngang tại mọi kích thước là **$0$ pixel** (`document.documentElement.scrollWidth === document.documentElement.clientWidth`).

---

## 3. KẾT LUẬN

Giao diện khảo sát mới đã được tối ưu hóa xuất sắc cho môi trường thực địa di động, mang lại cảm giác chuyên nghiệp, dễ sử dụng cho mọi đối tượng điều tra viên, kể cả người lớn tuổi hoặc người không thành thạo công nghệ.

