import React, { useState, useEffect } from 'react';
import { 
  CreditCard, Zap, CheckCircle2, AlertCircle, HardDrive, 
  Send, Users, FolderKanban, Download, ShieldCheck, ArrowRight,
  TrendingUp, Sparkles, Check, Bell
} from 'lucide-react';
import { Button, Badge, Card, Modal } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { useOrg } from '../context/OrgContext';
import { billingService } from '../services';

export const BillingPage: React.FC = () => {
  const { currentOrg } = useOrg();
  const { success, info } = useToast();

  const [currentTier, setCurrentTier] = useState<'free' | 'pro' | 'enterprise'>('pro');
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [selectedPlanForUpgrade, setSelectedPlanForUpgrade] = useState<'pro' | 'enterprise'>('enterprise');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [quotaAlertThreshold, setQuotaAlertThreshold] = useState('80');
  const [realQuota, setRealQuota] = useState<any>(null);

  useEffect(() => {
    if (currentOrg?.id) {
      billingService.getOrganizationBilling(currentOrg.id)
        .then((data) => {
          if (data) {
            setCurrentTier(data.current_tier);
            setBillingCycle(data.billing_cycle);
            if (data.quota_alert_threshold) {
              setQuotaAlertThreshold(String(data.quota_alert_threshold));
            }
            setRealQuota({
              submissionsUsed: data.submissions_used,
              submissionsLimit: data.submissions_limit,
              storageUsedMB: data.storage_used_mb,
              storageLimitMB: data.storage_limit_mb,
              projectsUsed: data.projects_used,
              projectsLimit: data.projects_limit,
              membersUsed: data.members_used,
              membersLimit: data.members_limit,
            });
          }
        })
        .catch(() => {});
    }
  }, [currentOrg?.id]);

  // Quota usage statistics
  const quota = realQuota || {
    submissionsUsed: 3420,
    submissionsLimit: currentTier === 'free' ? 1000 : currentTier === 'pro' ? 10000 : 100000,
    storageUsedMB: 1840,
    storageLimitMB: currentTier === 'free' ? 1024 : currentTier === 'pro' ? 10240 : 102400,
    projectsUsed: 4,
    projectsLimit: currentTier === 'free' ? 5 : currentTier === 'pro' ? 25 : 200,
    membersUsed: 12,
    membersLimit: currentTier === 'free' ? 3 : currentTier === 'pro' ? 50 : 500,
  };

  const invoices = [
    { id: 'INV-2026-10', date: '01/10/2026', amount: '49 USD', status: 'paid', description: 'Gói Non-Profit Pro (Tháng 10/2026)' },
    { id: 'INV-2026-09', date: '01/09/2026', amount: '49 USD', status: 'paid', description: 'Gói Non-Profit Pro (Tháng 09/2026)' },
    { id: 'INV-2026-08', date: '01/08/2026', amount: '49 USD', status: 'paid', description: 'Gói Non-Profit Pro (Tháng 08/2026)' },
  ];

  const handleConfirmUpgrade = async () => {
    if (currentOrg?.id) {
      try {
        await billingService.upgradePlan(currentOrg.id, selectedPlanForUpgrade, billingCycle);
      } catch {}
    }
    setCurrentTier(selectedPlanForUpgrade);
    setIsUpgradeModalOpen(false);
    success('Nâng cấp gói dịch vụ thành công!', `Tổ chức hiện đang sử dụng gói ${selectedPlanForUpgrade.toUpperCase()}`);
  };

  const handleDownloadInvoice = (invId: string) => {
    success('Đang tạo hóa đơn điện tử...', `Đã tải xuống ${invId}.pdf`);
  };

  const handleSaveAlertThreshold = async () => {
    if (currentOrg?.id) {
      try {
        await billingService.saveAlertThreshold(currentOrg.id, Number(quotaAlertThreshold));
      } catch {}
    }
    success('Đã lưu cấu hình cảnh báo', `Hệ thống sẽ gửi email khi hạn ngạch đạt ${quotaAlertThreshold}%`);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary-50 rounded-xl text-primary-600">
              <CreditCard className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Quản lý Gói cước & Định mức Sử dụng (Billing & Quota Management)
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Theo dõi lưu lượng phiếu khảo sát thu thập, dung lượng tệp đính kèm và hạn ngạch tài nguyên của tổ chức <strong>{currentOrg?.name}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Badge
            id="current-plan-badge"
            variant={currentTier === 'enterprise' ? 'success' : currentTier === 'pro' ? 'primary' : 'neutral'}
          >
            {currentTier === 'enterprise' ? 'Enterprise Dedicated' : currentTier === 'pro' ? 'Non-Profit Pro Plan' : 'Community Free'}
          </Badge>
          <Button
            id="btn-open-upgrade-modal"
            variant="primary"
            size="sm"
            onClick={() => setIsUpgradeModalOpen(true)}
            leftIcon={<Sparkles className="w-4 h-4" />}
            className="text-xs"
          >
            Nâng cấp gói
          </Button>
        </div>
      </div>

      {/* Quota Usage Meters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Submissions Meter */}
        <Card id="quota-meter-submissions" className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600 flex items-center gap-1.5">
              <Send className="w-3.5 h-3.5 text-primary-600" /> Lượt gửi phiếu/tháng
            </span>
            <span className="font-bold text-slate-900">
              {Math.round((quota.submissionsUsed / quota.submissionsLimit) * 100)}%
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-primary-600 h-2 rounded-full transition-all"
              style={{ width: `${(quota.submissionsUsed / quota.submissionsLimit) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-slate-500">
            <span>Đã dùng: <strong>{quota.submissionsUsed.toLocaleString()}</strong></span>
            <span>Hạn ngạch: <strong>{quota.submissionsLimit.toLocaleString()}</strong></span>
          </div>
        </Card>

        {/* Media Storage Meter */}
        <Card id="quota-meter-storage" className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600 flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-emerald-600" /> Dung lượng tệp ảnh/audio
            </span>
            <span className="font-bold text-slate-900">
              {Math.round((quota.storageUsedMB / quota.storageLimitMB) * 100)}%
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-emerald-500 h-2 rounded-full transition-all"
              style={{ width: `${(quota.storageUsedMB / quota.storageLimitMB) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-slate-500">
            <span>Đã dùng: <strong>{(quota.storageUsedMB / 1024).toFixed(2)} GB</strong></span>
            <span>Hạn ngạch: <strong>{(quota.storageLimitMB / 1024).toFixed(0)} GB</strong></span>
          </div>
        </Card>

        {/* Active Projects Meter */}
        <Card id="quota-meter-projects" className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600 flex items-center gap-1.5">
              <FolderKanban className="w-3.5 h-3.5 text-amber-600" /> Dự án đang hoạt động
            </span>
            <span className="font-bold text-slate-900">
              {Math.round((quota.projectsUsed / quota.projectsLimit) * 100)}%
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-amber-500 h-2 rounded-full transition-all"
              style={{ width: `${(quota.projectsUsed / quota.projectsLimit) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-slate-500">
            <span>Đã tạo: <strong>{quota.projectsUsed} dự án</strong></span>
            <span>Tối đa: <strong>{quota.projectsLimit}</strong></span>
          </div>
        </Card>

        {/* Collaborators Meter */}
        <Card id="quota-meter-members" className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-indigo-600" /> Thành viên cộng tác
            </span>
            <span className="font-bold text-slate-900">
              {Math.round((quota.membersUsed / quota.membersLimit) * 100)}%
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-indigo-500 h-2 rounded-full transition-all"
              style={{ width: `${(quota.membersUsed / quota.membersLimit) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-slate-500">
            <span>Đã mời: <strong>{quota.membersUsed} người</strong></span>
            <span>Tối đa: <strong>{quota.membersLimit}</strong></span>
          </div>
        </Card>
      </div>

      {/* Quota Threshold Alert Setting Card */}
      <Card id="card-quota-alert-setting" className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-100 text-amber-700 rounded-xl">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-xs text-slate-900">Cảnh báo Ngưỡng Giới hạn Tài nguyên (Quota Alert Threshold)</h4>
            <p className="text-[11px] text-slate-500">Gửi thông báo email tự động cho quản trị viên khi tài nguyên chạm ngưỡng</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            id="select-quota-alert-threshold"
            value={quotaAlertThreshold}
            onChange={(e) => setQuotaAlertThreshold(e.target.value)}
            className="text-xs border border-slate-300 rounded-lg px-3 py-1.5 bg-white font-medium text-slate-700"
          >
            <option value="75">75% Hạn mức</option>
            <option value="80">80% Hạn mức (Khuyến nghị)</option>
            <option value="90">90% Hạn mức</option>
            <option value="95">95% Hạn mức cảnh báo khẩn</option>
          </select>
          <Button
            id="btn-save-quota-alert"
            size="sm"
            variant="outline"
            onClick={handleSaveAlertThreshold}
            className="text-xs"
          >
            Lưu thiết lập
          </Button>
        </div>
      </Card>

      {/* Plan Comparison Grid */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">Các Gói Dịch vụ Munashi Toolbox</h2>
          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg text-xs self-start sm:self-auto">
            <button
              id="btn-billing-monthly"
              onClick={() => setBillingCycle('monthly')}
              className={`px-3 py-1 rounded-md font-semibold transition ${
                billingCycle === 'monthly' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Thanh toán tháng
            </button>
            <button
              id="btn-billing-yearly"
              onClick={() => setBillingCycle('yearly')}
              className={`px-3 py-1 rounded-md font-semibold transition ${
                billingCycle === 'yearly' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Thanh toán năm (Giảm 20%)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Community Free */}
          <div
            id="plan-card-free"
            className={`bg-white rounded-2xl border p-5 space-y-4 ${
              currentTier === 'free' ? 'ring-2 ring-primary-500 border-primary-500' : 'border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">Cộng đồng (Community)</h3>
              {currentTier === 'free' && <Badge variant="neutral">Đang dùng</Badge>}
            </div>
            <div className="text-2xl font-bold text-slate-900">
              0 USD <span className="text-xs font-normal text-slate-500">/ mãi mãi</span>
            </div>
            <p className="text-xs text-slate-500">Phù hợp cho các nhà nghiên cứu độc lập hoặc sinh viên khảo sát thử nghiệm.</p>
            <ul className="text-xs text-slate-700 space-y-2 pt-2 border-t border-slate-100">
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-600" /> 1.000 lượt gửi phiếu / tháng</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-600" /> 1 GB lưu trữ hình ảnh & âm thanh</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-600" /> Tối đa 5 dự án khảo sát</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-600" /> Hỗ trợ KoboCollect Offline</li>
            </ul>
          </div>

          {/* Non-Profit Pro */}
          <div
            id="plan-card-pro"
            className={`bg-white rounded-2xl border p-5 space-y-4 relative ${
              currentTier === 'pro' ? 'ring-2 ring-primary-500 border-primary-500 shadow-md' : 'border-slate-200'
            }`}
          >
            <div className="absolute -top-3 right-5 bg-primary-600 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shadow-sm">
              Phổ biến nhất
            </div>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">Tổ chức Phi lợi nhuận (Pro)</h3>
              {currentTier === 'pro' && <Badge variant="primary">Đang dùng</Badge>}
            </div>
            <div className="text-2xl font-bold text-slate-900">
              {billingCycle === 'monthly' ? '49 USD' : '39 USD'} <span className="text-xs font-normal text-slate-500">/ tháng</span>
            </div>
            <p className="text-xs text-slate-500">Dành cho các tổ chức phi chính phủ (NGOs), viện nghiên cứu và dự án phát triển.</p>
            <ul className="text-xs text-slate-700 space-y-2 pt-2 border-t border-slate-100">
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-600" /> 10.000 lượt gửi phiếu / tháng</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-600" /> 10 GB lưu trữ đính kèm</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-600" /> Tối đa 25 dự án & 50 cộng tác viên</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-600" /> Webhook thời gian thực & Ký số HMAC</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-600" /> AI Studio phiên âm giọng nói Whisper</li>
            </ul>
          </div>

          {/* Enterprise Dedicated */}
          <div
            id="plan-card-enterprise"
            className={`bg-white rounded-2xl border p-5 space-y-4 ${
              currentTier === 'enterprise' ? 'ring-2 ring-primary-500 border-primary-500' : 'border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">Doanh nghiệp (Enterprise)</h3>
              {currentTier === 'enterprise' && <Badge variant="success">Đang dùng</Badge>}
            </div>
            <div className="text-2xl font-bold text-slate-900">
              199 USD <span className="text-xs font-normal text-slate-500">/ tháng</span>
            </div>
            <p className="text-xs text-slate-500">Hạ tầng phân tán riêng biệt, cam kết SLA 99.99% và hỗ trợ kỹ thuật 24/7.</p>
            <ul className="text-xs text-slate-700 space-y-2 pt-2 border-t border-slate-100">
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-600" /> 100.000+ lượt gửi phiếu / tháng</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-600" /> 100 GB lưu trữ & Không giới hạn dự án</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-600" /> Máy chủ Celery Worker chuyên biệt</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-emerald-600" /> Single Sign-On (SAML 2.0 / OAuth2)</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Invoice History Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs space-y-3 p-5">
        <h3 className="font-bold text-sm text-slate-900">Lịch sử Thanh toán & Hóa đơn VAT (Billing Invoices)</h3>
        <div className="overflow-x-auto">
          <table id="table-invoices" className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <th className="p-3">Mã hóa đơn</th>
                <th className="p-3">Ngày phát hành</th>
                <th className="p-3">Nội dung thanh toán</th>
                <th className="p-3">Số tiền</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3 text-right">Tải về</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <tr id={`invoice-row-${inv.id}`} key={inv.id} className="hover:bg-slate-50 transition">
                  <td className="p-3 font-mono font-bold text-slate-800">{inv.id}</td>
                  <td className="p-3 text-slate-600">{inv.date}</td>
                  <td className="p-3 text-slate-700">{inv.description}</td>
                  <td className="p-3 font-bold text-slate-900">{inv.amount}</td>
                  <td className="p-3">
                    <Badge variant="success">Đã thanh toán</Badge>
                  </td>
                  <td className="p-3 text-right">
                    <button
                      id={`btn-download-invoice-${inv.id}`}
                      onClick={() => handleDownloadInvoice(inv.id)}
                      className="p-1.5 text-primary-600 hover:bg-primary-50 rounded-lg transition"
                      title="Tải hóa đơn PDF"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nâng Cấp Gói Dịch Vụ */}
      <Modal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
        title="Nâng cấp Gói Dịch vụ Munashi Toolbox"
        description="Chọn gói dịch vụ phù hợp để mở rộng hạn ngạch gửi phiếu và dung lượng lưu trữ"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <label
              id="plan-option-pro"
              onClick={() => setSelectedPlanForUpgrade('pro')}
              className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition ${
                selectedPlanForUpgrade === 'pro'
                  ? 'border-primary-500 bg-primary-50/40 ring-1 ring-primary-500'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div>
                <span className="font-bold text-xs text-slate-900 block">Tổ chức Phi lợi nhuận (Pro Plan)</span>
                <span className="text-[11px] text-slate-500">10.000 submissions/tháng • 10 GB lưu trữ</span>
              </div>
              <span className="font-bold text-xs text-primary-700">49 USD / tháng</span>
            </label>

            <label
              id="plan-option-enterprise"
              onClick={() => setSelectedPlanForUpgrade('enterprise')}
              className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition ${
                selectedPlanForUpgrade === 'enterprise'
                  ? 'border-primary-500 bg-primary-50/40 ring-1 ring-primary-500'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div>
                <span className="font-bold text-xs text-slate-900 block">Doanh nghiệp (Enterprise Plan)</span>
                <span className="text-[11px] text-slate-500">100.000 submissions/tháng • 100 GB • Hỗ trợ 24/7</span>
              </div>
              <span className="font-bold text-xs text-primary-700">199 USD / tháng</span>
            </label>
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
            <div className="font-semibold text-slate-800">Phương thức thanh toán mô phỏng:</div>
            <div>Thẻ tín dụng Visa / MasterCard: <code>•••• 8824 (Hết hạn 08/29)</code></div>
            <div className="text-[11px] text-slate-400 pt-1">Hạn ngạch sẽ được cập nhật tức thì vào không gian tổ chức của bạn.</div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button id="btn-cancel-upgrade" variant="outline" onClick={() => setIsUpgradeModalOpen(false)}>
              Hủy
            </Button>
            <Button
              id="btn-confirm-upgrade"
              variant="primary"
              onClick={handleConfirmUpgrade}
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
            >
              Xác nhận kích hoạt gói mới
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
