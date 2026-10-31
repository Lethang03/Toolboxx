# FRONTEND ARCHITECTURE & STATE MANAGEMENT — MUNASHI TOOLBOX

**Mục tiêu:** Kiến trúc kỹ thuật của tầng giao diện người dùng Munashi Toolbox.  

---

## 1. NỀN TẢNG CÔNG NGHỆ (TECH STACK)
- **Framework:** React 18 (Hooks, Suspense, Concurrent Mode).
- **Build Tool:** Vite (ESBuild siêu nhanh, Hot Module Replacement).
- **Styling:** Tailwind CSS 3.x (Utility-first, responsive grid, dark/light theme support).
- **Icons:** `lucide-react`.
- **Data Fetching & Caching:** `tanstack/react-query` v5 (Tự động cache, refetch khi focus, invalidate query khi mutation thành công).
- **HTTP Client:** `axios` với Interceptors xử lý JWT Bearer token và tự động làm mới token qua Refresh Token.
- **Client-Side Storage:** `idb-keyval` (IndexedDB bọc Promise) phục vụ lưu trữ offline biểu mẫu và submissions chưa gửi.
- **Form & Validation:** `react-hook-form` kết hợp `zod` schema validator.
- **Charts & Maps:** `recharts` / `chart.js` cho thống kê báo cáo; `leaflet` & `react-leaflet` cho hiển thị bản đồ tọa độ GPS.

---

## 2. QUẢN LÝ TRẠNG THÁI (STATE MANAGEMENT ARCHITECTURE)
1. **Server State (Dữ liệu từ máy chủ):**
   - Quản lý 100% bằng React Query keys chuẩn hóa:
     - `['projects', orgId]`
     - `['project', projectId]`
     - `['form', formId]`
     - `['submissions', projectId, { page, filter, search }]`
     - `['reports', projectId]`
2. **Client State (Trạng thái giao diện cục bộ):**
   - Sử dụng React Context và Zustand cho các trạng thái toàn cục:
     - `AuthContext`: Quản lý phiên đăng nhập của người dùng (`user`, `tokens`, `isAuthenticated`).
     - `ThemeContext`: Chế độ hiển thị sáng/tối.
     - `FormBuilderStore`: Trạng thái canvas của Form Builder (câu hỏi đang chọn, undo/redo history, draft saving status).
3. **Offline Sync Store:**
   - Hàng đợi lưu trữ các submission chưa gửi trong `IndexedDB`:
     ```typescript
     interface OfflineSubmission {
       id: string;
       formId: string;
       timestamp: number;
       payload: Record<string, any>;
       attachments: Array<{ name: string; blob: Blob }>;
       status: 'pending' | 'syncing' | 'failed';
     }
     ```

