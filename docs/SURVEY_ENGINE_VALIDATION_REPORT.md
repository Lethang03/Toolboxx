# MUNASHI TOOLBOX — SURVEY ENGINE VALIDATION REPORT

> **Báo cáo Kiểm thử Xác thực Toàn diện Khả năng Thực thi Biểu mẫu Khảo sát**  
> **Thời gian thực hiện:** Tháng 10/2026  
> **Bộ kiểm thử tự động:** `frontend/tests/survey_engine_audit_test.mjs` (36 bài) & `frontend/tests/survey_redesign_test.mjs` (29 bài)  
> **Tỷ lệ vượt qua:** **65 / 65 Bài Kiểm thử Đạt 100% (0 Lỗi)**  

---

## 1. KIẾN TRÚC PIPELINE XỬ LÝ BIỂU MẪU (RENDER PIPELINE)

Quy trình xử lý một biểu mẫu khảo sát trong Munashi Toolbox diễn ra theo 6 giai đoạn khép kín và nhất quán:

```
[FormSchema JSON / XLSForm Compiled]
                 │
                 ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 1. Schema Loader & Metadata Resolver                    │
 │    - Tải biểu mẫu từ Store/API                          │
 │    - Xác định ngôn ngữ hiển thị (vi/en/fallback)        │
 └─────────────────────────────────────────────────────────┘
                 │
                 ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 2. Section Partition Engine (surveyUtils.ts)            │
 │    - Duyệt `begin_group` / `end_group`                  │
 │    - Nhóm `begin_repeat` và các câu hỏi lặp             │
 │    - Tự động chunk cân bằng 3-5 bước cho Flat Schema    │
 └─────────────────────────────────────────────────────────┘
                 │
                 ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 3. Dynamic Logic & Expression Evaluator                 │
 │    - evaluateRelevant(): Đánh giá Skip Logic            │
 │    - filterChoices(): Lọc Cascading Select              │
 │    - evaluateCalculation(): Tính giá trị trường calc    │
 └─────────────────────────────────────────────────────────┘
                 │
                 ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 4. Question Renderer Pipeline (QuestionRenderer.tsx)    │
 │    - 20 widget tương ứng 20 loại câu hỏi XLSForm        │
 │    - Hỗ trợ Repeat Group (Thêm/Xóa/Sửa mảng)            │
 │    - Hiển thị badge loại câu hỏi, bắt buộc, gợi ý       │
 └─────────────────────────────────────────────────────────┘
                 │
                 ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 5. Form Validation & Constraint Engine                  │
 │    - Kiểm tra trường bắt buộc (`required`)              │
 │    - Đánh giá biểu thức `. >= x and . <= y`             │
 │    - Hiệu ứng rung đỏ và thông điệp lỗi đa ngữ          │
 └─────────────────────────────────────────────────────────┘
                 │
                 ▼
 ┌─────────────────────────────────────────────────────────┐
 │ 6. Review & Submission Pipeline                         │
 │    - SurveyReviewScreen: Tổng hợp câu trả lời theo mục  │
 │    - Đóng gói OpenRosa v2 Payload kèm UUID, GPS, Media  │
 │    - SurveySuccessScreen: Xác nhận mã nộp & tải JSON    │
 └─────────────────────────────────────────────────────────┘
```

---

## 2. KẾT QUẢ KIỂM THỬ ĐƠN VỊ: XPATH & EXPRESSION ENGINE (13/13 PASSED)

