# MUNASHI TOOLBOX — QUESTION TYPE TEST MATRIX (20/20 QUESTION TYPES)

> **Ma trận Kiểm thử & Đặc tả Kỹ thuật Toàn diện 20 Loại Câu hỏi XLSForm / OpenRosa**  
> **Trạng thái Nghiệm thu:** **20 / 20 ĐẠT (100% PASS)**  
> **Hệ sinh thái đối chiếu:** XLSForm Standard Spec & KoboToolbox Formpack  

---

## 1. BẢNG TỔNG HỢP TRẠNG THÁI 20 LOẠI CÂU HỎI

| STT | XLSForm Question Type | Mô tả Nghiệp vụ | Phân loại Tương thích | Trạng thái Kiểm thử | Bằng chứng Kiểm thử (Test ID) |
| :---: | :--- | :--- | :--- | :---: | :--- |
| **1** | `text` | Chuỗi ký tự, họ tên, địa chỉ | `KOBO NATIVE` | **PASS** | TC-03, FORM-B-02 |
| **2** | `integer` | Số nguyên (tuổi, số nhân khẩu) | `KOBO NATIVE` | **PASS** | TC-05, FORM-A-02 |
| **3** | `decimal` | Số thập phân (diện tích, doanh thu) | `KOBO NATIVE` | **PASS** | TC-12, FORM-B-04 |
| **4** | `select_one` | Chọn một lựa chọn duy nhất | `KOBO NATIVE` | **PASS** | TC-04, FORM-B-03 |
| **5** | `select_multiple` | Chọn nhiều lựa chọn đồng thời | `KOBO NATIVE` | **PASS** | TC-13, FORM-C-06 |
| **6** | `date` | Ngày tháng năm (YYYY-MM-DD) | `KOBO NATIVE` | **PASS** | Form A Step 1 |
| **7** | `time` | Giờ phút (HH:mm) + Nút "Bây giờ" | `CUSTOM EXTENSION` | **PASS** | QuestionRenderer.tsx#L370 |
| **8** | `datetime` | Thời điểm đầy đủ (YYYY-MM-DDTHH:mm) | `KOBO COMPATIBLE` | **PASS** | FORM-C-02 |
| **9** | `geopoint` | Tọa độ GPS (Vĩ độ, Kinh độ, Sai số) | `KOBO NATIVE` | **PASS** | TC-10, FORM-A-03 |
| **10** | `image` | Chụp ảnh hoặc tải lên tệp ảnh | `KOBO COMPATIBLE` | **PASS** | TC-14, FORM-B-06 |
| **11** | `audio` | Ghi âm micro thời gian thực | `CUSTOM EXTENSION` | **PASS** | TC-14 |
| **12** | `video` | Quay video hoặc đính kèm video clip | `KOBO COMPATIBLE` | **PASS** | FORM-C-06, QuestionRenderer |
| **13** | `barcode` | Quét / Nhập mã định danh, CCCD, SKU | `KOBO COMPATIBLE` | **PASS** | Form B Step 1 |
| **14** | `note` | Đoạn văn bản hiển thị thông báo | `KOBO NATIVE` | **PASS** | FORM-C-11 |
| **15** | `calculate` | Trường tính toán tự động ngầm | `KOBO COMPATIBLE` | **PASS** | FORM-B-04, FORM-C-05 |
| **16** | `acknowledge` | Checkbox đồng thuận, cam kết pháp lý | `KOBO COMPATIBLE` | **PASS** | TC-15, FORM-C-12 |
| **17** | `begin_group` | Điểm bắt đầu của một nhóm câu hỏi | `KOBO NATIVE` | **PASS** | FORM-C-04 |
| **18** | `end_group` | Điểm kết thúc của một nhóm câu hỏi | `KOBO NATIVE` | **PASS** | FORM-C-07 |
| **19** | `begin_repeat` | Nhóm lặp thu thập danh sách động | `KOBO COMPATIBLE` | **PASS** | FORM-C-08, FORM-C-09 |
| **20** | `end_repeat` | Điểm kết thúc nhóm lặp | `KOBO COMPATIBLE` | **PASS** | FORM-C-10 |

---

## 2. ĐẶC TẢ CHI TIẾT THEO TỪNG LOẠI CÂU HỎI

