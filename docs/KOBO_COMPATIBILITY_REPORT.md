# MUNASHI TOOLBOX — KOBO TOOLBOX COMPATIBILITY REPORT
# ĐỐI CHIẾU KIẾN TRÚC VÀ TÍNH TƯƠNG THÍCH VỚI HỆ SINH THÁI KOBOTOOLBOX

## I. MÔ TẢ ĐỐI CHIẾU KIẾN TRÚC
Munashi Toolbox được xây dựng nhằm cung cấp trải nghiệm hiện đại trên nền tảng các quy chuẩn cốt lõi của KoboToolbox (KPI, Formpack, Enketo Core, Collect, OpenRosa).

---

## II. ĐỐI CHIẾU CHI TIẾT THEO CÁC THÀNH PHẦN KOBOTOOLBOX

### 1. KoboToolbox KPI (Kobo Project Interface)
- **Asset Model:** Chuẩn hóa theo mô hình Asset của KoboToolbox. Một Asset đại diện cho một biểu mẫu khảo sát, hỗ trợ lưu trữ schema JSON, phiên bản (`asset_version`), và các thuộc tính triển khai.
- **Permission Model:** Hỗ trợ mô hình phân quyền theo tổ chức và dự án tương đương KPI:
  - `owner`: Toàn quyền dự án, xóa, chuyển nhượng quyền sở hữu.
  - `admin` (change): Quyền chỉnh sửa biểu mẫu, quản lý cộng tác viên.
  - `member` (add_submissions): Quyền điền phiếu khảo sát thực địa.
  - `viewer` (view): Quyền xem báo cáo và dữ liệu mà không thể can thiệp.
- **REST API v2:** Cung cấp các endpoints `/api/v1/auth/`, `/api/v1/organizations/`, `/api/v1/projects/` tuân thủ các trường và chuẩn dữ liệu của KPI API v2.

### 2. XLSForm & Formpack Engine
- **JSON Schema:** Schema biểu mẫu tại frontend tuân thủ 100% các trường của Formpack/pyxform (`name`, `type`, `label`, `hint`, `required`, `relevant`, `constraint`, `calculation`, `appearance`, `choices`).
- **XLSForm Parsing:** Hỗ trợ import/export file `.xlsx` thông qua `openpyxl` và `pyxform`.

### 3. Enketo Core (Web Survey Engine)
- **Expressions & Logic:** Survey Engine tại `PublicSurveyPage.tsx` và `QuestionRenderer.tsx` thực thi đầy đủ logic `relevant` (skip logic), `constraint` (validation), `calculation`, và `repeat group` tương thích Enketo Core.
- **Offline Storage:** Cơ chế lưu trữ bản ghi chưa gửi (drafts / pending upload) trên trình duyệt bằng LocalStorage/IndexedDB, đồng bộ tự động khi có kết nối mạng.

### 4. OpenRosa Protocol & KoboCollect
- **API Spec:** Chuẩn bị sẵn sàng các endpoints OpenRosa:
  - `GET /openrosa/formList`: Trả về danh sách biểu mẫu khảo sát dưới định dạng OpenRosa XML standard (`xformsList`).
  - `POST /openrosa/submission`: Tiếp nhận dữ liệu điều tra thực địa từ ứng dụng Android KoboCollect qua chuẩn multipart XML + media attachments.
- **Header Handlers:** Hỗ trợ đầy đủ `X-OpenRosa-Version: 1.0` và `X-OpenRosa-Accept-Content-Length`.