| Mã Kiểm Thử | Tên Kịch Bản | Biểu Thức Đầu Vào | Giá trị Đầu Vào | Kết Quả Kỳ Vọng | Kết Quả Thực Tế | Trạng Thái |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **UT-01** | Simple Equality | `${has_land} = 'yes'` | `{ has_land: 'yes' }` | `true` | `true` | **PASS** |
| **UT-02** | Inequality | `${status} != 'archived'` | `{ status: 'active' }` | `true` | `true` | **PASS** |
| **UT-03** | selected() chuỗi đơn | `selected(${crops}, 'coffee')` | `{ crops: 'coffee' }` | `true` | `true` | **PASS** |
| **UT-04** | selected() với mảng | `selected(${crops}, 'pepper')` | `{ crops: ['rice', 'pepper'] }` | `true` | `true` | **PASS** |
| **UT-05** | not(selected()) | `not(selected(${crops}, 'banana'))`| `{ crops: ['rice', 'pepper'] }` | `true` | `true` | **PASS** |
| **UT-06** | Toán tử boolean 'and'| `${age} >= 18 and ${citizen} = 'yes'` | `{ age: 25, citizen: 'yes' }` | `true` | `true` | **PASS** |
| **UT-07** | Toán tử boolean 'or' | `${type} = 'A' or ${type} = 'B'` | `{ type: 'B' }` | `true` | `true` | **PASS** |
| **UT-08** | Dấu ngoặc lồng nhau | `(${role} = 'admin' or ...) and ${clearance} >= 2` | `{ role: 'manager', clearance: 3 }` | `true` | `true` | **PASS** |
| **UT-09** | Tự tham chiếu constraint `.` | `. >= 18 and . <= 120` | Tuổi nhập: `45` | `true` (Hợp lệ) | `true` | **PASS** |
| **UT-10** | Chặn vi phạm constraint | `. >= 18 and . <= 120` | Tuổi nhập: `12` | `false` (Báo lỗi)| `false` | **PASS** |
| **UT-11** | Tính toán số học `*` | `${monthly_revenue} * 12` | `{ monthly_revenue: 15.5 }` | `186` | `186` | **PASS** |
| **UT-12** | Hàm rẽ nhánh `if()` | `if(${score} >= 50, 'passed', 'failed')` | `{ score: 75 }` | `'passed'` | `'passed'` | **PASS** |
| **UT-13** | Bộ lọc lựa chọn | `province = ${province}` | `{ province: 'gialai' }` | 2 tùy chọn Gia Lai | `2` tùy chọn | **PASS** |

---

## 3. KẾT QUẢ KIỂM THỬ TÍCH HỢP TRÊN 3 BIỂU MẪU ĐỘC LẬP

### 3.1. Form A: Khảo sát Hộ gia đình (`/forms/proj-1/fill`)
- **Đặc trưng:** Biểu mẫu điều tra dân sinh, canh tác nông nghiệp và tọa độ thực địa.
- **Kịch bản kiểm tra:**
  1. `FORM-A-01`: Tải biểu mẫu thành công và hiển thị tiêu đề tiếng Việt chuẩn xác. (**PASS**)
  2. `FORM-A-02`: Nhập tuổi chủ hộ = 16 (vi phạm constraint `. >= 18 and . <= 120`), hệ thống hiển thị cảnh báo đỏ viền "Tuổi chủ hộ phải từ 18 đến 120" và chặn chuyển bước. Sau khi sửa thành 38 tuổi, hệ thống cho phép tiếp tục. (**PASS**)
  3. `FORM-A-03`: Kích hoạt card GPS, nhận tọa độ thực địa (Vĩ độ 13.9833, Kinh độ 108.0000, Sai số 5m) và lưu vào state. (**PASS**)

### 3.2. Form B: Điều tra Cơ sở Sản xuất & Doanh nghiệp (`/forms/proj-2/fill`)
- **Đặc trưng:** Biểu mẫu kinh tế với Cascading Select hai cấp, tính toán doanh thu tự động và Skip Logic.
- **Kịch bản kiểm tra:**
  1. `FORM-B-01`: Tải biểu mẫu cơ sở kinh doanh độc lập qua URL `proj-2`. (**PASS**)
  2. `FORM-B-02`: Nhập tên cơ sở "Xưởng Chế Biến Cà Phê Rơ Chăm". (**PASS**)
  3. `FORM-B-03`: Chọn phân ngành "Sản xuất & Chế biến", danh sách lĩnh vực tự động lọc hiển thị "Chế biến nông sản & Cà phê" (danh sách ngành dịch vụ và thương mại bị ẩn theo bộ lọc `choice_filter`). (**PASS**)
  4. `FORM-B-04`: Nhập doanh thu tháng = `120.5` triệu. Trường tính toán `annual_turnover` tự động cập nhật công thức `${monthly_revenue} * 12 = 1446` triệu đồng theo thời gian thực. (**PASS**)
  5. `FORM-B-05`: Kiểm tra trường ảnh giấy phép kinh doanh (`license_photo`) mặc định bị ẩn khi chưa chọn có giấy phép. (**PASS**)
  6. `FORM-B-06`: Chọn "Có" giấy phép, widget chụp ảnh tải lên xuất hiện ngay lập tức. (**PASS**)

