# INTERACTION & COMPONENT TEST MATRIX — MUNASHI TOOLBOX

**Mã tài liệu:** TEST-INTERACTION-001  
**Mục tiêu:** Kiểm toán chi tiết 100% các thành phần tương tác UI (Buttons, Modals, Drawers, Tabs, Data Tables, Toast, States).  

---

## 1. MA TRẬN KIỂM TOÁN CÁC THÀNH PHẦN TƯƠNG TÁC (INTERACTION AUDIT)

| Loại Thành phần | Vị trí Kiểm toán Tiêu biểu | Cách Người dùng Thao tác | Hành vi Phản hồi Giao diện | Trạng thái Nghiệm thu |
|---|---|---|---|:---:|
| **Button (Nút bấm)** | Toàn hệ thống (Header, Tables, Modals) | Click chuột, Bấm phím Enter | Hiển thị hiệu ứng hover, active, hiển thị spinner xoay tròn khi `isLoading={true}`, vô hiệu hóa khi `disabled={true}` | **PASS** |
| **Dropdown / Select** | Bộ lọc trạng thái, chọn vai trò, kiểu câu hỏi | Click mở danh sách, chọn tùy chọn | Cập nhật giá trị hiển thị, kích hoạt tải lại dữ liệu hoặc thay đổi cấu hình tương ứng | **PASS** |
| **Modal (Hộp thoại nổi)** | Tạo dự án, Sửa câu hỏi, Nhập XLSForm, Nâng cấp gói | Click nút mở modal, bấm phím Escape hoặc nút ✕ | Mở lớp phủ mờ (backdrop-blur-sm), khóa cuộn trang, tự động đóng khi bấm phím `Escape` hoặc bấm ra ngoài | **PASS** |
| **Drawer (Ngăn kéo)** | Xem trước form, Chi tiết phiếu, Thư viện câu hỏi | Click nút xem chi tiết, bấm phím Escape hoặc nút ✕ | Trượt mượt mà từ cạnh phải màn hình (slide-in), hỗ trợ các độ rộng `md`, `lg`, `xl`, `2xl`, đóng bằng phím `Escape` | **PASS** |
| **Tabs (Thanh điều hướng)** | Project Details (9 phân hệ), Form Library (2 phân hệ)| Click chọn thẻ tab | Chuyển đổi nội dung phân hệ tức thì, hiển thị huy hiệu số lượng, đổi màu viền và nền active | **PASS** |
| **Search (Tìm kiếm)** | Dashboard, Danh sách dự án, Data table, Library | Nhập chuỗi ký tự vào ô tìm kiếm | Lọc trực tiếp danh sách dữ liệu theo thời gian thực (Debounced filter) | **PASS** |
| **Filter (Bộ lọc)** | Lọc trạng thái dự án, lọc thẩm định phiếu, lọc domain | Chọn giá trị từ thẻ lọc hoặc select | Lọc lại bảng/danh sách dự án ngay lập tức không cần tải lại trang | **PASS** |
| **Sort (Sắp xếp cột)** | Bảng dữ liệu phiếu (Data Submissions Tab) | Click vào tiêu đề cột (Chủ hộ, Tuổi, Ngày gửi, Trạng thái) | Đổi chiều sắp xếp Tăng dần / Giảm dần với icon mũi tên đảo chiều `ArrowUpDown` | **PASS** |
| **Pagination (Phân trang)** | Bảng dữ liệu phiếu (Data Submissions Tab) | Bấm nút "Trước", "Sau" | Chuyển trang dữ liệu 10 dòng/trang, hiển thị rõ "Trang X / Y", vô hiệu hóa nút khi ở trang đầu/cuối | **PASS** |
| **Form Submission** | Đăng nhập, Đăng ký, Tạo dự án, Gửi phiếu khảo sát | Điền dữ liệu hợp lệ và bấm Submit | Kiểm tra trường bắt buộc (`required`), hiển thị loading button, thông báo Toast thành công, chuyển hướng trang | **PASS** |
| **Bulk Actions** | Bảng dữ liệu phiếu (Data Submissions Tab) | Chọn checkbox trên các dòng hoặc "Chọn tất cả" | Xuất hiện thanh công cụ nổi màu đen (Floating Toolbar), hiển thị số lượng chọn, duyệt/từ chối/xóa hàng loạt | **PASS** |
| **File Upload UI** | Phiếu khảo sát web (`/forms/:id/fill`), XLSForm import | Bấm nút chọn file hoặc kéo thả | Nhận diện tệp ảnh, hiển thị ảnh xem trước (Image Preview), hiển thị tên tệp, kiểm tra dung lượng | **PASS** |
| **Export UI** | Tab Tải về & Xuất (`DownloadsTab.tsx`), Xuất CSV nhanh | Chọn định dạng (XLSX, CSV, GeoJSON) và bấm Tải | Hiển thị thanh tiến trình mô phỏng xử lý nền Celery (0% -> 100%), thông báo file sẵn sàng | **PASS** |
| **Sharing UI** | Tab Phân quyền (`SharingTab.tsx`) | Bấm "Thêm cộng tác viên", chọn vai trò | Mở modal nhập email và phân quyền 5 cấp bậc, cập nhật tức thì danh sách thành viên | **PASS** |
| **Confirmation Dialog**| Xóa câu hỏi, Xóa dự án, Xóa phiếu, Thu hồi API token | Bấm nút Thùng rác (Delete) | Kích hoạt hộp thoại cảnh báo xác nhận của trình duyệt (`confirm()`) ngăn chặn xóa nhầm | **PASS** |
| **Toast Notification**| Mọi thao tác thành công hoặc cảnh báo lỗi | Kích hoạt bởi bất kỳ hành động nào | Xuất hiện góc phải màn hình với 4 biến thể: Thành công (Xanh lá), Lỗi (Đỏ), Thông tin (Xanh dương), Cảnh báo (Vàng), tự biến mất sau 3 giây | **PASS** |
| **Loading State** | Đang tải dữ liệu dự án, đang thẩm định form | Khi dữ liệu bất đồng bộ đang nạp | Hiển thị thông báo "Đang tải dữ liệu...", làm mờ nút bấm và hiển thị spinner xoay | **PASS** |
| **Empty State** | Khi bộ lọc không có kết quả, không có dự án | Khi mảng dữ liệu rỗng (`length === 0`) | Hiển thị khối giao diện thân thiện với icon mờ, thông điệp rõ ràng và nút bấm kêu gọi hành động (Call-to-Action) | **PASS** |
| **Error State** | Khi nhập sai mật khẩu, thiếu câu hỏi bắt buộc | Khi vi phạm ràng buộc dữ liệu | Viền đỏ nổi bật (`border-rose-400`), thông báo lỗi chữ đỏ bên dưới ô nhập liệu và Toast cảnh báo | **PASS** |

