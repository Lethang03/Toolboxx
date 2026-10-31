import React, { useState, useEffect } from 'react';
import { Project } from '../../types';
import { reportService } from '../../services';
import { BarChart3, PieChart, TrendingUp, Users, CheckCircle2, Droplets, Sprout } from 'lucide-react';
import { Card } from '../ui';

interface ReportsTabProps {
  project: Project;
}

export const ReportsTab: React.FC<ReportsTabProps> = ({ project }) => {
  const [metrics, setMetrics] = useState({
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
    reportService.getMetricsSummary(project.id).then(setMetrics);
    reportService.getChartData(project.id).then(setCharts);
  }, [project.id]);

  const approvalRate = metrics.totalSubmissions > 0 
    ? Math.round((metrics.approvedCount / metrics.totalSubmissions) * 100) 
    : 0;

  const maxTimelineCount = Math.max(...charts.timelineSubmissions.map(d => d.count), 1);
  const maxCropCount = Math.max(...charts.cropDistribution.map(d => d.count), 1);

  return (
    <div className="space-y-6">
      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Tỷ lệ Phê duyệt</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{approvalRate}%</div>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Thời gian trung bình</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{metrics.avgCompletionTimeMinutes} <span className="text-xs font-normal text-slate-500">phút/phiếu</span></div>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Điều tra viên hoạt động</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{metrics.activeCollectors}</div>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Phiếu chờ thẩm định</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{metrics.pendingCount}</div>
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
                      width: `${metrics.totalSubmissions > 0 ? (st.value / metrics.totalSubmissions) * 100 : 0}%`,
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

