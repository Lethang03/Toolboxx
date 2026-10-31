# RESPONSIVE & CROSS-DEVICE TEST REPORT — MUNASHI TOOLBOX

**Mã tài liệu:** TEST-RESPONSIVE-001  
**Ngày thực hiện:** 31/10/2026  
**Công cụ kiểm thử:** Playwright Chromium Headless with Viewport Emulation  
**Thư mục lưu trữ ảnh chụp bằng chứng:** `F:\Toolbox\frontend\tests\screenshots\responsive\`  

---

## 1. DANH MỤC 5 ĐỘ PHÂN GIẢI THIẾT BỊ KIỂM CHỨNG

1. **1440 x 900 px (Desktop Large):** Màn hình máy tính xách tay tiêu chuẩn, văn phòng và trung tâm quản trị.
2. **1024 x 768 px (Tablet Landscape / iPad Pro):** Máy tính bảng xoay ngang dùng trong các cuộc họp điều phối.
3. **768 x 1024 px (Tablet Portrait / iPad Mini):** Máy tính bảng xoay dọc dùng phổ biến tại hiện trường.
4. **390 x 844 px (Mobile iPhone 14/15):** Điện thoại thông minh cao cấp của điều tra viên.
5. **360 x 800 px (Mobile Small Android):** Thiết bị di động giá rẻ, phổ biến nhất ở vùng sâu vùng xa Tây Nguyên.

---

## 2. MA TRẬN KẾT QUẢ KIỂM THỬ 5 VIEWPORTS TRÊN CÁC TRANG CỐT LÕI

| Màn hình Kiểm thử | 1440px (Desktop) | 1024px (Tablet Land) | 768px (Tablet Port) | 390px (iPhone 14) | 360px (Small Android) | Đánh giá & Hành vi Responsive |
|---|:---:|:---:|:---:|:---:|:---:|---|
| **Dashboard (`/dashboard`)** | PASS (`1440_01`) | PASS (`1024_01`) | PASS (`768_01`) | PASS (`390_01`) | PASS (`360_01`) | 4 cột chuyển về 2 cột trên tablet, 1 cột trên mobile. Thẻ dự án co giãn tự nhiên, không tràn ngang. |
| **Form Builder (`/projects/:id`)** | PASS (`1440_02`) | PASS (`1024_02`) | PASS (`768_02`) | PASS (`390_02`) | PASS (`360_02`) | Thanh công cụ chuyển sang dạng quấn dòng (`flex-wrap`). Các nút thao tác câu hỏi tự căn chỉnh xuống dưới. |
| **Data Submissions Table** | PASS (`1440_03`) | PASS (`1024_03`) | PASS (`768_03`) | PASS (`390_03`) | PASS (`360_03`) | Bảng dữ liệu có thanh cuộn ngang mượt mà (`overflow-x-auto`). Phân trang co gọn hiển thị rõ trang hiện tại. |
| **Phiếu Khảo sát Web (`/forms/:id/fill`)**| PASS (`1440_04`) | PASS (`1024_04`) | PASS (`768_04`) | PASS (`390_04`) | PASS (`360_04`) | Container căn giữa `max-w-2xl`, nút lấy GPS và ô nhập liệu chạm vừa vặn với ngón tay trên màn hình cảm ứng (tap targets >= 44px). |
| **Gói cước & Định mức (`/billing`)** | PASS (`1440_05`) | PASS (`1024_05`) | PASS (`768_05`) | PASS (`390_05`) | PASS (`360_05`) | Thước đo hạn ngạch tự động co từ 4 cột xuống 2 cột rồi 1 cột. Bảng so sánh gói dịch vụ xếp chồng dễ đọc. |

---

## 3. KIỂM TOÁN CÁC LỖI GIAO DIỆN PHỔ BIẾN (DEFECT PREVENTION AUDIT)

| Tiêu chí Kiểm toán | Kết quả | Biện pháp Xử lý trong Mã nguồn |
|---|:---:|---|
| **Tràn ngang màn hình (Horizontal Overflow)** | **KHÔNG CÓ LỖI** | Toàn bộ khung cha sử dụng `overflow-hidden`, các bảng dùng `overflow-x-auto`, không có phần tử nào có chiều rộng cố định vượt quá `100vw`. |
| **Đè chữ / Tràn chữ (Text Clamping & Overflow)** | **KHÔNG CÓ LỖI** | Áp dụng `truncate`, `line-clamp-1`, `line-clamp-2` cho tiêu đề và mô tả dài, tự động co nhỏ font chữ trên mobile (`text-xs`, `text-[11px]`). |
| **Mất nút bấm trên màn hình nhỏ** | **KHÔNG CÓ LỖI** | Bố cục thanh công cụ sử dụng `flex-wrap` và `gap-2`, các nút bấm tự động xuống hàng gọn gàng khi thiếu không gian. |
| **Modal tràn màn hình thiết bị di động** | **KHÔNG CÓ LỖI** | Modal được bao bọc bởi `max-h-[85vh] overflow-y-auto`, có nút đóng ✕ rõ ràng và padding thích ứng `p-4 sm:p-6`. |
| **Bảng dữ liệu không sử dụng được trên điện thoại** | **KHÔNG CÓ LỖI** | Bảng dữ liệu có thanh cuộn ngang độc lập, dòng tiêu đề sticky và cột thao tác nút Xem được giữ vững bên phải. |
| **Sidebar che khuất nội dung trên mobile** | **KHÔNG CÓ LỖI** | Trên màn hình `< 768px`, Sidebar tự động ẩn vào cạnh trái (`-translate-x-full`) và mở ra như một Drawer trượt khi người dùng bấm nút Menu (Hamburger) trên Topbar. |
| **Các thành phần che khuất / Nút bị chặn click** | **KHÔNG CÓ LỖI** | Lớp phủ Modal/Drawer sử dụng z-index chuẩn (`z-40`, `z-50`), tự động đóng khi bấm phím Escape hoặc click ra ngoài backdrop. |

---

## 4. DANH SÁCH 25 ẢNH CHỤP BẰNG CHỨNG RESPONSIVE (IN REGISTRY)

1. `1440_desktop_01_dashboard.png` (190 KB)
2. `1440_desktop_02_form_builder.png` (151 KB)
3. `1440_desktop_03_submissions.png` (108 KB)
4. `1440_desktop_04_public_survey.png` (52 KB)
5. `1440_desktop_05_billing.png` (188 KB)
6. `1024_tablet_landscape_01_dashboard.png` (163 KB)
7. `1024_tablet_landscape_02_form_builder.png` (126 KB)
8. `1024_tablet_landscape_03_submissions.png` (103 KB)
9. `1024_tablet_landscape_04_public_survey.png` (43 KB)
10. `1024_tablet_landscape_05_billing.png` (158 KB)
11. `768_tablet_portrait_01_dashboard.png` (155 KB)
12. `768_tablet_portrait_02_form_builder.png` (128 KB)
13. `768_tablet_portrait_03_submissions.png` (101 KB)
14. `768_tablet_portrait_04_public_survey.png` (58 KB)
15. `768_tablet_portrait_05_billing.png` (155 KB)
16. `390_mobile_iphone_01_dashboard.png` (92 KB)
17. `390_mobile_iphone_02_form_builder.png` (62 KB)
18. `390_mobile_iphone_03_submissions.png` (52 KB)
19. `390_mobile_iphone_04_public_survey.png` (43 KB)
20. `390_mobile_iphone_05_billing.png` (56 KB)
21. `360_mobile_small_android_01_dashboard.png` (85 KB)
22. `360_mobile_small_android_02_form_builder.png` (54 KB)
23. `360_mobile_small_android_03_submissions.png` (46 KB)
24. `360_mobile_small_android_04_public_survey.png` (40 KB)
25. `360_mobile_small_android_05_billing.png` (54 KB)

