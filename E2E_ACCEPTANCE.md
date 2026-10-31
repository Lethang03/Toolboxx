# END-TO-END (E2E) ACCEPTANCE PROTOCOL & TEST SUITE — MUNASHI TOOLBOX

**Tiêu chuẩn nghiệm thu:** Kiểm thử luồng thực tế khép kín (Người dùng thao tác → Frontend gửi API → Backend xử lý → Database lưu trữ → Frontend hiển thị kết quả đúng).  
**Số bước kịch bản bắt buộc:** 25 bước  
**Trạng thái kịch bản:** BASELINED FOR M13 VERIFICATION  

---

## 1. KỊCH BẢN KIỂM THỬ HỆ THỐNG THỰC TẾ 25 BƯỚC (25-STEP E2E SCENARIO)

| Bước | Hành động & Thao tác kiểm thử | Kết quả kỳ vọng (Expected Result) | Phương thức xác minh | Trạng thái |
|---|---|---|---|---|
| **01** | Đăng ký tài khoản mới: `survey_admin@munashi.org` | Nhận mã HTTP 201 Created, tài khoản được tạo trong bảng `users`, gửi mã kích hoạt email | Truy vấn DB `SELECT * FROM users WHERE email='...'` | PENDING M01 |
| **02** | Đăng nhập hệ thống bằng email và mật khẩu vừa tạo | Nhận Access Token & Refresh Token, frontend chuyển hướng vào Dashboard | Kiểm tra LocalStorage / Cookie và Header Authorization | PENDING M01 |
| **03** | Tạo tổ chức mới: `Viện Nghiên Cứu Phát Triển Cộng Đồng` | Tổ chức được lưu vào bảng `organizations`, user là Owner | Kiểm tra bảng `organizations` và `organization_memberships` | PENDING M02 |
| **04** | Tạo dự án mới: `Khảo sát Nông nghiệp & Dân sinh 2026` | Dự án hiển thị trong danh sách dự án của tổ chức, trạng thái active | Kiểm tra bảng `projects` trong CSDL | PENDING M03 |
| **05** | Khởi tạo biểu mẫu khảo sát hộ dân trong Form Builder | Bản ghi `form_assets` được tạo, gắn với dự án | Kiểm tra bảng `form_assets` | PENDING M04 |
| **06** | Thêm 20 câu hỏi thuộc nhiều loại (text, int, decimal, select_one, select_multiple, geopoint, image, audio, date, time, calculate, group, repeat) | Toàn bộ 20 câu hỏi được lưu trữ chính xác trong `schema_json` | Kiểm tra cấu trúc câu hỏi và danh mục choices trong DB | PENDING M04 |
| **07** | Thiết lập Skip Logic: "Nếu câu hỏi có làm nông nghiệp = 'yes' thì mới hiện câu hỏi 'Diện tích đất canh tác'" | Biểu thức `relevant="selected(${farming}, 'yes')"` được áp dụng | Kiểm tra thuộc tính relevant trong schema JSON | PENDING M04 |
| **08** | Thiết lập Validation: "Tuổi chủ hộ phải >= 18 và <= 120" | Biểu thức ràng buộc `constraint=". >= 18 and . <= 120"` có hiệu lực | Kiểm tra thuộc tính constraint trong schema JSON | PENDING M04 |
| **09** | Lưu biểu mẫu khảo sát | Schema JSON cập nhật vào database mà không phát sinh lỗi | Kiểm tra trường `updated_at` của `form_assets` | PENDING M04 |
| **10** | Bấm "Deploy" biểu mẫu | `pyxform` biên dịch sang XForm XML hợp lệ, tạo bản ghi trong `form_versions` kèm mã hash MD5 | Kiểm tra trường `xform_xml` và `md5_hash` trong `form_versions` | PENDING M04 |
| **11** | Mở đường link thu thập dữ liệu web trực tuyến | Giao diện thu thập dữ liệu tải đúng 20 câu hỏi, hỗ trợ đa ngôn ngữ | Kiểm tra UI Form tải các câu hỏi | PENDING M05 |
| **12** | Điền phiếu: Nhập dữ liệu khảo sát thực tế có ảnh và tọa độ GPS | Client validate các ràng buộc: nếu nhập tuổi < 18 báo lỗi ngay | Thử nhập tuổi 15 -> Bị chặn; nhập tuổi 35 -> Cho phép | PENDING M05 |
| **13** | Bấm "Gửi phiếu" khảo sát | Nhận mã phản hồi HTTP 201 Created kèm UUID của submission | Kiểm tra Network Request payload | PENDING M05 |
| **14** | Kiểm tra dữ liệu trong database | Bản ghi tồn tại trong bảng `submissions`, payload chứa đủ câu trả lời, cột `geom` chứa đúng tọa độ Point | Truy vấn SQL: `SELECT id, payload, ST_AsText(geom) FROM submissions WHERE ...` | PENDING M05 |
| **15** | Mở danh sách Submissions trên trang quản lý | Phiếu vừa gửi hiển thị trong bảng dữ liệu với mã UUID và ngày giờ chính xác | Bảng dữ liệu hiển thị đúng dòng vừa tạo | PENDING M07 |
| **16** | Chỉnh sửa phiếu: Cập nhật thông tin số điện thoại của hộ dân | Phiếu được cập nhật dữ liệu mới trong database, ghi nhận `updated_at` | Kiểm tra payload JSONB sau khi chỉnh sửa | PENDING M07 |
| **17** | Xác thực phiếu: Đổi trạng thái từ `submitted` sang `approved` | Trạng thái cập nhật thành `approved`, lưu lịch sử thẩm định | Kiểm tra trường `validation_status` trong bảng `submissions` | PENDING M07 |
| **18** | Xem vị trí GPS trên Bản đồ khảo sát | Marker xuất hiện chính xác tại tọa độ đã thu thập trên nền bản đồ | Kiểm tra API `/api/v1/projects/{id}/reports/map-data/` | PENDING M09 |
| **19** | Xem biểu đồ thống kê các chỉ số khảo sát | Biểu đồ tròn và cột hiển thị số liệu tính toán trực tiếp từ CSDL thật | Kiểm tra API `/api/v1/projects/{id}/reports/summary/` | PENDING M09 |
| **20** | Bấm "Xuất dữ liệu Excel (XLSX)" | Celery Worker chạy background job, sinh tệp `.xlsx` có đầy đủ 20 cột câu hỏi và tải về thành công | Mở tệp Excel bằng Python openpyxl xác minh dữ liệu | PENDING M10 |
| **21** | Phân quyền cộng tác viên: Thêm `collector@munashi.org` vào dự án với vai trò Data Collector | Bản ghi được tạo trong `project_collaborators`, user chỉ có quyền gửi bài | Kiểm tra bảng `project_collaborators` | PENDING M08 |
| **22** | Kiểm tra quyền bị từ chối: Đăng nhập bằng `collector@munashi.org` cố gắng xóa dự án hoặc xem biểu đồ quản trị | Hệ thống chặn đứng, trả về mã HTTP 403 Forbidden | Kiểm tra HTTP response status 403 | PENDING M08 |
| **23** | Kiểm tra Audit Log: Mở trang xem lịch sử thao tác | Nhật ký ghi nhận đầy đủ: tạo form, sửa phiếu, duyệt phiếu, xuất Excel | Kiểm tra bảng `audit_logs` có đủ các sự kiện trên | PENDING M13 |
| **24** | Kiểm tra tính bền vững sau khi khởi động lại hệ thống: Khởi động lại Docker/PostgreSQL/Django | Toàn bộ dự án, biểu mẫu, phiếu khảo sát, tài khoản vẫn nguyên vẹn 100% | Chạy test suite xác nhận dữ liệu không bị mất sau restart | PENDING M13 |
| **25** | Kiểm tra đồng bộ ứng dụng di động: KoboCollect / ODK Collect kết nối qua OpenRosa | Ứng dụng lấy được danh sách `/formList`, tải form XML, gửi submission kèm ảnh offline lên máy chủ | Gửi request giả lập OpenRosa và kiểm tra database | PENDING M06 |

---

## 2. QUY TRÌNH NGHIỆM THU
Kịch bản 25 bước này sẽ được tự động hóa bằng **Playwright** và script kiểm thử API Python. Bất kỳ bước nào không đạt kết quả kỳ vọng sẽ được đánh dấu `FAIL` và chặn quá trình bàn giao hoàn tất cho đến khi được vá lỗi triệt để.

