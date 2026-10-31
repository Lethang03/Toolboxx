# MUNASHI TOOLBOX — MAP INTERACTION TEST REPORT
**Báo cáo Kiểm thử Tương tác Bản đồ Thực tế**  
**Công cụ kiểm thử:** Playwright Automation Suite (`tests/google_maps_redesign_test.mjs`)  
**Môi trường:** Trình duyệt Chromium Headless, Host: `http://127.0.0.1:5173`  
**Ngày thực hiện:** 31/10/2026  
**Kết quả chung:** **35 / 35 kịch bản PASSED (100%)** — **0 lỗi Console**

---

## 1. CHI TIẾT CÁC KỊCH BẢN KIỂM THỬ

### Nhóm 1: Khởi tạo và Khắc phục Lỗi Vùng Biển
- **[Kịch bản 1] Mở Tab Bản đồ GPS trong Dự án Khảo sát Gia Lai 2026:**
  - *Thao tác:* Điều hướng tới `/projects/proj-1`, click tab `Bản đồ GPS`.
  - *Kỳ vọng:* Container Leaflet hiển thị, không bị trắng hoặc co rút `0x0`.
  - *Thực tế:* Thẻ `.leaflet-container` hiển thị đầy đủ, `ResizeObserver` kích hoạt `invalidateSize()` hợp lệ.
  - *Kết quả:* **PASS**
- **[Kịch bản 2] Xác thực Tâm bản đồ Tự động:**
  - *Thao tác:* Kiểm tra tọa độ hiển thị ban đầu.
  - *Kỳ vọng:* Nằm gọn trong khu vực tỉnh Gia Lai (vĩ độ ~13.98, kinh độ ~108.00), không rơi vào vịnh Guinea (0, 0).
  - *Kết quả:* **PASS**

### Nhóm 2: Dải Chỉ số KPI Ribbon & Thống kê Tọa độ
- **[Kịch bản 3] Kiểm tra Thẻ Tổng điểm GPS:** Hiển thị `7 / 8 bản ghi` &rarr; **PASS**
- **[Kịch bản 4] Kiểm tra Thẻ Đã phê duyệt:** Hiển thị `3 điểm`, icon màu xanh ngọc &rarr; **PASS**
- **[Kịch bản 5] Kiểm tra Thẻ Chờ duyệt / Gửi mới:** Hiển thị `2 điểm`, icon màu xanh lam &rarr; **PASS**
- **[Kịch bản 6] Kiểm tra Thẻ Bị từ chối:** Hiển thị `1 điểm`, icon màu đỏ ruby &rarr; **PASS**
- **[Kịch bản 7] Kiểm tra Thẻ Chưa có GPS:** Hiển thị `1 điểm`, icon xám &rarr; **PASS**
- **[Kịch bản 8] Mở Modal Bản ghi Chưa có GPS:** Click vào thẻ mở modal liệt kê hồ sơ "Đinh Thị H’Lan (Phỏng vấn Văn phòng)" &rarr; **PASS**
- **[Kịch bản 9] Đóng Modal Chưa có GPS:** Click nút "Đóng" modal biến mất sạch sẽ &rarr; **PASS**

### Nhóm 3: Dual Provider & Hướng dẫn Cấu hình Google Maps Platform
- **[Kịch bản 10] Huy hiệu Provider Badge:** Hiển thị nhãn `Nguồn: Google Maps Style (CARTO)` &rarr; **PASS**
- **[Kịch bản 11] Mở Modal Cấu hình API:** Click huy hiệu mở modal chi tiết &rarr; **PASS**
- **[Kịch bản 12] Hướng dẫn Biến Môi trường:** Hiển thị cú pháp `VITE_GOOGLE_MAPS_API_KEY` và `VITE_GOOGLE_MAPS_MAP_ID` &rarr; **PASS**
- **[Kịch bản 13] Đóng Modal Cấu hình:** Nút "Đã hiểu" đóng modal an toàn &rarr; **PASS**

### Nhóm 4: Danh sách Bên trái & Tìm kiếm Thời gian thực
- **[Kịch bản 14] Đếm Số lượng Bản ghi bên trái:** Danh sách chứa đầy đủ 7 bản ghi có tọa độ &rarr; **PASS**
- **[Kịch bản 15] Tìm kiếm theo Tên "Siu Ksor":** Kết quả trả về đúng 1 bản ghi "Siu Ksor BLun" &rarr; **PASS**
- **[Kịch bản 16] Xóa Ô Tìm kiếm (Nút X):** Danh sách phục hồi về 7 bản ghi &rarr; **PASS**
- **[Kịch bản 17] Bộ lọc Nhanh "Đã duyệt":** Danh sách và bản đồ lọc còn 3 điểm màu xanh ngọc &rarr; **PASS**
- **[Kịch bản 18] Bộ lọc Nhanh "Tất cả":** Trở lại 7 điểm &rarr; **PASS**

