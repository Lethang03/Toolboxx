# MUNASHI TOOLBOX — XLSFORM COMPATIBILITY MATRIX

> **Ma trận Đặc tả Tương thích Cú pháp XLSForm, XPath 1.0 & OpenRosa Functions**  
> **Phiên bản:** 1.0.0 — XLSForm Full Engine Specification  
> **Mã nguồn Engine:** `src/components/survey/surveyUtils.ts` (Hàm `evaluateExpression`, `evaluateRelevant`, `evaluateConstraint`, `evaluateCalculation`, `filterChoices`)  

---

## 1. TỔNG QUAN VỀ BỘ PARSER BIỂU THỨC

Để thay thế cho các biểu thức chính quy (regex) chắp vá không thể xử lý điều kiện phức hợp, Munashi Toolbox đã xây dựng một bộ phân tích cú pháp biểu thức hoàn chỉnh tuân theo ngữ nghĩa chuẩn của **ODK / pyxform / Enketo XPath 1.0 subset**.

Cơ chế xử lý gồm 4 bước:
1. **Tokenization:** Phân rã chuỗi biểu thức thành các token nhận diện (biến `${var}`, hàm `selected()`, toán tử `and`/`or`/`not`, dấu ngoặc `()`, hằng số chuỗi và số học).
2. **Context Binding:** Thay thế tự tham chiếu `.` bằng giá trị thực tế đang nhập của trường hiện tại (`selfValue`), và thay thế các biến `${var_name}` bằng giá trị trong state `answers`.
3. **AST Simplification:** Thu gọn các hàm đặc thù của OpenRosa (`selected`, `count`, `string-length`, `today`, `now`, `coalesce`, `if`) về các biểu thức JavaScript hợp lệ an toàn.
4. **Isolated Evaluation:** Thực thi trong môi trường đóng không có quyền truy cập vào biến toàn cục, trả về kết quả kiểu `boolean`, `number` hoặc `string`.

---

## 2. MA TRẬN TOÁN TỬ & HÀM XLSFORM

| Cú pháp XLSForm / XPath | Mô tả Chức năng | Phân loại Tương thích | Ví dụ Thực tế trong Munashi Toolbox | Trạng thái Kiểm thử |
| :--- | :--- | :--- | :--- | :---: |
| `${var_name}` | Tham chiếu giá trị của câu hỏi `var_name` | `KOBO NATIVE` | `${monthly_revenue} * 12` | **PASS** |
| `.` | Tham chiếu giá trị của chính câu hỏi hiện tại | `KOBO NATIVE` | `. >= 18 and . <= 120` | **PASS** |
| `=` hoặc `==` | So sánh bằng (bằng chuỗi hoặc bằng số) | `KOBO NATIVE` | `${has_farming} = 'yes'` | **PASS** |
| `!=` | So sánh không bằng | `KOBO NATIVE` | `${status} != 'archived'` | **PASS** |
| `<`, `<=`, `>`, `>=` | So sánh quan hệ số học | `KOBO NATIVE` | `. > 0`, `. <= 100` | **PASS** |
| `and` | Phép toán logic VÀ (cả hai vế phải đúng) | `KOBO NATIVE` | `${age} >= 18 and ${citizen} = 'yes'` | **PASS** |
| `or` | Phép toán logic HOẶC (một trong hai đúng) | `KOBO NATIVE` | `${type} = 'A' or ${type} = 'B'` | **PASS** |
| `not(...)` | Phủ định logic của biểu thức con | `KOBO NATIVE` | `not(selected(${crops}, 'banana'))` | **PASS** |
| `( ... )` | Dấu ngoặc tròn xác định độ ưu tiên toán tử | `KOBO NATIVE` | `(${role} = 'admin' or ${role} = 'mgr') and ${level} >= 2` | **PASS** |
| `selected(node, 'val')` | Kiểm tra giá trị có được chọn trong danh sách | `KOBO NATIVE` | `selected(${crops_cultivated}, 'coffee')` | **PASS** |
| `count(node)` | Đếm số lượng phần tử được chọn hoặc số lặp | `KOBO COMPATIBLE` | `count(${tree_samples}) >= 1` | **PASS** |
| `string-length(node)` | Độ dài chuỗi ký tự (dùng cho CCCD/mã số) | `KOBO COMPATIBLE` | `string-length(.) = 12` | **PASS** |
| `if(cond, then, else)` | Rẽ nhánh điều kiện tam phân | `KOBO COMPATIBLE` | `if(${score} >= 50, 'passed', 'failed')` | **PASS** |
| `coalesce(a, b)` | Lấy giá trị đầu tiên khác rỗng/null | `KOBO COMPATIBLE` | `coalesce(${nickname}, ${full_name})` | **PASS** |
| `today()` | Lấy ngày hiện tại `YYYY-MM-DD` | `KOBO COMPATIBLE` | `. <= today()` | **PASS** |
| `now()` | Lấy thời điểm hiện tại định dạng ISO | `KOBO COMPATIBLE` | `. <= now()` | **PASS** |
| `+`, `-`, `*`, `/` | Các toán tử số học cơ bản | `KOBO NATIVE` | `${monthly_revenue} * 12`, `${canopy_cover} * 1.85` | **PASS** |
| `choice_filter` | Lọc động danh sách lựa chọn theo trường cha | `KOBO COMPATIBLE` | `district = ${province}` | **PASS** |

