# KNOWN LIMITATIONS & EDGE CASES (FRONTEND) — MUNASHI TOOLBOX

**Mục tiêu:** Ghi nhận các trường hợp biên và giới hạn của tầng giao diện.  

---

## 1. GIỚI HẠN HIỂN THỊ BIỂU MẪU LỚN
- Đối với các biểu mẫu có trên 200 câu hỏi trong cùng một trang, việc render DOM đồng loạt có thể gây giật khung hình trên thiết bị di động cấu hình yếu.
- **Giải pháp:** Sử dụng cơ chế phân trang biểu mẫu theo nhóm (Page-per-group) hoặc ảo hóa danh sách (Virtual List).

## 2. LƯU TRỮ OFFLINE & TỆP ĐA PHƯƠNG TIỆN
- Trình duyệt di động (Safari iOS, Chrome Android) có hạn mức lưu trữ IndexedDB tùy thuộc vào dung lượng trống của thiết bị. Khi lưu quá 50 ảnh độ phân giải cao ngoại tuyến, trình duyệt có thể kích hoạt cảnh báo hạn mức.
- **Giải pháp:** Tự động nén ảnh (Client-side image resizing) xuống độ phân giải Full HD (1920x1080) và chất lượng JPEG 85% trước khi lưu vào IndexedDB.

## 3. TƯƠNG THÍCH ĐA TRÌNH DUYỆT
- GPS Geolocation API yêu cầu ngữ cảnh bảo mật (`HTTPS` hoặc `localhost`). Nếu truy cập qua địa chỉ IP HTTP thông thường (`http://192.168.1.x`), trình duyệt sẽ chặn chức năng định vị GPS.
- **Giải pháp:** Bắt buộc triển khai SSL/TLS qua Nginx hoặc cấu hình reverse proxy trong môi trường thử nghiệm.

