# MUNASHI TOOLBOX — MAP FEATURE MATRIX
**So sánh Đối chiếu:** Munashi Toolbox vs KoboToolbox GIS Map Capabilities  
**Phiên bản:** v1.0.0 — Bản đánh giá đối chuẩn

---

## BẢNG MA TRẬN CHỨC NĂNG BẢN ĐỒ GIS

| Tính năng / Năng lực | KoboToolbox Hiện hành | Munashi Toolbox (Trước Redesign) | Munashi Toolbox (Sau Redesign) | Trạng thái Nghiệm thu |
|---|:---:|:---:|:---:|:---:|
| **Kiểu dáng Bản đồ (Aesthetic)** | OpenStreetMap thô sơ | OpenStreetMap thô sơ | **Chuẩn Google Maps (Đường nét, màu xanh tự nhiên, phân cấp đường)** | **HOÀN THÀNH VƯỢT TRỘI** |
| **Tránh lỗi Ocean View (Gulf of Guinea)** | Thỉnh thoảng bị lỗi container 0x0 | Bị lỗi khi chuyển tab | **Đã sửa 100% bằng ResizeObserver + Dynamic Bounds** | **HOÀN THÀNH TRIỆT ĐỂ** |
| **Dual Provider (Google Maps + Fallback)** | Không có (chỉ OSM / Mapbox cần token) | Không có | **Có (Google Maps JavaScript API + CARTO Voyager Fallback)** | **HOÀN THÀNH** |
| **Lớp Bản đồ Đa dạng (Layers)** | 2 lớp (Map / Satellite) | 1 lớp đơn thuần | **4 lớp (Roadmap, Satellite HD, Hybrid, Terrain)** | **HOÀN THÀNH VƯỢT TRỘI** |
| **Gom cụm Điểm khảo sát (Clustering)** | Gom cụm Leaflet cơ bản | Không có | **Gom cụm động theo Zoom, hiệu ứng Pulse Wave, đếm số điểm** | **HOÀN THÀNH** |
| **Bật / Tắt Gom cụm Tức thì** | Cố định | Không có | **Nút chuyển đổi nổi (Cụm: BẬT / TẮT)** | **HOÀN THÀNH** |
| **Phân loại Màu ghim theo Trạng thái** | Giới hạn | 3 màu cơ bản | **4 màu chuẩn SaaS (Đã duyệt: Xanh ngọc, Chờ: Xanh lam, Cảnh báo: Vàng, Từ chối: Đỏ)** | **HOÀN THÀNH** |
| **Thanh chỉ số KPI Ribbon trên đầu** | Không có (phải sang tab Reports) | Không có | **5 Card KPI: Tổng điểm GPS, Đã duyệt, Chờ duyệt, Từ chối, Chưa có GPS** | **HOÀN THÀNH** |
| **Modal Danh sách Phiếu Chưa có GPS** | Không có | Không có | **Modal chuyên dụng hiển thị các phiếu phỏng vấn văn phòng** | **HOÀN THÀNH** |
| **Tìm kiếm Thời gian thực trên Bản đồ** | Tìm kiếm bảng dữ liệu riêng | Không có | **Thanh tìm kiếm theo Tên hộ, ĐTV, SĐT, UUID, Cây trồng** | **HOÀN THÀNH** |
| **Lọc Nhanh theo Trạng thái (Filter Chips)** | Phải dùng bộ lọc nâng cao phức tạp | Không có | **Các nút bấm nhanh Tất cả, Đã duyệt, Chờ duyệt, Từ chối** | **HOÀN THÀNH** |
| **Đồng bộ Hai chiều (Two-way Sync)** | Không có tương tác danh sách trực tiếp | Ghim đơn thuần | **Click bản ghi bên trái bay bản đồ sang; Click ghim mở thẻ và sáng danh sách** | **HOÀN THÀNH** |
| **Thu gọn Thanh bên (Collapsible Sidebar)** | Không có | Không có | **Thu gọn để xem bản đồ tràn màn hình, mở rộng khi cần tra cứu** | **HOÀN THÀNH** |
| **Nút "Chỉ đường (Google Maps)"** | Không có | Không có | **Tích hợp URL chính thức dẫn đường theo thời gian thực** | **HOÀN THÀNH VƯỢT TRỘI** |
| **Sao chép Tọa độ GPS 1-Click** | Không có | Không có | **Nút sao chép tọa độ vào clipboard kèm phản hồi toast** | **HOÀN THÀNH** |
| **Định vị Vị trí của tôi (Geolocation)** | Không có | Không có | **Nút Crosshair lấy vị trí người dùng qua trình duyệt** | **HOÀN THÀNH** |
| **Thu phóng Bao quát Tất cả (Fit Bounds)** | Tự động khi tải trang | Cố định tâm | **Nút Maximize2 căn chỉnh toàn bộ điểm khảo sát tự động** | **HOÀN THÀNH** |
| **Về Tâm Khảo sát Mặc định (Reset View)** | Không có nút riêng | Không có nút riêng | **Nút La bàn Compass quay về tâm Gia Lai, Tây Nguyên** | **HOÀN THÀNH** |
| **Xem trước Bản đồ trong Phiếu Khảo sát** | Chỉ có tọa độ số | Chỉ có tọa độ số | **Widget GpsMapPreview thu nhỏ với ghim và vòng tròn sai số** | **HOÀN THÀNH VƯỢT TRỘI** |
| **Tương thích Thiết bị Di động (Mobile Drawer)** | Chật chội trên điện thoại | Bị vỡ giao diện tab | **Chuyển đổi Tab Bản đồ / Danh sách mượt mà trên màn hình nhỏ** | **HOÀN THÀNH** |
