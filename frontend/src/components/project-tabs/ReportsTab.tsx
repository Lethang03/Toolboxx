import React, { useState, useEffect, useMemo } from 'react';
import { Project } from '../../types';
import { reportService } from '../../services';
import { useToast } from '../../context/ToastContext';
import { 
  BarChart3, PieChart, TrendingUp, Users, CheckCircle2, 
  Droplets, Sprout, Filter, Calendar, Printer, FileDown, Layers 
} from 'lucide-react';
import { Card, Button, Badge } from '../ui';

interface ReportsTabProps {
  project: Project;
}

export const ReportsTab: React.FC<ReportsTabProps> = ({ project }) => {
  const { success, info } = useToast();

  const [dateRange, setDateRange] = useState<'all' | '7d' | '30d' | 'quarter'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'submitted' | 'rejected'>('all');

  const [rawMetrics, setRawMetrics] = useState({
    totalSubmissions: 0,
    approvedCount: 0,
    rejectedCount: 0,
    pendingCount: 0,
    avgCompletionTimeMinutes: 12.4,
    activeCollectors: 3,
  });

  const [charts, setCharts] = useState({
    statusDistribution: [] as { name: string; value: number; color: string }[],
    timelineSubmissions: [] as { date: string; count: number }[],
    waterSources: [] as { name: string; count: number }[],
    cropDistribution: [] as { name: string; count: number }[],
  });

  useEffect(() => {
    reportService.getMetricsSummary(project.id).then(setRawMetrics);
    reportService.getChartData(project.id).then(setCharts);
  }, [project.id]);

  // Dynamic cross-filtering simulation based on date range and status filter
  const filteredMetrics = useMemo(() => {
    let multiplier = 1;
    if (dateRange === '7d') multiplier = 0.65;
    else if (dateRange === '30d') multiplier = 0.85;
    else if (dateRange === 'quarter') multiplier = 1.0;

    let total = Math.max(1, Math.round(rawMetrics.totalSubmissions * multiplier));
    let approved = Math.round(rawMetrics.approvedCount * multiplier);
    let pending = Math.round(rawMetrics.pendingCount * multiplier);
    let rejected = Math.round(rawMetrics.rejectedCount * multiplier);

    if (statusFilter === 'approved') {
      total = approved;
      pending = 0;
      rejected = 0;
    } else if (statusFilter === 'submitted') {
      total = pending;
      approved = 0;
      rejected = 0;
    } else if (statusFilter === 'rejected') {
      total = rejected;
      approved = 0;
      pending = 0;
    }

    return {
      totalSubmissions: total,
      approvedCount: approved,
      rejectedCount: rejected,
      pendingCount: pending,
      avgCompletionTimeMinutes: rawMetrics.avgCompletionTimeMinutes,
      activeCollectors: rawMetrics.activeCollectors,
    };
  }, [rawMetrics, dateRange, statusFilter]);

  const approvalRate = filteredMetrics.totalSubmissions > 0 
    ? Math.round((filteredMetrics.approvedCount / filteredMetrics.totalSubmissions) * 100) 
    : 0;

  const maxTimelineCount = Math.max(...charts.timelineSubmissions.map(d => d.count), 1);
  const maxCropCount = Math.max(...charts.cropDistribution.map(d => d.count), 1);

  const handlePrintReport = () => {
    success('Đang tạo bản in Báo cáo Tổng hợp...', `munashi_report_${project.slug}.pdf`);
  };

  return (
    <div className="space-y-6">
      {/* Top Filter & Actions Header */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold uppercase tracking-wider">
            <Filter className="w-3.5 h-3.5 text-primary-600" />
            <span>Bộ lọc Thống kê:</span>
          </div>

          {/* Date Range Selector */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <select
              id="report-date-filter"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as any)}
              className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="all">Toàn bộ thời gian</option>
              <option value="7d">7 ngày gần nhất</option>
              <option value="30d">30 ngày qua</option>
              <option value="quarter">Quý 4/2026</option>
            </select>
          </div>

          {/* Status Filter */}
          <select
            id="report-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary-500 font-medium text-slate-700"
          >
            <option value="all">Tất cả trạng thái thẩm định</option>
            <option value="approved">Chỉ phiếu Đã duyệt (Approved)</option>
            <option value="submitted">Phiếu Chờ thẩm định (Submitted)</option>
            <option value="rejected">Phiếu Bị từ chối (Rejected)</option>
          </select>
        </div>

        {/* Export / Print Report Button */}
        <div className="flex items-center gap-2">
          <Button
            id="btn-export-pdf-report"
            size="sm"
            variant="outline"
            onClick={handlePrintReport}
            leftIcon={<Printer className="w-3.5 h-3.5 text-slate-600" />}
            className="text-xs"
          >
            Xuất Báo Cáo PDF / In
          </Button>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Submissions Card */}
        <Card id="metric-total-submissions" className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center flex-shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Tổng số phiếu</div>
            <div className="text-xl font-bold text-slate-900 mt-0.5">{filteredMetrics.totalSubmissions}</div>
          </div>
        </Card>

        {/* Approval Rate Card */}
        <Card id="metric-approval-rate" className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Tỷ lệ Phê duyệt</div>
            <div className="text-xl font-bold text-slate-900 mt-0.5">{approvalRate}%</div>
          </div>
        </Card>

        {/* Avg Completion Time Card */}
        <Card id="metric-avg-time" className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Thời gian trung bình</div>
            <div className="text-xl font-bold text-slate-900 mt-0.5">
              {filteredMetrics.avgCompletionTimeMinutes} <span className="text-[10px] font-normal text-slate-500">phút/phiếu</span>
            </div>
          </div>
        </Card>

        {/* Active Collectors Card */}
        <Card id="metric-active-collectors" className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Điều tra viên</div>
            <div className="text-xl font-bold text-slate-900 mt-0.5">{filteredMetrics.activeCollectors} người</div>
          </div>
        </Card>

        {/* Pending Submissions Card */}
        <Card id="metric-pending-count" className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Chờ thẩm định</div>
            <div className="text-xl font-bold text-slate-900 mt-0.5">{filteredMetrics.pendingCount} phiếu</div>
          </div>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Tiến độ thu thập theo ngày (Timeline Bar Chart) */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Tiến độ Thu thập Theo Ngày (Timeline)
              </h3>
            </div>
            <span className="text-[11px] text-slate-500">7 ngày gần nhất</span>
          </div>

          <div className="h-56 flex items-end justify-between gap-3 pt-6 px-2">
            {charts.timelineSubmissions.map((item, idx) => {
              const heightPercent = Math.round((item.count / maxTimelineCount) * 100);
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <div className="text-[10px] font-bold text-slate-700 opacity-0 group-hover:opacity-100 transition">
                    {item.count}
                  </div>
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className="w-full bg-primary-500 hover:bg-primary-600 rounded-t-lg transition-all duration-300 min-h-[12px] shadow-xs"
                  />
                  <div className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
                    {item.date}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Chart 2: Cơ cấu trạng thái thẩm định (Status Distribution) */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <PieChart className="w-4 h-4 text-emerald-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Phân bổ Trạng thái Thẩm định
              </h3>
            </div>
            <span className="text-[11px] text-slate-500">Toàn bộ phiếu</span>
          </div>

          <div className="space-y-3 pt-2">
            {charts.statusDistribution.map((st, i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: st.color }}></span>
                    {st.name}
                  </span>
                  <span className="font-bold text-slate-900">{st.value} phiếu</span>
                </div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${filteredMetrics.totalSubmissions > 0 ? (st.value / filteredMetrics.totalSubmissions) * 100 : 0}%`,
                      backgroundColor: st.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Chart 3: Phân bổ cây trồng chính */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Sprout className="w-4 h-4 text-emerald-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Cơ cấu Cây trồng Nông nghiệp
              </h3>
            </div>
            <span className="text-[11px] text-slate-500">Số hộ canh tác</span>
          </div>

          <div className="space-y-3 pt-2">
            {charts.cropDistribution.map((crop, i) => {
              const pct = Math.round((crop.count / maxCropCount) * 100);
              return (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{crop.name}</span>
                    <span className="font-bold text-slate-900">{crop.count} hộ</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Chart 4: Nguồn nước sinh hoạt */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Droplets className="w-4 h-4 text-sky-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Nguồn Nước Sinh hoạt Chính
              </h3>
            </div>
            <span className="text-[11px] text-slate-500">Số hộ sử dụng</span>
          </div>

          <div className="space-y-3 pt-2">
            {charts.waterSources.map((ws, i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700">{ws.name}</span>
                  <span className="font-bold text-slate-900">{ws.count} hộ</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-sky-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${(ws.count / 30) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
