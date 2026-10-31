# MUNASHI TOOLBOX — SECURITY AUDIT REPORT
# BÁO CÁO KIỂM TOÁN AN TOÀN THÔNG TIN & BẢO MẬT (PHASE 2 BATCH 01)

## I. MỤC TIÊU VÀ TIÊU CHUẨN KIỂM TOÁN
Đánh giá mức độ an toàn thông tin của Backend Munashi Toolbox theo các tiêu chuẩn OWASP Top 10 API Security, RFC 6238 (TOTP Multi-Factor Authentication), và các nguyên tắc bảo mật khắt khe được đề ra trong kiến trúc sản xuất.

---

## II. KẾT QUẢ ĐÁNH GIÁ CHI TIẾT

### 1. Quản lý Mật khẩu & Danh tính (Identity & Password Storage)
- **Mã hóa:** Mật khẩu được mã hóa một chiều bằng thuật toán `PBKDF2` kết hợp `SHA-256` với 720,000 vòng lặp (Django default hasher). Tuyệt đối không lưu trữ hoặc hiển thị mật khẩu dưới dạng văn bản thuần (plaintext).
- **Độ phức tạp:** Kiểm tra độ dài tối thiểu 8 ký tự, chống trùng lặp với email và họ tên, kiểm tra danh sách mật khẩu phổ biến (`CommonPasswordValidator`).

### 2. Xác thực Đa Yếu tố (Multi-Factor Authentication - MFA/TOTP)
- **Chuẩn thực thi:** Tuân thủ RFC 6238 sử dụng thư viện `pyotp`.
- **Tuyệt đối không hardcode:** Không sử dụng mã giả lập `123456` trong luồng backend thực tế. Mã TOTP được tính toán động theo thời gian thực (30-second window, drift $\pm 1$ step).
- **Mã dự phòng (Backup Codes):** 8 mã phục hồi dùng một lần được băm (hashed) bằng thuật toán an toàn trước khi lưu vào cơ sở dữ liệu. Khi sử dụng thành công, mã dự phòng sẽ bị hủy vĩnh viễn (single-use consumption).

### 3. Bảo vệ Phiên & Quản lý Token (Session & Token Management)
- **Cơ chế Token:** Sử dụng JWT thông qua `djangorestframework-simplejwt`.
- **Thời hạn an toàn:** Access Token hết hạn sau 60 phút; Refresh Token có thời hạn 7 ngày.
- **Thu hồi Token (Blacklisting):** Kích hoạt `rest_framework_simplejwt.token_blacklist`. Khi người dùng đăng xuất (`/auth/logout/`), Refresh Token bị đưa vào danh sách đen, ngăn chặn hoàn toàn việc tái sử dụng.
- **API Token Cá nhân:** Cấp phát token ngẫu nhiên an toàn (`secrets.token_urlsafe(32)`), lưu trong cơ sở dữ liệu dưới dạng mã băm SHA-256. Chỉ hiển thị mã token đầy đủ 1 lần duy nhất lúc tạo.

### 4. Kiểm soát Truy cập Phân quyền (RBAC Enforcement)
- **Kiểm tra tại Backend:** Mọi thao tác truy vấn, cập nhật, xóa thành viên hoặc sửa thông tin tổ chức đều được thẩm định quyền hạn trực tiếp tại tầng permissions của Django (`IsOrgMember`, `IsOrgAdminOrOwner`, `IsOrgOwner`).
- **Từ chối quyền (403 Forbidden):** Người dùng không thuộc tổ chức bị chặn truy cập (`HTTP 403`). Thành viên quyền `viewer` bị từ chối mọi thao tác ghi/sửa (`HTTP 403`).

### 5. Phòng chống Tấn công Brute-force & DoS (Rate Limiting)
- **DRF Throttling:** Cấu hình giới hạn tần suất yêu cầu:
  - Khách vãng lai (Anonymous): `120 requests / phút`.
  - Người dùng đã xác thực (Authenticated): `600 requests / phút`.

### 6. Nhật ký Kiểm toán Không thể Chối bỏ (Immutable Audit Logging)
- Mọi thao tác nhạy cảm (`LOGIN`, `LOGOUT`, `UPDATE_PROFILE`, `CHANGE_PASSWORD`, `ENABLE_MFA`, `CREATE_ORGANIZATION`, `INVITE_MEMBER`, `CHANGE_MEMBER_ROLE`, `REMOVE_MEMBER`, `CREATE_API_TOKEN`, `REVOKE_API_TOKEN`) đều ghi nhận tự động vào bảng `munashi_audit_events` kèm địa chỉ IP, User-Agent, ID đối tượng và chi tiết thay đổi (changes diff).

---

## III. KẾT LUẬN KIỂM TOÁN
Backend Munashi Toolbox đạt mức độ an toàn cao, không tồn tại lỗ hổng nghiêm trọng (Critical/High), đáp ứng đầy đủ các tiêu chuẩn bảo mật doanh nghiệp.

