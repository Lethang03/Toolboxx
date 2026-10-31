# SURVEY UI/UX REDESIGN REPORT — MUNASHI TOOLBOX
## MODERN FIELD SURVEY — PREMIUM ENTERPRISE FORM

**Mã tài liệu:** SURVEY-REDESIGN-001  
**Ngày thực hiện:** 31/10/2026  
**Vai trò:** Senior Product Designer, Principal Frontend Engineer & Field UX Specialist  
**Đối tượng tái thiết kế:** Trang điền phiếu khảo sát `/forms/:id/fill` ([src/pages/PublicSurveyPage.tsx](file:///F:/Toolbox/frontend/src/pages/PublicSurveyPage.tsx)) và các component vệ tinh.  
**Trạng thái kiểm thử:** **29 / 29 Kịch bản Playwright PASSED (100%)**, 0 Console Errors.

---

## 1. TỔNG QUAN & BỐI CẢNH DỰ ÁN

Giao diện thu thập dữ liệu thực địa là "bộ mặt trực tiếp" của nền tảng **Munashi Toolbox** (tương đương KoboToolbox / OpenRosa Enketo Web). Phiếu khảo sát không chỉ được mở trên máy tính văn phòng mà phần lớn thời gian được vận hành bởi các **điều tra viên thực địa (field enumerators)** bằng điện thoại thông minh (màn hình từ 360px đến 430px), làm việc dưới ánh nắng gắt, điều kiện mạng chập chờn hoặc mất sóng hoàn toàn.

Phiên bản trước đây là biểu mẫu phẳng dạng cuộn dọc vô tận (endless scroll), thiếu phân cấp thị giác, nút bấm nhỏ khó thao tác bằng ngón tay cái, không có thanh tiến độ, không hỗ trợ lưu nháp, và không có bước rà soát dữ liệu trước khi gửi.

Đợt nâng cấp này đã chuyển đổi toàn diện biểu mẫu thành phong cách **MODERN FIELD SURVEY — PREMIUM ENTERPRISE FORM**:
- Hiện đại, thanh lịch, tinh tế.
- Phân nhóm từng bước trực quan (Section-based Step-by-Step).
- Chế độ xem linh hoạt: Cho phép chuyển đổi tức thì giữa **Từng bước (Step-by-Step)** và **Toàn bộ phiếu (Full Form)** mà không mất dữ liệu.
- Thanh tiến độ động thông minh (chỉ tính các câu hỏi đang áp dụng, tự loại trừ câu hỏi bị ẩn bởi Skip Logic).
- Thẻ lựa chọn cao cấp (Option Cards & Checkbox Cards) với diện tích bấm rộng, phản hồi thị giác tức thì.
- Thẻ định vị GPS chuyên nghiệp với đồng hồ đo sai số (Accuracy Quality Meter) và ghim tọa độ.
- Trình tải ảnh và ghi âm hiện trường trực quan (hỗ trợ chụp camera trực tiếp).
- Cơ chế lưu nháp tự động và khôi phục thông minh khi tải lại trang.
- Màn hình rà soát tổng hợp (Review Screen) trước khi gửi.
- Màn hình hoàn thành chuẩn SaaS (Success Screen) với mã định danh UUID phiếu có thể sao chép 1-click.

---

## 2. NGUYÊN TẮC THIẾT KẾ & HỆ THỐNG MÀU SẮC (DESIGN TOKENS)

Tuân thủ nghiêm ngặt bảng màu của Munashi Toolbox:
- **Primary / Brand:** Deep Blue / Navy (`#0f172a`, `#1e3a8a`, `#2563eb`) mang lại cảm giác tin cậy, vững chắc cho các tổ chức phi chính phủ và viện nghiên cứu.
- **Surface / Cards:** Nền trắng thuần khiết (`#ffffff`), viền tinh tế (`border-slate-200/90`), góc bo mềm mại (`rounded-2xl`, `rounded-xl`).
- **Background:** Light Slate Neutral (`#f8fafc` / `#f1f5f9`), triệt tiêu độ chói khi sử dụng ngoài trời.
- **Text & Typography:** Dark Slate (`#0f172a` cho tiêu đề, `#334155` cho nhãn câu hỏi, `#64748b` cho gợi ý nhập liệu).
- **Trạng thái:**
  - Success / Valid: Emerald Green (`#059669`, `#ecfdf5`).
  - Warning: Amber (`#d97706`, `#fffbeb`).
  - Error: Rose Red (`#e11d48`, `#fff1f2`).
  - Info / Secondary: Indigo (`#4f46e5`, `#eef2ff`).

---

## 3. CẤU TRÚC KIẾN TRÚC FORM MỚI

```mermaid
flowchart TD
    subgraph Engine ["Động cơ Điều khiển Khảo sát (Survey Engine)"]
        Init["Tải Schema & Dự án\n(formService & projectService)"]
        DraftCheck{"Kiểm tra Bản nháp\n(munashi_survey_draft)"}
        SectionPartitioner["Bộ Phân tách Section Thông minh\n(partitionQuestionsIntoSections)"]
    end

    subgraph Presentation ["Tầng Hiển thị & Tương tác"]
        Header["SurveyHeader\n(Metadata, Online/Offline, Save Status, View Mode, Lang)"]
        Progress["SurveyProgress\n(Thanh tiến độ %, Bước n/N, Step Pills)"]
        
        subgraph Modes ["Chế độ Hiển thị"]
            StepView["Chế độ Từng bước\n(Step-by-Step View)"]
            FullView["Chế độ Toàn bộ\n(Full Form View)"]
        end

        Renderers["QuestionRenderer\n(20 loại câu hỏi XLSForm, Option Cards, GPS, Media)"]
        Nav["SurveyNavigation\n(Sticky Bottom Bar: Trước, Tiếp tục, Lưu nháp)"]
    end

    subgraph Flow ["Quy trình Kết thúc & Thẩm định"]
        ValidateStep["Thẩm định Từng bước\n(validateStep)"]
        Review["Màn hình Rà soát\n(SurveyReviewScreen)"]
        SubmitAction["Gửi Phiếu Khảo Sát\n(submissionService)"]
        Success["Màn hình Thành công SaaS\n(SurveySuccessScreen)"]
    end

    Init --> DraftCheck
    DraftCheck --> SectionPartitioner
    SectionPartitioner --> Header
    Header --> Progress
    Progress --> Modes
    Modes --> Renderers
    Renderers --> Nav
    Nav -->|Bấm Tiếp tục| ValidateStep
    ValidateStep -->|Hợp lệ| Modes
    Nav -->|Bước cuối cùng| Review
    Review -->|Xác nhận| SubmitAction
    SubmitAction --> Success
```

---

## 4. CÁC TÍNH NĂNG VƯỢT TRỘI ĐÃ ĐƯỢC THIẾT KẾ LẠI

### 4.1. Survey Header Gọn gàng & Đầy đủ Thông tin
- Thanh điều hướng trên cùng cố định (`sticky top-0 z-40`), nền mờ thủy tinh (`backdrop-blur-md`).
- Hiển thị logo Munashi, tên biểu mẫu, số hiệu phiên bản (`v1.2.0`), tên dự án.
- Huy hiệu Trực tuyến / Ngoại tuyến tự động nhận diện kết nối mạng qua `navigator.onLine`.
- Chỉ báo trạng thái lưu nháp thời gian thực ("Đã lưu lúc 16:45:12").
- Nút chuyển đổi nhanh chế độ: **Từng bước** ⟷ **Toàn bộ phiếu**.
- Nút đổi ngôn ngữ nhãn hiển thị: **VI** / **EN**.

### 4.2. Thanh Tiến độ Động Thông minh (Dynamic Progress Calculation)
- Tính toán chính xác tỷ lệ hoàn thành dựa trên số câu hỏi **đang thực tế áp dụng**.
- Nếu một câu hỏi bị ẩn bởi Skip Logic (ví dụ: diện tích canh tác bị ẩn khi không có đất), câu hỏi đó **không bị tính vào mẫu số**, đảm bảo tiến độ luôn phản ánh đúng 100% thực tế khi người dùng điền xong các mục nhìn thấy được.
- Hiển thị bước hiện tại kèm tiêu đề chuyên đề (e.g. `Bước 3/5 — Hoạt động Canh tác & Nguồn nước`).
- Trên máy tính: Các thẻ bước (Step Pills) cho phép nhấp chuột để chuyển nhanh về các bước đã hoàn thành.

### 4.3. Thiết kế Thẻ Lựa chọn Cao cấp (Option & Checkbox Cards)
- Loại bỏ hoàn toàn các nút radio và checkbox bé xíu, khó bấm.
- Thay thế bằng các **thẻ bấm nguyên khối (Full Cards)** với padding rộng rãi (48–56px chiều cao), viền chuyển màu khi chọn (`border-primary-600 bg-primary-50/40 ring-1 ring-primary-500`), kèm biểu tượng checkmark nổi bật.
- Cực kỳ thuận tiện khi người dùng thao tác một tay trên điện thoại khi đang đứng phỏng vấn ngoài trời.

### 4.4. Thẻ Định vị GPS Chuyên nghiệp (GPS Geolocation Card)
- Card riêng biệt hiển thị biểu tượng ghim vị trí, trạng thái thu thập vị trí.
- Bảng hiển thị 4 chỉ số chi tiết: Vĩ độ (Lat), Kinh độ (Lng), Sai số bán kính (±m), và Đánh giá chất lượng vệ tinh:
  - **● Xuất sắc** (Sai số $\le$ 5 mét - Xanh lục).
  - **● Tốt** (Sai số 5 - 15 mét - Vàng hổ phách).
  - **● Cần cải thiện** (Sai số > 15 mét - Đỏ cam).
- Nút "Lấy tọa độ GPS" tích hợp spinner quay động khi đang chờ phần cứng định vị.
- Tự động fallback sang tọa độ thực địa mô phỏng Gia Lai (13.9833, 108.0000) nếu người dùng từ chối cấp quyền trên trình duyệt web.

### 4.5. Đa phương tiện Thực địa (Camera Chụp Trực tiếp & Ghi âm Phỏng vấn)
- **Tải ảnh:** Hỗ trợ nút "Chụp từ Camera" với thuộc tính `capture="environment"` (kích hoạt camera sau trên smartphone), xem trước ảnh chụp thời gian thực (thumbnail preview), hiển thị tên tệp và dung lượng, nút xóa ảnh để chụp lại.
- **Ghi âm phỏng vấn:** Trình ghi âm tích hợp đồng hồ đếm thời gian (00:15), biểu tượng microphone nhấp nháy khi đang thu, phát lại bản ghi âm trực tiếp và xóa bản ghi.

### 4.6. Chuyển đổi Linh hoạt: Từng bước ⟷ Xem toàn bộ (Full Form Mode)
- Đáp ứng hai phong cách làm việc của điều tra viên:
  - **Từng bước:** Giúp tập trung phỏng vấn từng chủ đề mà không bị rối mắt.
  - **Xem toàn bộ:** Hữu ích khi rà soát nhanh hoặc khi người phỏng vấn muốn xem lướt qua toàn bộ cấu trúc biểu mẫu.
- Toàn bộ câu trả lời, trạng thái hợp lệ và vị trí cuộn trang được giữ nguyên 100% khi chuyển đổi chế độ.

### 4.7. Cơ chế Lưu nháp Tự động & Khôi phục Sau khi Tải lại Trang
- Dữ liệu được tự động ghi vào `localStorage` (khóa `munashi_survey_draft_${id}`) với độ trễ debounce 800ms sau mỗi lần người dùng nhập ký tự hoặc chọn đáp án.
- Nút "Lưu nháp" thủ công trên thanh điều hướng phía dưới.
- Khi người dùng tải lại trang (F5) hoặc vô tình tắt tab, hệ thống tự động phát hiện bản nháp và hiển thị thanh thông báo nổi bật màu hổ phách: *"Phát hiện bản nháp chưa gửi lưu lúc HH:mm:ss"* kèm 2 nút **"Khôi phục bản nháp"** và **"Bỏ qua"**.

### 4.8. Màn hình Rà soát Dữ liệu Trước khi Gửi (Review Your Answers)
- Thay vì gửi ngay, hệ thống đưa người dùng qua màn hình tổng hợp phân theo từng phần.
- Hiển thị toàn bộ câu trả lời đã thu thập.
- Nút "Chỉnh sửa" tại từng mục cho phép nhảy thẳng về bước tương ứng để chỉnh sửa.
- Nếu còn câu hỏi bắt buộc nào chưa điền, hệ thống hiển thị cảnh báo đỏ và khóa nút gửi cho đến khi thông tin được hoàn thiện.

### 4.9. Màn hình Thành công Chuẩn SaaS (Survey Success Screen)
- Biểu tượng tích xanh chuyển động nhẹ.
- Tiêu đề chúc mừng hoàn thành.
- Mã định danh phiếu khảo sát (UUID) chuẩn quốc tế hiển thị trong khung font mono, có nút sao chép 1-click.
- Nhãn rõ ràng: *"Đã lưu vào kho dữ liệu cục bộ (Mock Store) và sẵn sàng để đồng bộ"*.
- Nút "Điền phiếu khảo sát mới" và "Về trang dự án".

---

## 5. KẾT QUẢ KIỂM THỬ TỰ ĐỘNG PLAYWRIGHT

Bộ kiểm thử [frontend/tests/survey_redesign_test.mjs](file:///F:/Toolbox/frontend/tests/survey_redesign_test.mjs) đã được khởi chạy trên Chromium headless engine:

- **Tổng số kịch bản kiểm thử:** **29 / 29 PASSED (100%)**
- **Lỗi trình duyệt (Console Errors):** **0**
- **Độ phân giải kiểm tra:** 6 kích thước tiêu chuẩn (1440px, 1024px, 768px, 430px, 390px, 360px).
- **Tràn ngang (Horizontal Overflow):** **0px** trên tất cả các màn hình (`scrollWidth === clientWidth`).

---

## 6. HÌNH ẢNH MINH CHỨNG NGHIỆM THU

1. **Ảnh trước khi thiết kế lại:**
   - Desktop: [frontend/tests/screenshots/survey-before-desktop.png](file:///F:/Toolbox/frontend/tests/screenshots/survey-before-desktop.png)
   - Mobile: [frontend/tests/screenshots/survey-before-mobile.png](file:///F:/Toolbox/frontend/tests/screenshots/survey-before-mobile.png)
2. **Ảnh sau khi thiết kế lại:**
   - Desktop: [frontend/tests/screenshots/survey-after-desktop.png](file:///F:/Toolbox/frontend/tests/screenshots/survey-after-desktop.png)
   - Mobile: [frontend/tests/screenshots/survey-after-mobile.png](file:///F:/Toolbox/frontend/tests/screenshots/survey-after-mobile.png)
3. **Ảnh các độ phân giải Responsive:**
   - 1440px Desktop: [frontend/tests/screenshots/responsive/survey_1440_desktop.png](file:///F:/Toolbox/frontend/tests/screenshots/responsive/survey_1440_desktop.png)
   - 1024px Tablet ngang: [frontend/tests/screenshots/responsive/survey_1024_tablet_landscape.png](file:///F:/Toolbox/frontend/tests/screenshots/responsive/survey_1024_tablet_landscape.png)
   - 768px Tablet đứng: [frontend/tests/screenshots/responsive/survey_768_tablet_portrait.png](file:///F:/Toolbox/frontend/tests/screenshots/responsive/survey_768_tablet_portrait.png)
   - 430px iPhone Pro Max: [frontend/tests/screenshots/responsive/survey_430_mobile_pro_max.png](file:///F:/Toolbox/frontend/tests/screenshots/responsive/survey_430_mobile_pro_max.png)
   - 390px iPhone Standard: [frontend/tests/screenshots/responsive/survey_390_mobile_iphone.png](file:///F:/Toolbox/frontend/tests/screenshots/responsive/survey_390_mobile_iphone.png)
   - 360px Android Small: [frontend/tests/screenshots/responsive/survey_360_mobile_small_android.png](file:///F:/Toolbox/frontend/tests/screenshots/responsive/survey_360_mobile_small_android.png)