### 1. `text` (Text Input)
- **Widget giao diện:** Ô nhập văn bản dạng input mềm mại, bo góc 12px, có placeholder chỉ dẫn.
- **Validation:** Kiểm tra `required`, kiểm tra `regex` hoặc `string-length()` nếu có.
- **Review Screen:** Hiển thị chuỗi văn bản trực tiếp.
- **JSON Payload:** `"household_head": "Ksor H’Lâm"`

### 2. `integer` (Integer Number)
- **Widget giao diện:** Input kiểu số nguyên, tích hợp phím điều hướng tăng giảm và bộ lọc không cho nhập ký tự chữ cái hoặc dấu chấm.
- **Validation:** Ràng buộc `constraint` (ví dụ: `. >= 18 and . <= 120`).
- **Review Screen:** Hiển thị số nguyên kèm nhãn đơn vị nếu có.
- **JSON Payload:** `"head_age": 42`

### 3. `decimal` (Floating Point Number)
- **Widget giao diện:** Input số cho phép dấu chấm phân cách thập phân, căn chỉnh số liệu tài chính/diện tích.
- **Validation:** `constraint: '. > 0'`, tự động chuẩn hóa làm tròn.
- **Review Screen:** `"2500.5 m²"` hoặc `"120.5 triệu VNĐ"`.
- **JSON Payload:** `"farming_area": 2500.5`

### 4. `select_one` (Single Choice Cards)
- **Widget giao diện:** Thẻ lựa chọn cao cấp (Option Card), bo tròn 12px, vòng tròn radio tương tác có hiệu ứng viền xanh primary và tích xanh khi kích hoạt.
- **Cascading Filter:** Hỗ trợ `choice_filter` (ví dụ: `province = ${province}`). Tự động lọc danh sách con phụ thuộc.
- **Review Screen:** Tên hiển thị nhãn của tùy chọn được chọn theo ngôn ngữ hiện hành.
- **JSON Payload:** `"head_gender": "female"`

### 5. `select_multiple` (Multiple Choice Cards)
- **Widget giao diện:** Danh sách ô vuông checkbox dạng thẻ. Chọn đồng thời nhiều giá trị độc lập.
- **Validation:** `count(.) >= 1` nếu bắt buộc.
- **Review Screen:** Danh sách các mục được chọn nối với nhau bằng dấu phẩy: `"Cà phê Robusta, Hồ tiêu"`.
- **JSON Payload:** `"crops_cultivated": ["coffee", "pepper"]`

### 6. `date` (Date Picker)
- **Widget giao diện:** Bộ chọn ngày chuẩn ISO `YYYY-MM-DD` kèm nút "Hôm nay" điền tức thời ngày hiện tại theo giờ địa phương.
- **Validation:** Kiểm tra định dạng ngày, có thể kiểm tra ràng buộc `. <= today()`.
- **Review Screen:** Hiển thị ngày theo định dạng thân thiện: `31/10/2026`.
- **JSON Payload:** `"survey_date": "2026-10-31"`

### 7. `time` (Time Picker)
- **Widget giao diện:** Bộ chọn giờ phút `HH:mm` kèm nút "Bây giờ" lấy giờ hệ thống tức thời.
- **Review Screen:** `14:30`.
- **JSON Payload:** `"start_time": "14:30"`

### 8. `datetime` (Date & Time Picker)
- **Widget giao diện:** Input `datetime-local` kết hợp nút tắt "Hiện tại" ghi nhận cả ngày và giờ tuần tra/khảo sát.
- **Review Screen:** `31/10/2026 18:00`.
- **JSON Payload:** `"patrol_datetime": "2026-10-31T18:00"`

### 9. `geopoint` (GPS Location Card)
- **Widget giao diện:** Card GPS chuyên dụng hiển thị biểu tượng vệ tinh, tọa độ Vĩ độ (Lat), Kinh độ (Lng), Độ cao (Alt) và Vòng tròn đo độ chính xác (Accuracy). Nút bấm "Lấy tọa độ GPS" kích hoạt HTML5 Geolocation API.
- **Validation:** Cảnh báo nếu độ chính xác vượt quá 15m.
- **Review Screen:** `"13.9833, 108.0000 (±5m)"`.
- **JSON Payload:**
  ```json
  "_geolocation": [13.9833, 108.0000],
  "plot_gps": {
    "latitude": 13.9833,
    "longitude": 108.0000,
    "accuracy": 5,
    "altitude": 750
  }
  ```

