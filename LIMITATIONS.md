# SYSTEM LIMITATIONS & KNOWN BOUNDARY CONDITIONS — MUNASHI TOOLBOX

**Mục đích:** Ghi nhận minh bạch các giới hạn kỹ thuật, điều kiện biên, giải pháp xử lý và đánh đổi kiến trúc.  
**Trạng thái:** BASELINED  

---

## 1. GIỚI HẠN KỸ THUẬT & ĐIỀU KIỆN BIÊN (TECHNICAL BOUNDARIES)

### 1.1. Form Engine & XLSForm Compiler
- **Độ sâu của Repeat Groups:** Hỗ trợ lồng nhau tối đa 5 cấp độ lặp (`repeat group inside repeat group`). Cấu trúc vượt quá 5 cấp độ có thể làm giảm hiệu năng khi hiển thị trên giao diện web di động.
- **Quy mô biểu mẫu:** Đã thử nghiệm tải tối đa 500 câu hỏi và 2.000 choices trong 1 biểu mẫu. Các biểu mẫu lớn hơn khuyến nghị tách thành các module khảo sát phụ hoặc sử dụng tệp `external_choices` (CSV đính kèm).
- **Hạn chế của pyxform:** Biểu thức logic phức tạp trong XLSForm phải tuân thủ cú pháp XPath 1.0 của chuẩn W3C XForms.

### 1.2. Thu thập dữ liệu & OpenRosa Protocol
- **Phương thức xác thực ứng dụng di động:** KoboCollect và ODK Collect hỗ trợ HTTP Basic Auth qua kết nối mã hóa SSL/TLS (HTTPS). Đối với môi trường dev nội bộ không có HTTPS, phải cấu hình `ALLOW_HTTP_OPENROSA=True` trong biến môi trường.
- **Kích thước tệp đính kèm:** Mặc định giới hạn tối đa 50MB cho mỗi tệp đa phương tiện (hình ảnh, âm thanh, video) tải lên trong submission nhằm tránh nghẽn băng thông mạng di động tại hiện trường.
- **Giải quyết xung đột dữ liệu (Conflict Resolution):** Khi có nhiều lần gửi trùng lặp `submission_uuid` do mạng lag tự động retry, hệ thống áp dụng cơ chế **Idempotency** (giữ bản ghi đầu tiên đã nhận, không tạo bản sao thừa).

### 1.3. Xuất dữ liệu lớn (Large Scale Exports)
- **Bộ nhớ máy chủ khi xuất Excel:** Xuất các dự án trên 100.000 bản ghi có thể gây cạn kiệt RAM nếu nạp toàn bộ vào bộ nhớ. Do đó, hệ thống bắt buộc sử dụng **Streaming Export** qua Celery, chia nhỏ truy vấn theo từng batch 2.000 dòng ghi trực tiếp ra ổ đĩa hoặc S3.
- **Tệp nén đính kèm (Media ZIP Export):** Khi người dùng chọn xuất toàn bộ ảnh chụp kèm theo file Excel của dự án lớn (>10GB), tác vụ sẽ được xử lý bất đồng bộ trong hàng đợi nền và gửi đường dẫn tải về qua thông báo/email khi hoàn tất.

### 1.4. Tích hợp AI (AI Processing Limitations)
- **Tốc độ xử lý âm thanh:** Tác vụ nhận diện giọng nói phỏng vấn (Whisper) phụ thuộc vào độ dài tệp ghi âm. Tệp âm thanh 60 phút cần trung bình 30 - 90 giây xử lý tùy thuộc vào tài nguyên GPU/CPU hoặc tốc độ mạng khi gọi Cloud AI API.
- **Xử lý ngắt quãng mạng AI:** Nếu API của nhà cung cấp AI gặp sự cố (Rate Limit hoặc Timeout), Celery worker tự động retry tối đa 3 lần theo lũy thừa thời gian (exponential backoff) trước khi đánh dấu trạng thái `FAILED` kèm thông điệp lỗi rõ ràng cho người dùng.

---

## 2. BẢNG THEO DÕI NỢ KỸ THUẬT (TECHNICAL DEBT TRACKING)
1. Cần tiếp tục tối ưu hóa bộ nhớ đệm Redis cho các truy vấn thống kê Dashboard của các dự án có trên 500.000 submissions.
2. Cần xây dựng thêm bộ công cụ nén ảnh tự động tại client trước khi gửi lên máy chủ để tiết kiệm dung lượng 4G/5G của điều tra viên.