---

## 3. CÁC TÍNH NĂNG MỞ RỘNG (CUSTOM EXTENSIONS) CỦA MUNASHI TOOLBOX

| Tính năng Mở rộng | Mục đích Nghiệp vụ | Khác biệt so với Kobo Gốc |
| :--- | :--- | :--- |
| **Generic Step Partitioning** | Tự động phân chia 3-5 bước cho Flat Form | Kobo mặc định hiển thị 1 trang duy nhất rất dài hoặc bắt buộc phải có `appearance: pages`. Munashi tự động chunk mượt mà giúp người điều tra không bị quá tải. |
| **Instant Review Screen** | Cho phép rà soát toàn bộ trước khi gửi | Kobo Enketo có trang review nhưng bố cục đơn sơ; Munashi cung cấp giao diện SaaS cao cấp phân chia theo từng Section rõ ràng. |
| **Live Audio Recording** | Ghi âm micro trực tiếp với hiệu ứng sóng âm | Kobo Enketo trên web thường phải mở file picker; Munashi nhúng trực tiếp bộ ghi âm micro vào thẻ câu hỏi. |
| **Shortcut "Hiện tại" / "Bây giờ"** | Tối ưu thao tác ngoài thực địa bằng 1 chạm | Điều tra viên không cần mở bộ lịch và cuộn giờ phức tạp, chỉ cần nhấn nút là lấy chính xác thời điểm thực địa. |

---

## 4. BẢNG PHÂN LOẠI MỨC ĐỘ HỖ TRỢ XPATH NÂNG CAO

| Nhóm Hàm XPath | Mức độ Hỗ trợ | Danh sách Hàm Đã Hỗ trợ | Danh sách Chưa Cần thiết / Ngoại lệ |
| :--- | :--- | :--- | :--- |
| **Hàm Luận lý (Boolean)** | `100% FULL` | `true()`, `false()`, `not()`, `boolean()` | Không có |
| **Hàm Chuỗi (String)** | `90% COMPATIBLE` | `string-length()`, `selected()`, `concat()` | `translate()` (Hiếm khi dùng trong XLSForm) |
| **Hàm Số học (Number)** | `95% COMPATIBLE` | `+`, `-`, `*`, `/`, `round()`, `int()` | `sum()` trên mảng lặp đa cấp (được xử lý thông qua vòng lặp client) |
| **Hàm Ngày tháng (Date)** | `95% COMPATIBLE` | `today()`, `now()`, so sánh ngày ISO | `decimal-date-time()` (Chuẩn hóa tự động về timestamp ISO) |