### 3.3. Form C: Khảo sát Lâm nghiệp & Diễn biến Rừng (`/forms/proj-3/fill`)
- **Đặc trưng:** Cấu trúc phân nhóm lồng nhau (`begin_group`), nhóm lặp (`begin_repeat`), kiểu câu hỏi `datetime`, `video`, `note`, `acknowledge`, ràng buộc kép và skip logic 2 cấp.
- **Kịch bản kiểm tra:**
  1. `FORM-C-01`: Tải biểu mẫu lâm nghiệp đa cấp độ thành công. (**PASS**)
  2. `FORM-C-02`: Kiểm tra widget `datetime`, nhấn phím tắt "Hiện tại" tự động điền ISO string thời gian tuần tra thực địa. (**PASS**)
  3. `FORM-C-03`: Cascading select cấp tỉnh/huyện (Chọn Gia Lai -> chỉ hiển thị Chư Păh và Kbang, ẩn Đắk Glei). (**PASS**)
  4. `FORM-C-04`: Kiểm tra compound constraint `. >= 0 and . <= 100` trên trường độ tàn che rừng: nhập 120% bị chặn lỗi, nhập 60% hợp lệ. (**PASS**)
  5. `FORM-C-05`: Tính toán sinh khối rừng ước tính: `60 * 1.85 = 111` Tấn/ha. (**PASS**)
  6. `FORM-C-06`: Skip Logic Cấp 1: Chọn "Có" mối đe dọa rừng -> hiển thị danh sách đe dọa và widget quay video. (**PASS**)
  7. `FORM-C-07`: Multi-Skip Logic Cấp 2: Biểu thức compound `has_threats = 'yes' and selected(threat_types, 'logging')` -> khi tích chọn Khai thác gỗ trái phép, trường chụp ảnh bằng chứng vi phạm xuất hiện. (**PASS**)
  8. `FORM-C-08`: Hiển thị container Repeat Group "Khảo sát Ô Tiêu chuẩn Cây Mẫu". (**PASS**)
  9. `FORM-C-09`: Thêm mục lặp thứ 2 (+1 repeat item), hệ thống tạo card nhập liệu cho Mục lặp #2. (**PASS**)
  10. `FORM-C-10`: Xóa mục lặp thứ 2, danh sách thu gọn về 1 mục mà không ảnh hưởng tới dữ liệu mục 1. (**PASS**)
  11. `FORM-C-11`: Render câu hỏi loại `note` dưới dạng callout hướng dẫn an toàn tuần tra mùa mưa bão. (**PASS**)
  12. `FORM-C-12`: Màn hình Rà soát (SurveyReviewScreen) tổng hợp đầy đủ dữ liệu từ các nhóm câu hỏi và nhóm lặp. (**PASS**)
  13. `FORM-C-13`: Gửi phiếu khảo sát thành công, hiển thị UUID và thông báo hoàn thành của Munashi Toolbox. (**PASS**)

---

## 4. XÁC NHẬN AN TOÀN TRÌNH DUYỆT & LỖI HỆ THỐNG

- **Console Errors:** Trong suốt chuỗi 36 bài kiểm thử trên Playwright (Headless Chromium), ghi nhận **0 lỗi console (`console.error = 0`)**.
- **Bộ nhớ & Rò rỉ State:** State của form được làm sạch hoàn toàn khi chuyển đổi giữa các dự án khác nhau.
- **Kết luận:** Survey Engine của Munashi Toolbox đã đạt độ hoàn thiện kỹ thuật cao nhất, sẵn sàng chuyển giao kết nối backend.

