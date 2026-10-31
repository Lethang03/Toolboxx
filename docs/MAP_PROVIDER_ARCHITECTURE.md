# MUNASHI TOOLBOX — MAP PROVIDER ARCHITECTURE SPECIFICATION
**Tài liệu:** Kiến trúc Tích hợp Nhà cung cấp Bản đồ (Map Provider Architecture)  
**Phiên bản:** v1.0.0  
**Đối tượng:** Senior GIS Engineer, Backend Architect (Codex Team), Frontend Developer

---

## 1. MỤC TIÊU KIẾN TRÚC

Hệ thống bản đồ của Munashi Toolbox được thiết kế theo nguyên tắc:
1. **Phân tách hoàn toàn giữa Logic GIS và Nhà cung cấp hiển thị (Provider Decoupling):** Các thao tác GIS như tính toán bounding box, gom cụm spatial clustering, phân loại trạng thái duyệt, tìm kiếm không phụ thuộc vào thư viện hiển thị cụ thể.
2. **Dual Provider / Zero-Risk Fallback:** Hỗ trợ chuẩn Google Maps JavaScript API chính thức khi có khóa API (`VITE_GOOGLE_MAPS_API_KEY`), đồng thời tự động chuyển đổi sang lớp tile vector-raster CARTO Voyager có giao diện thẩm mỹ tương đương khi môi trường phát triển chưa có khóa API hoặc vượt quota.
3. **Sẵn sàng kết nối Backend PostGIS:** Giao thức dữ liệu tuân thủ GeoJSON FeatureCollection và WGS84 (EPSG:4326), tương thích hoàn toàn với cơ sở dữ liệu không gian PostgreSQL/PostGIS mà Codex sẽ triển khai.

---

## 2. KIẾN TRÚC LỚP (LAYERED ARCHITECTURE)

```
┌─────────────────────────────────────────────────────────────┐
│                      PRESENTATION LAYER                     │
│  - MapViewTab.tsx (Project Tab GIS Dashboard)               │
│  - GpsMapPreview.tsx (Survey Form Geopoint Question Widget) │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                     MAP SERVICE FACADE                      │
│                (src/services/mapService.ts)                 │
│  - clusterSubmissions(submissions, zoom, enabled)           │
│  - createPinHtml(color, isSelected, badgeText)              │
│  - createClusterHtml(count)                                 │
│  - MAP_LAYERS (Roadmap, Satellite, Hybrid, Terrain)         │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 SERVICE INTERFACE (ADAPTER)                 │
│                 (src/services/types.ts: IMapService)        │
│  - getMapSubmissions(projectId: string)                     │
│  - getGisMetrics(projectId: string)                         │
│  - calculateBounds(submissions: Submission[])               │
│  - getDirectionsUrl(lat: number, lng: number)               │
│  - getProviderConfig()                                      │
└──────────────┬──────────────────────────────┬───────────────┘
               │                              │
               ▼                              ▼
┌──────────────────────────────┐┌──────────────────────────────┐
│  CARTO VOYAGER FALLBACK      ││  GOOGLE MAPS PLATFORM ENGINE │
│  - Leaflet + Voyager Tiles   ││  - Maps JavaScript API v3    │
│  - Zero API billing cost     ││  - AdvancedMarkerElement     │
│  - Vector-raster styling     ││  - WebGL Overlay View        │
└──────────────────────────────┘└──────────────────────────────┘
```

---

## 3. THIẾT KẾ CHI TIẾT INTERFACE & TYPES

### 3.1. Interface `IMapService`
```typescript
export interface IMapService {
  getMapSubmissions(projectId: string): Promise<Submission[]>;
  getGisMetrics(projectId: string): Promise<GisMetrics>;
  calculateBounds(submissions: Submission[]): MapBounds | null;
  getDirectionsUrl(latitude: number, longitude: number): string;
  getProviderConfig(): {
    provider: MapProvider;
    hasGoogleApiKey: boolean;
    googleMapsApiKey?: string;
    googleMapsMapId?: string;
    defaultCenter: [number, number];
    defaultZoom: number;
  };
}
```

### 3.2. Cấu hình Tile Layer
| Lớp bản đồ | Định danh | Nguồn cấp (Tile Server) | Ghi chú bản quyền |
|---|---|---|---|
| **Roadmap** | `roadmap` | `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png` | CARTO Voyager (Google Maps Style) |
| **Satellite** | `satellite` | `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}` | Esri World Imagery độ nét cao |
| **Hybrid** | `hybrid` | Lớp nền Esri Imagery + Lớp đè nhãn `https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/...` | Hỗn hợp Vệ tinh và Nhãn hành chính |
| **Terrain** | `terrain` | `https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png` | OpenTopoMap đường đồng mức & cao độ |

---

## 4. THUẬT TOÁN GOM CỤM SPATIAL CLUSTERING

Thuật toán gom cụm không phụ thuộc vào plugin bên ngoài để tránh các vấn đề xung đột phiên bản React 19:
1. **Lưới tọa độ co giãn theo Zoom:**
   $$\text{gridSize} = \frac{0.08}{1.8^{\text{zoom} - 10}}$$
2. **Ánh xạ ô lưới:**
   $$\text{gridX} = \lfloor \text{lat} / \text{gridSize} \rfloor, \quad \text{gridY} = \lfloor \text{lng} / \text{gridSize} \rfloor$$
3. **Tính trọng tâm cụm động:**
   $$\text{center}_{\text{new}} = \frac{\text{center}_{\text{old}} \cdot (N - 1) + \text{point}}{N}$$
4. **Tự động mở cụm khi `zoom >= 15`:** Ở cự ly gần dưới 200m, hệ thống luôn tách cụm thành các ghim đơn để người dùng xem từng hộ dân cụ thể.

---

## 5. HƯỚNG DẪN BÀN GIAO CHO CODEX (BACKEND INTEGRATION)

Khi đội ngũ Codex chuyển giao sang Backend Django:
1. **API Endpoint đề xuất:**
   - `GET /api/v1/projects/:id/gis/points/`: Trả về GeoJSON FeatureCollection hoặc mảng tọa độ kèm thông tin rút gọn để tối ưu hóa băng thông truyền tải.
   - `GET /api/v1/projects/:id/gis/metrics/`: Trả về số liệu tổng quan KPI (tổng điểm, có GPS, không GPS, phân theo trạng thái duyệt).
2. **PostGIS Query mẫu:**
   ```sql
   SELECT 
     id, submission_uuid, validation_status,
     ST_X(geom::geometry) AS longitude,
     ST_Y(geom::geometry) AS latitude,
     accuracy, data->>'household_head' AS household_head
   FROM survey_submissions
   WHERE project_id = :project_id AND geom IS NOT NULL;
   ```
3. **Chuyển đổi Adapter:** Chỉ cần tạo `RealMapService` hiện thực `IMapService` gọi API Django qua Axios, giữ nguyên 100% component giao diện `MapViewTab.tsx`.
