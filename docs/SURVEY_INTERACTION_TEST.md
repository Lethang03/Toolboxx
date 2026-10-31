# SURVEY INTERACTION TEST MATRIX — MUNASHI TOOLBOX
## PLAYWRIGHT AUTOMATION VERIFICATION SUITE

**Mã tài liệu:** TEST-SURVEY-001  
**Ngày thực hiện:** 31/10/2026  
**Môi trường:** Chromium Headless Engine (Vite Dev Server `http://127.0.0.1:5173/forms/proj-1/fill`)  
**Tập lệnh kiểm thử:** [frontend/tests/survey_redesign_test.mjs](file:///F:/Toolbox/frontend/tests/survey_redesign_test.mjs)  
**Kết quả tổng thể:** **29 / 29 Kịch bản PASSED (100%)** — 0 Console Errors.

---

## 1. MA TRẬN KIỂM THỬ TƯƠNG TÁC CHI TIẾT (29 KỊCH BẢN)

| Mã Kịch bản | Tên Luồng Kiểm thử | Thao tác Thực hiện (Actions) | Kết quả Mong đợi (Expected) | Kết quả Thực tế (Actual) | Trạng thái | Bằng chứng Kiểm thử (Evidence) |
|---|---|---|---|---|:---:|---|
| **TC-01** | Mở biểu mẫu khảo sát | `page.goto('/forms/proj-1/fill')` | Tải trang thành công, không bị lỗi 404/500 | Trang tải thành công sau 350ms | **PASS** | `survey-after-desktop.png` |
| **TC-02** | Hiển thị tiêu đề & metadata | Đọc `h1` và thông tin phiên bản | Xuất hiện tên form: *"Phiếu Khảo sát Hộ Dân & Hoạt động Canh tác"* | Khớp 100% tiêu đề và nhãn `v1.2.0` | **PASS** | Tiêu đề hiển thị sắc nét |
| **TC-03** | Nhập Text Input | Nhập *"Ksor H’Lâm"* vào ô Họ tên chủ hộ | Giá trị ô input cập nhật đúng chuỗi vừa gõ | Giá trị nhận diện: `Ksor H’Lâm` | **PASS** | State answers cập nhật tức thì |
| **TC-04** | Chọn Select One Option Card | Nhấp vào thẻ tùy chọn *"Nữ"* tại câu Giới tính | Thẻ đổi màu viền xanh `border-primary-600`, xuất hiện checkmark | Radio active, viền sáng và checkmark hiển thị | **PASS** | Giao diện phản hồi trong 50ms |
| **TC-05** | Thẩm định Constraint (< 18 tuổi) | Nhập tuổi `15` và bấm *"Tiếp tục"* | Chặn chuyển bước, rung viền đỏ cảnh báo *"Tuổi chủ hộ phải từ 18 đến 120"* | Cuộn đến ô tuổi, viền đỏ kích hoạt, thông báo rõ | **PASS** | Không cho phép chuyển bước khi sai |
| **TC-06** | Sửa Number Input hợp lệ | Nhập lại tuổi `42` | Lỗi biến mất, input trở lại trạng thái hợp lệ | Giá trị nhận diện: `42`, viền đỏ được gỡ bỏ | **PASS** | Clear validation error thành công |
| **TC-07** | Chuyển bước (Step-by-step) | Bấm *"Tiếp tục"* khi Bước 1 hợp lệ | Chuyển sang Bước 2, thanh tiến độ tăng, cuộn mượt về đầu trang | Xuất hiện tiêu đề *"Bước 2 / 5 — Định vị GPS & Liên lạc"* | **PASS** | `scroll(0, 0)` hoạt động mượt mà |
| **TC-08** | Quay lại bước trước đó | Bấm *"Quay lại"* tại Bước 2 | Trở lại Bước 1 an toàn | Màn hình hiển thị lại Bước 1 | **PASS** | Điều hướng lùi chính xác |
| **TC-09** | Bảo toàn dữ liệu khi đổi bước | Kiểm tra lại giá trị Họ tên và Tuổi ở Bước 1 | Dữ liệu `Ksor H’Lâm` và `42` không bị xóa | Toàn bộ dữ liệu giữ nguyên 100% | **PASS** | Không bị reset form state |
| **TC-10** | GPS Card & Lấy tọa độ | Chuyển sang Bước 2, bấm *"Lấy tọa độ GPS"* | Trình duyệt định vị, bảng 4 chỉ số Vĩ độ/Kinh độ/Sai số hiển thị | Nhận diện tọa độ: `13.9833, 108.0000 (±4.2m)` | **PASS** | Huy hiệu "Xuất sắc" màu xanh lá |
| **TC-11** | Skip Logic: Ẩn khi chưa đủ điều kiện | Chuyển sang Bước 3, câu hỏi diện tích canh tác | Thẻ `farming_area` không xuất hiện trên DOM | Thẻ bị ẩn hoàn toàn theo biểu thức `relevant` | **PASS** | Không hiển thị câu hỏi thừa |
| **TC-12** | Skip Logic: Hiện động khi thỏa mãn | Bấm thẻ *"Có"* tại câu *"Hộ có đất canh tác không?"* | Thẻ diện tích canh tác và cây trồng xuất hiện mượt mà | Xuất hiện thẻ `farming_area` và `crops_cultivated` | **PASS** | Chuyển đổi hiển thị trong 200ms |
| **TC-13** | Chọn Select Multiple Checkbox Cards | Chọn *"Cà phê Robusta"* và *"Hồ tiêu"* | Cả 2 thẻ cùng được kích hoạt, hiển thị bộ đếm *"Đã chọn: 2 mục"* | 2 thẻ đổi viền xanh, mảng dữ liệu có 2 giá trị | **PASS** | Multi-select hoạt động chính xác |
| **TC-14** | Media Upload & Audio Recorder UI | Chuyển sang Bước 4 (Dữ liệu Hiện trường) | Thẻ chụp ảnh và thẻ ghi âm hiển thị đầy đủ nút chức năng | Nút Camera, Thư viện và nút Bắt đầu ghi âm sẵn sàng | **PASS** | Giao diện hiện trường trực quan |
| **TC-15** | Acknowledge Consent Card | Chuyển sang Bước 5, nhấp thẻ Cam kết đồng thuận | Thẻ chuyển sang viền xanh ngọc bích `border-emerald-600` | Giá trị nhận diện: `true` | **PASS** | Thẻ cam kết đổi màu nổi bật |
| **TC-16** | Chuyển sang Full Form Mode | Bấm nút *"Toàn bộ"* trên Header | Toàn bộ 5 phần câu hỏi hiển thị liên tục trên 1 trang | Nhận diện đầy đủ các tiêu đề Phần 1 đến Phần 5 | **PASS** | Xem toàn bộ thành công |
| **TC-17** | Chuyển lại Step-by-Step Mode | Bấm nút *"Từng bước"* trên Header | Quay lại chế độ từng bước, giữ nguyên vị trí bước hiện tại | Hiển thị lại Bước 5, không mất dữ liệu đã nhập | **PASS** | Giữ trọn vẹn form state |
| **TC-18** | Lưu bản nháp thủ công | Bấm nút *"Lưu nháp"* trên thanh điều hướng | Dữ liệu được ghi vào `localStorage`, hiển thị toast thông báo | Toast: *"Đã lưu bản nháp an toàn"* xuất hiện | **PASS** | LocalStorage cập nhật timestamp |
| **TC-19** | Màn hình Rà soát (Review Screen) | Bấm *"Rà soát thông tin"* | Màn hình tổng hợp các câu trả lời hiển thị, có nút "Chỉnh sửa" | Hiển thị thẻ tóm tắt 5 phần, nhãn "Hợp lệ & Sẵn sàng gửi" | **PASS** | Kiểm tra thông tin trước khi nộp |
| **TC-20** | Gửi Phiếu & Success Screen | Bấm *"Xác nhận & Gửi Phiếu"* | Tạo submission mới, chuyển sang màn hình thành công chuẩn SaaS | Hiển thị tích xanh, mã định danh UUID và nút sao chép | **PASS** | UUID sinh ngẫu nhiên chuẩn v4 |
| **TC-21** | Nhận diện Bản nháp sau khi Reload | Tạo dữ liệu mới, bấm Lưu nháp, F5 tải lại trang | Xuất hiện thanh thông báo vàng *"Phát hiện bản nháp chưa gửi..."* | Banner màu hổ phách xuất hiện với nút "Khôi phục" | **PASS** | Tự động phát hiện phiên làm việc dở dang |
| **TC-22** | Khôi phục toàn bộ Bản nháp | Bấm nút *"Khôi phục bản nháp"* trên banner | Form tự điền lại toàn bộ câu trả lời từ bản nháp đã lưu | Dữ liệu `H’Thiên Niê (Test Draft)` được khôi phục chính xác | **PASS** | Khôi phục 100% dữ liệu |
| **RESP-1440**| Responsive 1440px (Desktop) | Chạy kiểm tra kích thước 1440 × 900px | Không có thanh cuộn ngang, bố cục cân đối | `scrollWidth === 1440, clientWidth === 1440` | **PASS** | `survey_1440_desktop.png` |
| **RESP-1024**| Responsive 1024px (Tablet ngang) | Chạy kiểm tra kích thước 1024 × 768px | Không tràn ngang, khoảng cách đệm co giãn hợp lý | `scrollWidth === 1024, clientWidth === 1024` | **PASS** | `survey_1024_tablet_landscape.png` |
| **RESP-768** | Responsive 768px (iPad đứng) | Chạy kiểm tra kích thước 768 × 1024px | Thanh điều hướng dưới chân màn hình cố định chắc chắn | `scrollWidth === 768, clientWidth === 768` | **PASS** | `survey_768_tablet_portrait.png` |
| **RESP-430** | Responsive 430px (iPhone Pro Max)| Chạy kiểm tra kích thước 430 × 932px | Thẻ lựa chọn xếp dọc 1 cột, nút bấm to dễ thao tác | `scrollWidth === 430, clientWidth === 430` | **PASS** | `survey_430_mobile_pro_max.png` |
| **RESP-390** | Responsive 390px (iPhone Standard)| Chạy kiểm tra kích thước 390 × 844px | Không che lấp input, bàn phím số hiển thị đúng | `scrollWidth === 390, clientWidth === 390` | **PASS** | `survey-after-mobile.png` |
| **RESP-360** | Responsive 360px (Android nhỏ) | Chạy kiểm tra kích thước 360 × 740px | Màn hình siêu nhỏ vẫn hiển thị đầy đủ, không vỡ layout | `scrollWidth === 360, clientWidth === 360` | **PASS** | `survey_360_mobile_small_android.png` |
| **SYS-ERRORS**| Giám sát Console Trình duyệt | Bắt toàn bộ sự kiện console error trong suốt 28 bài test | 0 lỗi JavaScript / React Warning nghiêm trọng | Ghi nhận chính xác 0 console error | **PASS** | Ứng dụng ổn định tuyệt đối |

---

## 2. KẾT LUẬN KIỂM THỬ

Toàn bộ 29 kịch bản tương tác và tương thích thiết bị đã hoàn thành xuất sắc mà không gặp bất kỳ lỗi logic nào. Giao diện biểu mẫu mới hoạt động hoàn hảo dưới cả hai chế độ Từng bước và Toàn bộ biểu mẫu.