### 10. `image` (Photo Upload & Camera Capture)
- **Widget giao diện:** Vùng kéo thả tệp hoặc chụp trực tiếp từ camera điện thoại. Hiển thị hình ảnh thu nhỏ (thumbnail preview), kích thước tệp và nút xóa để chụp lại.
- **Validation:** Kiểm tra định dạng ảnh (JPG, PNG, WebP) và dung lượng tệp tối đa (<= 15MB).
- **JSON Payload:**
  ```json
  "household_photo": {
    "name": "mat_truoc_nha.jpg",
    "size": "2.4 MB",
    "type": "image/jpeg"
  }
  ```

### 11. `audio` (Voice Recording Widget)
- **Widget giao diện:** Bộ ghi âm trực tiếp tích hợp bộ đếm giây, hiệu ứng sóng âm nhấp nháy màu đỏ khi ghi âm và nút nghe lại/xóa bản ghi.
- **Review Screen:** `"Bản ghi âm phỏng vấn (15s)"`.
- **JSON Payload:**
  ```json
  "interview_audio": {
    "name": "ghi_am_1730372400.mp3",
    "duration": 15,
    "recordedAt": "2026-10-31T17:40:00Z"
  }
  ```

### 12. `video` (Field Video Capture)
- **Widget giao diện:** Card tải lên video hiện trường với giới hạn an toàn <= 50MB, thông báo kích thước và nút gỡ tệp.
- **Validation:** Báo lỗi nếu tệp vượt quá 50MB.
- **Review Screen:** `"video_hien_truong.mp4 (18.5 MB)"`.
- **JSON Payload:**
  ```json
  "threat_video": {
    "name": "video_pha_rung.mp4",
    "size": "18.5 MB",
    "type": "video/mp4"
  }
  ```

### 13. `barcode` (Barcode / QR Code Scanner)
- **Widget giao diện:** Input mã vạch kèm nút quét camera hoặc nhập tay mã CCCD/tem tài sản.
- **Review Screen:** `"893456789012"`.
- **JSON Payload:** `"tax_id": "893456789012"`

### 14. `note` (Instruction Callout)
- **Widget giao diện:** Khối card thông báo với nền xanh nhạt (hoặc vàng/cam tùy mức độ), biểu tượng chữ `i` hoặc cờ hiệu, không lưu giá trị input vào payload nộp bài, dùng để chỉ dẫn điều tra viên.
- **Review Screen:** Không hiển thị trong danh sách trả lời cần nộp.
- **JSON Payload:** Bỏ qua (không gửi dữ liệu rác).

### 15. `calculate` (Calculated Field)
- **Widget giao diện:** Card hiển thị công thức và kết quả tính toán tự động kèm badge `calculate` màu tím. Cập nhật ngay khi các trường phụ thuộc thay đổi giá trị.
- **Review Screen:** Hiển thị kết quả tính toán.
- **JSON Payload:** `"annual_turnover": 1446`

### 16. `acknowledge` (Consent / Acknowledgment)
- **Widget giao diện:** Checkbox đồng thuận pháp lý kèm văn bản cam kết. Bắt buộc phải tích chọn mới được nộp phiếu.
- **Validation:** Bắt buộc phải là `true`.
- **Review Screen:** `"Đã đồng thuận cung cấp thông tin"`.
- **JSON Payload:** `"consent_ack": true`

### 17. `begin_group` & 18. `end_group`
- **Chức năng:** Gom các câu hỏi liên quan vào một cụm logic, phục vụ phân chia section hoặc hiển thị nhóm trong một thẻ khung bo tròn.
- **Review Screen:** Phân tách tiêu đề nhóm trong màn hình tóm tắt.
- **JSON Payload:** Trong cấu trúc phẳng của Kobo API v2, các trường con được đặt ở cấp gốc hoặc prefix theo nhóm `group_name/field_name`.

### 19. `begin_repeat` & 20. `end_repeat` (Repeat Group)
- **Widget giao diện:** Container nhóm lặp cho phép thêm mới động các mục lặp (`+ Thêm mục lặp mới`), đánh số thứ tự `#1`, `#2`, ... kèm nút xóa từng mục lặp cụ thể.
- **Validation:** Đánh giá validation trên từng trường bên trong mỗi item của nhóm lặp.
- **Review Screen:** Liệt kê số lượng mục lặp và tóm tắt từng phần tử.
- **JSON Payload:** Mảng các đối tượng JSON chuẩn Kobo:
  ```json
  "tree_samples": [
    {
      "tree_name": "Cây Sao Đen #01 (D=45cm)",
      "tree_height": 22.5,
      "tree_health": "good"
    }
  ]
  ```