### Nhóm 5: Tương tác Ghim, Gom cụm & Google Maps InfoWindow
- **[Kịch bản 19] Click Bản ghi Danh sách &rarr; Bay Bản đồ:** Map thực hiện `flyTo` đến tọa độ hộ dân, làm sáng ghim &rarr; **PASS**
- **[Kịch bản 20] Thẻ InfoWindow hiển thị đầy đủ thông tin:** Tên hộ, ĐTV, ngày điều tra, loại cây trồng, nguồn nước &rarr; **PASS**
- **[Kịch bản 21] Nút Chỉ đường (Google Maps):** Chứa liên kết chính thức `https://www.google.com/maps/dir/?api=1&destination=...` &rarr; **PASS**
- **[Kịch bản 22] Nút Sao chép Tọa độ:** Nhấn sao chép, hiển thị phản hồi "Đã chép" và nạp clipboard &rarr; **PASS**
- **[Kịch bản 23] Hiển thị Gom cụm (Clustering):** Khi thu nhỏ bản đồ, các điểm gần nhau tại Pleiku gộp thành vòng tròn huy hiệu số lượng &rarr; **PASS**
- **[Kịch bản 24] Click Cụm mở rộng điểm:** Click vào vòng tròn tự động phóng to bao quát các điểm con &rarr; **PASS**
- **[Kịch bản 25] Bật / Tắt Gom cụm:** Nút "Cụm: BẬT" chuyển sang "Cụm: TẮT" hiển thị toàn bộ ghim đơn lẻ &rarr; **PASS**

### Nhóm 6: Chuyển đổi Lớp Bản đồ (Map Layers)
- **[Kịch bản 26] Chuyển sang Lớp Vệ tinh (Satellite):** Bản đồ nạp tile ảnh vệ tinh sắc nét của Esri &rarr; **PASS**
- **[Kịch bản 27] Chuyển sang Lớp Hỗn hợp (Hybrid):** Bản đồ nạp vệ tinh kèm nhãn đường CARTO &rarr; **PASS**
- **[Kịch bản 28] Chuyển sang Lớp Địa hình (Terrain):** Bản đồ nạp OpenTopoMap đường đồng mức &rarr; **PASS**
- **[Kịch bản 29] Chuyển về Lớp Bản đồ đường đi (Roadmap):** Trở về CARTO Voyager mượt mà &rarr; **PASS**

### Nhóm 7: Phím Điều khiển Nổi (Floating Controls)
- **[Kịch bản 30] Thu phóng Bao quát (Fit All Bounds):** Nút `[ ]` căn chỉnh trọn vẹn 7 điểm &rarr; **PASS**
- **[Kịch bản 31] Về Tâm Khảo sát (Reset View):** Nút La bàn căn tâm Gia Lai &rarr; **PASS**
- **[Kịch bản 32] Phím Phóng to / Thu nhỏ (+ / -):** Tăng giảm cấp độ zoom mượt mà &rarr; **PASS**
- **[Kịch bản 33] Thu gọn Thanh bên:** Nút "Thu gọn" ẩn danh sách bên trái, "Mở danh sách" phục hồi &rarr; **PASS**

### Nhóm 8: Tương thích Đa Thiết bị & Tích hợp Biểu mẫu
- **[Kịch bản 34] Chế độ Điện thoại Di động (390x844):** Xuất hiện thanh chuyển đổi `Bản đồ` / `Danh sách` linh hoạt &rarr; **PASS**
- **[Kịch bản 35] Xem trước Bản đồ trong Biểu mẫu Khảo sát (`/forms/proj-1/fill`):** Widget `GpsMapPreview` hiển thị tọa độ đã chụp &rarr; **PASS**

---

## 2. KẾT LUẬN

Hệ thống bản đồ khảo sát Munashi Toolbox đã đạt tiêu chuẩn thương mại cao cấp, đáp ứng hoàn hảo yêu cầu trải nghiệm Google Maps chuyên nghiệp và hoàn toàn sẵn sàng cho công tác kiểm định bàn giao.
