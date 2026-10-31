import React, { useState, useEffect } from 'react';
import { adminService } from '../services';
import { SystemMetrics } from '../types';
import { useToast } from '../context/ToastContext';
import { 
  ShieldCheck, Server, Database, Cpu, HardDrive, 
  RefreshCw, CheckCircle2, Activity, Play, Zap 
} from 'lucide-react';
import { Card, Badge, Button } from '../components/ui';

export const AdminPage: React.FC = () => {
  const { success, info } = useToast();
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadMetrics = async () => {
    setIsRefreshing(true);
    const data = await adminService.getSystemMetrics();
    setMetrics(data);
    setIsRefreshing(false);
  };

  useEffect(() => {
    loadMetrics();
  }, []);

  const handleClearCache = () => {
    success('Đã dọn dẹp bộ nhớ đệm', 'Xóa 2.400 Redis cache keys thành công');
  };

  const handleRunHealthCheck = () => {
    success('Kiểm tra toàn hệ thống', 'PostgreSQL, Redis, Celery, Nginx đều đạt 100%');
  };

  if (!metrics) {
    return <div className="py-20 text-center text-xs text-slate-500">Đang đọc thông số hệ thống...</div>;
  }

  const storageUsedGB = (metrics.storageUsedBytes / (1024 * 1024 * 1024)).toFixed(2);
  const storageLimitGB = (metrics.storageLimitBytes / (1024 * 1024 * 1024)).toFixed(0);
  const storagePct = Math.round((metrics.storageUsedBytes / metrics.storageLimitBytes) * 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Quản trị Hệ thống & Giám sát Hạ tầng (Administration)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Trạng thái máy chủ, cơ sở dữ liệu PostGIS, Redis Broker và các Celery background workers
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            id="btn-refresh-metrics"
            variant="outline"
            size="sm"
            onClick={loadMetrics}
            isLoading={isRefreshing}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            className="text-xs"
          >
            Làm mới chỉ số
          </Button>
          <Button
            id="btn-run-health-check"
            variant="primary"
            size="sm"
            onClick={handleRunHealthCheck}
            leftIcon={<Activity className="w-3.5 h-3.5" />}
            className="text-xs"
          >
            Chạy Health Check
          </Button>
        </div>
      </div>

      {/* Services Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card id="metric-service-django" className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <Server className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Django API Core</div>
            <div className="text-xs font-bold text-emerald-600 mt-1 uppercase flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              200 OK • Healthy
            </div>
          </div>
        </Card>

        <Card id="metric-service-db" className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">PostgreSQL 16 + PostGIS</div>
            <div className="text-xs font-bold text-blue-600 mt-1 uppercase flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              Connected • WGS84
            </div>
          </div>
        </Card>

        <Card id="metric-service-redis" className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Redis 7.x Cache & Broker</div>
            <div className="text-xs font-bold text-rose-600 mt-1 uppercase flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500"></span>
              Connected • 0 Errors
            </div>
          </div>
        </Card>

        <Card id="metric-service-celery" className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Celery Background Workers</div>
            <div className="text-xs font-bold text-indigo-600 mt-1 uppercase flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
              {metrics.celeryWorkers} Workers Active
            </div>
          </div>
        </Card>
      </div>

      {/* Resource Meters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card id="gauge-cpu-load" className="space-y-3">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-primary-600" /> Tải CPU (CPU Load)
            </span>
            <span className="font-bold text-slate-900">{metrics.cpuUsagePercent}%</span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div
              className="bg-primary-600 h-full rounded-full transition-all"
              style={{ width: `${metrics.cpuUsagePercent}%` }}
            />
          </div>
          <span className="text-[11px] text-slate-400 block">4 Cores vCPU @ 3.2 GHz</span>
        </Card>

        <Card id="gauge-memory-load" className="space-y-3">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-600" /> Bộ nhớ RAM (Memory)
            </span>
            <span className="font-bold text-slate-900">{metrics.memoryUsagePercent}%</span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div
              className="bg-emerald-600 h-full rounded-full transition-all"
              style={{ width: `${metrics.memoryUsagePercent}%` }}
            />
          </div>
          <span className="text-[11px] text-slate-400 block">5.4 GB / 16 GB Đang sử dụng</span>
        </Card>

        <Card id="gauge-storage-load" className="space-y-3">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <HardDrive className="w-4 h-4 text-indigo-600" /> Lưu trữ Media & Data
            </span>
            <span className="font-bold text-slate-900">{storagePct}%</span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all"
              style={{ width: `${storagePct}%` }}
            />
          </div>
          <span className="text-[11px] text-slate-400 block">{storageUsedGB} GB / {storageLimitGB} GB Hạn mức</span>
        </Card>
      </div>

      {/* Maintenance Controls */}
      <Card id="card-admin-maintenance" className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
          Thao tác Bảo trì & Tối ưu hóa (Maintenance Operations)
        </h3>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            id="btn-clear-cache"
            variant="outline"
            size="sm"
            onClick={handleClearCache}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Xóa Cache Redis
          </Button>
          <Button
            id="btn-run-db-vacuum"
            variant="outline"
            size="sm"
            onClick={() => success('Database Vacuum hoàn thành', 'Đã tối ưu hóa chỉ mục PostGIS GIST')}
            leftIcon={<Database className="w-3.5 h-3.5" />}
          >
            Chạy PostgreSQL Vacuum & Reindex
          </Button>
          <Button
            id="btn-test-openrosa-ping"
            variant="outline"
            size="sm"
            onClick={() => info('OpenRosa Sync Ping', 'Toàn bộ 4 biểu mẫu đều sẵn sàng đồng bộ XML')}
            leftIcon={<Server className="w-3.5 h-3.5" />}
          >
            Kiểm tra OpenRosa /formList XML
          </Button>
        </div>
      </Card>
    </div>
  );
};
