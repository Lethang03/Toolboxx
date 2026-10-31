# SURVEY COMPONENT INVENTORY — MUNASHI TOOLBOX
## MODERN FIELD SURVEY COMPONENT SPECIFICATION

**Mã tài liệu:** INVENTORY-SURVEY-001  
**Ngày cập nhật:** 31/10/2026  
**Vị trí mã nguồn:** [src/components/survey/](file:///F:/Toolbox/frontend/src/components/survey/)

---

## 1. DANH MỤC THÀNH PHẦN KIẾN TRÚC FORM

| Tên Component / Module | Đường dẫn File | Mục đích & Trách nhiệm chính | Thuộc tính (Props) chính | Tương tác & Phản hồi |
|---|---|---|---|---|
| **Survey Utilities** | [surveyUtils.ts](file:///F:/Toolbox/frontend/src/components/survey/surveyUtils.ts) | - Phân tách section động (`partitionQuestionsIntoSections`)<br>- Thẩm định biểu thức Skip Logic (`evaluateRelevant`)<br>- Định nghĩa kiểu dữ liệu `SurveySection`, `SurveyDraftData` | Hàm thuần túy (Pure functions) | Tính toán logic không gây side-effect |
| **Survey Header** | [SurveyHeader.tsx](file:///F:/Toolbox/frontend/src/components/survey/SurveyHeader.tsx) | - Hiển thị logo, tiêu đề biểu mẫu, phiên bản, tên dự án<br>- Nhận diện Online/Offline<br>- Báo trạng thái lưu nháp thời gian thực<br>- Nút chuyển chế độ Từng bước / Toàn bộ<br>- Đổi ngôn ngữ nhãn (VI/EN) | `formTitle`, `projectTitle`, `version`, `isOnline`, `lastSavedTime`, `isSaving`, `viewMode`, `onToggleViewMode`, `onSaveDraft`, `onResetDraft`, `displayLang`, `onToggleLang` | Sticky cố định trên đỉnh, nền mờ thủy tinh (backdrop blur) |
| **Survey Progress** | [SurveyProgress.tsx](file:///F:/Toolbox/frontend/src/components/survey/SurveyProgress.tsx) | - Thanh tiến độ trực quan (%)<br>- Bộ đếm `Bước n/N — Tên chuyên đề`<br>- Thẻ bước (Step Pills) có thể nhấp chuột trên Desktop | `sections`, `currentStepIndex`, `progressPercent`, `onSelectStep`, `maxVisitedStep` | Tự động loại trừ các câu hỏi bị ẩn bởi Skip Logic khỏi mẫu số |
| **Question Renderer** | [QuestionRenderer.tsx](file:///F:/Toolbox/frontend/src/components/survey/QuestionRenderer.tsx) | - Render 20 loại câu hỏi XLSForm<br>- Thẻ lựa chọn Option Cards & Checkbox Cards<br>- Thẻ GPS chuyên nghiệp kèm đồng hồ sai số<br>- Trình tải ảnh và chụp trực tiếp Camera<br>- Trình ghi âm và phát lại Audio<br>- Thẻ đồng thuận Acknowledge | `question`, `choiceOptions`, `value`, `onChange`, `error`, `displayLang`, `location`, `onCaptureGps`, `isLocating`, `disabled` | Viền đỏ rung nhẹ (shake) khi có lỗi, tự động cuộn đến phần tử lỗi đầu tiên |
| **Survey Navigation** | [SurveyNavigation.tsx](file:///F:/Toolbox/frontend/src/components/survey/SurveyNavigation.tsx) | - Thanh điều hướng dưới cùng<br>- Nút "Quay lại", "Tiếp tục", "Lưu nháp"<br>- Nút "Rà soát thông tin" & "Xác nhận gửi"<br>- Sticky Bottom Bar cố định trên Mobile | `currentStepIndex`, `totalSteps`, `isReviewing`, `isSubmitting`, `onPrevious`, `onNext`, `onSaveDraft`, `onSubmit`, `onOpenReview`, `viewMode` | Nút bấm ngón cái đạt chuẩn $\ge$ 44px chiều cao, z-index 40 |
| **Survey Review Screen** | [SurveyReviewScreen.tsx](file:///F:/Toolbox/frontend/src/components/survey/SurveyReviewScreen.tsx) | - Tổng hợp toàn bộ câu trả lời phân theo section<br>- Phát hiện các trường bắt buộc còn thiếu<br>- Nút "Chỉnh sửa" nhảy thẳng về bước tương ứng | `sections`, `answers`, `location`, `schema`, `displayLang`, `onEditSection`, `onSubmit`, `isSubmitting`, `onBackToForm` | Khóa nút gửi nếu còn câu hỏi bắt buộc chưa điền |
| **Survey Success Screen** | [SurveySuccessScreen.tsx](file:///F:/Toolbox/frontend/src/components/survey/SurveySuccessScreen.tsx) | - Màn hình xác nhận thành công chuẩn SaaS<br>- Hiển thị mã UUID có nút sao chép 1-click<br>- Nút "Điền phiếu mới" & "Về trang dự án" | `submissionUuid`, `projectId`, `projectTitle`, `formTitle`, `submittedAt`, `onReset` | Nhãn rõ ràng: "Đã lưu vào bộ nhớ cục bộ (Mock Store)" |
| **Public Survey Page (Master)**| [PublicSurveyPage.tsx](file:///F:/Toolbox/frontend/src/pages/PublicSurveyPage.tsx) | - Bộ điều phối trung tâm toàn bộ chu trình khảo sát<br>- Lưu nháp tự động LocalStorage (debounce 800ms)<br>- Banner thông báo khôi phục bản nháp<br>- Quản lý GPS Geolocation thực tế | Container Trang (Route `/forms/:id/fill`) | Tương thích đa thiết bị từ 360px đến 1440px |
| **Form Builder Preview** | [FormBuilderTab.tsx](file:///F:/Toolbox/frontend/src/components/project-tabs/FormBuilderTab.tsx) | - Tái sử dụng `QuestionRenderer` trong Drawer xem trước của Form Builder | `schema`, `questions`, `choiceLists` | Giúp người thiết kế form trải nghiệm đúng giao diện điều tra viên sẽ thấy |

---

## 2. QUY CÁCH HIỂN THỊ CHI TIẾT THEO 20 LOẠI CÂU HỎI XLSFORM

### 2.1. Nhóm Nhập Liệu Văn Bản & Số (Text & Numbers)
- `text`: Input bo tròn 12px, chiều cao 42px, viền xám nhạt `border-slate-300`, hiệu ứng focus viền xanh dương `ring-2 ring-primary-500/30`.
- `integer`: Tích hợp thuộc tính `inputMode="numeric"`, hiển thị bàn phím số chuyên dụng trên smartphone. Thẩm định ràng buộc min/max tức thời.
- `decimal`: Tích hợp `inputMode="decimal"`, cho phép nhập dấu thập phân tiện lợi trên bàn phím di động.

### 2.2. Nhóm Lựa Chọn (Option Cards)
- `select_one`: Thẻ lựa chọn nguyên khối (Option Card). Khi nhấp chọn:
  - Nền chuyển màu xanh nhạt `bg-primary-50/40`.
  - Viền đổi sang xanh đậm `border-primary-600`.
  - Nút tròn radio chuyển màu xanh có chấm trắng ở giữa.
  - Phía bên phải xuất hiện biểu tượng Checkmark xác nhận.
- `select_multiple`: Thẻ lựa chọn dạng lưới 2 cột trên Desktop, 1 cột trên Mobile. Khi chọn:
  - Hộp kiểm tra hình vuông đổi sang nền xanh dương đậm `bg-primary-600` với biểu tượng tích trắng.
  - Phía dưới có thanh hiển thị số lượng mục đã chọn (ví dụ: *Đã chọn: 2 mục*) kèm nút *Bỏ chọn tất cả*.

### 2.3. Nhóm Thời Gian & Tọa Độ (Date, Time, Geopoint)
- `date`: Ô chọn ngày tháng chuẩn ISO 8601 kèm nút bấm nhanh **"Hôm nay"** tự động điền ngày hiện tại.
- `time`: Ô chọn giờ phút kèm nút bấm nhanh **"Bây giờ"** tự động lấy giờ hệ thống.
- `geopoint`: Thẻ GPS chuyên biệt với:
  - Nút kích hoạt cảm biến "Lấy tọa độ GPS" / "Làm mới GPS".
  - Bảng 4 thông số: Vĩ độ, Kinh độ, Độ chính xác (sai số), Chất lượng vệ tinh (Xuất sắc/Tốt/Cần cải thiện).
  - Huy hiệu ghim vị trí xanh lục xác nhận địa điểm khảo sát.

### 2.4. Nhóm Đa Phương Tiện (Media: Image & Audio)
- `image`:
  - Nút **"Chụp từ Camera"** (`capture="environment"`) kích hoạt trực tiếp ống kính chụp ảnh trên điện thoại.
  - Nút **"Chọn từ Thư viện"** chọn tệp ảnh sẵn có trong máy.
  - Khung xem trước ảnh độ phân giải cao (Image Preview Thumbnail).
  - Tên tệp và dung lượng hiển thị rõ ràng.
  - Nút xóa ảnh để chụp lại.
- `audio`:
  - Trình ghi âm tích hợp đồng hồ đếm giây (`00:15`).
  - Biểu tượng micro nhấp nháy đỏ khi đang ghi âm.
  - Thanh phát lại (Audio Player) cho phép nghe lại cuộc phỏng vấn và nút xóa bản ghi.

### 2.5. Nhóm Cấu Trúc & Thẩm Định (Acknowledge, Calculate, Barcode, Groups)
- `acknowledge`: Thẻ cam kết đồng thuận lớn, viền chuyển xanh ngọc bích `border-emerald-600` khi tích chọn.
- `calculate`: Thẻ hiển thị giá trị được tự động tính toán từ các trường trước đó (ví dụ: phân loại hộ nghèo, tổng điểm đánh giá).
- `barcode`: Ô nhập mã định danh kèm nút "Mô phỏng quét mã vạch CCCD/BHYT" tạo mã ngẫu nhiên để thử nghiệm.
- `begin_group` / `end_group`: Phân tách các phần khảo sát độc lập thành từng bước trong quy trình.

