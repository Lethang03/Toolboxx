# SECURITY AUDIT & THREAT MODEL SPECIFICATION — MUNASHI TOOLBOX

**Tiêu chuẩn bảo mật:** OWASP Top 10:2021 / CIS Benchmark / NIST Guidelines  
**Trạng thái kiểm tra:** BASELINED  

---

## 1. MÔ HÌNH NGUY CƠ BẢO MẬT & CHIẾN LƯỢC PHÒNG THỦ (THREAT MODELING)

Munashi Toolbox xử lý dữ liệu khảo sát nhạy cảm (thông tin nhân khẩu, tọa độ GPS vị trí sinh sống, hình ảnh, ghi âm phỏng vấn). Do đó, hệ thống thiết lập cơ chế bảo vệ nghiêm ngặt:

### 1.1. Bảng phân tích nguy cơ OWASP Top 10 & Biện pháp đối phó

| Mã nguy cơ | Tên nguy cơ bảo mật | Kịch bản tấn công tiềm ẩn | Biện pháp ngăn chặn bắt buộc |
|---|---|---|---|
| **A01:2021** | **Broken Access Control** | Người dùng sửa `project_id` trên URL để xem lén hoặc xóa submission của dự án khác | Áp dụng DRF Object-Level Permissions (`has_object_permission`). Mọi truy vấn database đều filter theo `organization_id` và quyền của user. Không bao giờ tin tưởng client. |
| **A02:2021** | **Cryptographic Failures** | Lộ lọt mật khẩu hoặc API tokens | Băm mật khẩu bằng thuật toán `Argon2id` / `PBKDF2-SHA256` với salt ngẫu nhiên. Mã hóa secret key Webhook và MFA seed trong cơ sở dữ liệu. |
| **A03:2021** | **Injection** | SQL Injection qua ô tìm kiếm submission hoặc NoSQL injection qua JSONB | Sử dụng 100% Parameterized Queries của Django ORM. Nghiêm cấm dùng raw SQL ghép chuỗi (`f"SELECT... {input}"`). Sử dụng JSONB operator an toàn (`@>`, `->>`). |
| **A04:2021** | **Insecure Design** | Người gửi submission nặc danh spam hàng triệu bản ghi làm sập hệ thống | Giới hạn Rate Limiting theo IP và theo Form Token. Yêu cầu kiểm tra `submission_uuid` duy nhất để triệt tiêu bản ghi trùng lặp (Idempotency). |
| **A05:2021** | **Security Misconfiguration** | Bật `DEBUG=True` trên môi trường sản xuất làm lộ biến môi trường và stack trace | Biến `DEBUG` bắt buộc nhận giá trị từ `.env`. Cấu hình HTTP Security Headers: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security`. |
| **A06:2021** | **Vulnerable Components** | Lỗ hổng bảo mật trong các thư viện dependency bên thứ ba | Quản lý phiên bản chặt chẽ trong `requirements.txt` và `package.json`. Chạy quét tự động `safety check` và `npm audit` định kỳ. |
| **A07:2021** | **Identification & Auth Failures** | Tấn công Brute-Force mật khẩu hoặc đánh cắp session | Khóa tài khoản tạm thời sau 5 lần đăng nhập thất bại. Hạn chế thời gian sống của Access Token (15 phút), xoay vòng Refresh Token (Token Rotation), bắt buộc MFA cho tài khoản Admin. |
| **A08:2021** | **Software & Data Integrity** | Sửa đổi tệp XLSForm hoặc tải lên mã độc giả dạng ảnh khảo sát | Kiểm tra magic bytes và MIME type thực tế của file upload (sử dụng `python-magic`), không chỉ kiểm tra phần mở rộng file `.jpg`/`.png`. |
| **A09:2021** | **Security Logging Failures** | Kẻ xấu chỉnh sửa dữ liệu khảo sát nhưng không để lại dấu vết | Module 13 ghi log mọi hành động nhạy cảm (Đăng nhập, xem dữ liệu hàng loạt, sửa/xóa submission, thay đổi quyền) vào bảng `AUDIT_LOGS` có thời gian và IP chuẩn. |
| **A10:2021** | **Server-Side Request Forgery (SSRF)** | Người dùng cấu hình Webhook trỏ tới IP nội bộ máy chủ (`127.0.0.1`, AWS metadata `169.254.169.254`) để đọc dữ liệu nhạy cảm | Bộ lọc `SSRFGuard` phân giải DNS và đối chiếu IP đích, chặn đứng ngay lập tức nếu IP thuộc dải Private (RFC 1918) hoặc Loopback/Link-local. |

---

## 2. CHÍNH SÁCH BẢO MẬT API TOKENS & SECRETS
1. **Zero Hardcoded Credentials:** Không lưu bất kỳ mật khẩu, khóa bí mật JWT, API key của OpenAI/Gemini trong mã nguồn Git. Mọi giá trị nhạy cảm được cấu hình qua tệp `.env` với file mẫu `.env.example`.
2. **Ký số Webhook (HMAC-SHA256):** Mọi payload gửi qua Webhook đều kèm theo header `X-Munashi-Signature: sha256=<hmac>` tính toán từ payload và secret token để máy chủ nhận có thể xác thực nguồn gốc.
3. **Cơ chế cấp quyền hàng (Row-Level Security):** Kiểm tra quyền xem/sửa phiếu khảo sát dựa trên người thu thập (Data Collector) hoặc người quản lý (Data Manager) ở tầng Data Query Scope.

