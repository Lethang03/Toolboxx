import React, { useState, useEffect } from 'react';
import { Project, WebhookConfig, WebhookDelivery } from '../../types';
import { webhookService } from '../../services';
import { useToast } from '../../context/ToastContext';
import { 
  Webhook, Plus, Play, ShieldAlert, CheckCircle2, 
  XCircle, Clock, Trash2, Key, History, AlertTriangle, Code 
} from 'lucide-react';
import { Button, Card, Badge, Modal, Drawer } from '../ui';

interface WebhooksTabProps {
  project: Project;
}

export const WebhooksTab: React.FC<WebhooksTabProps> = ({ project }) => {
  const { success, error, info } = useToast();
  const [webhooks, setWebhooks] = useState<WebhookConfig[]>([]);
  const [deliveries, setDeliveries] = useState<WebhookDelivery[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isLogDrawerOpen, setIsLogDrawerOpen] = useState(false);
  const [selectedDeliveryPayload, setSelectedDeliveryPayload] = useState<WebhookDelivery | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  // New webhook state
  const [whName, setWhName] = useState('');
  const [whUrl, setWhUrl] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<string[]>(['submission.created']);

  const loadWebhooks = async () => {
    const list = await webhookService.getWebhooks(project.id);
    setWebhooks(list);
    const dels = await webhookService.getDeliveries();
    setDeliveries(dels);
  };

  useEffect(() => {
    loadWebhooks();
  }, [project.id]);

  const handleAddWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whName || !whUrl) return;

    // SSRF simple check simulation
    if (whUrl.includes('127.0.0.1') || whUrl.includes('localhost') || whUrl.includes('192.168.') || whUrl.includes('10.0.')) {
      error('Bảo vệ SSRF kích hoạt', 'Không được phép trỏ Webhook tới địa chỉ IP mạng nội bộ máy chủ');
      return;
    }

    const created = await webhookService.createWebhook(project.id, whName, whUrl, selectedEvents);
    setWebhooks([...webhooks, created]);
    setIsAddModalOpen(false);
    setWhName('');
    setWhUrl('');
    success('Đã lưu cấu hình Webhook', created.name);
  };

  const handleTestWebhook = async (whId: string) => {
    setIsTesting(true);
    const result = await webhookService.testWebhook(whId);
    setIsTesting(false);
    setDeliveries([result, ...deliveries]);
    if (result.status === 'success') {
      success('Kiểm thử Webhook thành công', `Mã phản hồi HTTP: ${result.responseCode} (${result.durationMs}ms)`);
    } else {
      error('Gửi kiểm thử thất bại', result.error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">Dịch vụ Tích hợp & Webhooks (REST Services)</h3>
          <p className="text-slate-500 mt-0.5">
            Tự động đẩy dữ liệu JSON ra hệ thống bên ngoài khi có cuộc khảo sát mới hoặc khi được phê duyệt
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            id="btn-open-webhook-logs"
            variant="outline"
            size="sm"
            onClick={() => setIsLogDrawerOpen(true)}
            leftIcon={<History className="w-4 h-4" />}
          >
            Nhật ký Gửi ({deliveries.length})
          </Button>
          <Button
            id="btn-open-create-webhook"
            variant="primary"
            size="sm"
            onClick={() => setIsAddModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Thêm Webhook mới
          </Button>
        </div>
      </div>

      {/* SSRF Protection Notice */}
      <div id="banner-ssrf-guard" className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900 flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
        <span>
          <strong>Lớp chắn SSRFGuard hoạt động:</strong> Mọi yêu cầu Webhook đều được kiểm tra DNS và IP đích, chặn đứng các dải IP nội bộ và loopback.
        </span>
      </div>

      {/* Webhooks Cards */}
      <div id="webhooks-list" className="space-y-3">
        {webhooks.map((wh) => (
          <Card id={`webhook-card-${wh.id}`} key={wh.id} className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary-50 rounded-lg text-primary-600">
                  <Webhook className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{wh.name}</h4>
                  <span className="text-xs font-mono text-slate-500 break-all">{wh.targetUrl}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  id={`btn-test-webhook-${wh.id}`}
                  variant="outline"
                  size="sm"
                  onClick={() => handleTestWebhook(wh.id)}
                  isLoading={isTesting}
                  leftIcon={<Play className="w-3.5 h-3.5 text-emerald-600" />}
                  className="text-xs"
                >
                  Gửi kiểm thử
                </Button>
                <Badge variant={wh.isActive ? 'success' : 'neutral'}>
                  {wh.isActive ? 'Đang chạy' : 'Tạm dừng'}
                </Badge>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
              <div id={`webhook-secret-${wh.id}`} className="flex items-center gap-1.5 font-mono">
                <Key className="w-3.5 h-3.5 text-slate-400" />
                <span>Mã ký số: {wh.secretToken.substring(0, 16)}...</span>
              </div>
              <div className="flex items-center gap-2">
                <span>Sự kiện:</span>
                {wh.events.map((ev) => (
                  <Badge key={ev} variant="info">{ev}</Badge>
                ))}
              </div>
            </div>
          </Card>
        ))}

        {webhooks.length === 0 && (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
            Chưa có cấu hình Webhook nào. Bấm nút "Thêm Webhook mới" để kết nối hệ thống bên ngoài.
          </div>
        )}
      </div>

      {/* Modal Thêm Webhook */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Đăng Ký Webhook Đích Mới"
        description="Dữ liệu khảo sát sẽ được gửi dạng POST JSON kèm chữ ký HMAC-SHA256"
      >
        <form onSubmit={handleAddWebhook} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700">Tên kết nối *</label>
            <input
              id="input-webhook-name"
              type="text"
              required
              value={whName}
              onChange={(e) => setWhName(e.target.value)}
              placeholder="Ví dụ: Cổng tích hợp Dữ liệu Sở Y Tế"
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700">URL Endpoint nhận dữ liệu *</label>
            <input
              id="input-webhook-url"
              type="url"
              required
              value={whUrl}
              onChange={(e) => setWhUrl(e.target.value)}
              placeholder="https://api.yourdomain.com/webhook"
              className="mt-1 w-full text-xs font-mono border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700">Các sự kiện kích hoạt</label>
            <div className="mt-2 space-y-1.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  id="chk-event-submission-created"
                  type="checkbox"
                  checked={selectedEvents.includes('submission.created')}
                  onChange={(e) => {
                    setSelectedEvents(e.target.checked ? [...selectedEvents, 'submission.created'] : selectedEvents.filter(x => x !== 'submission.created'));
                  }}
                  className="rounded border-slate-300 text-primary-600"
                />
                <span>submission.created (Khi có phiếu mới được gửi lên)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  id="chk-event-submission-validated"
                  type="checkbox"
                  checked={selectedEvents.includes('submission.validated')}
                  onChange={(e) => {
                    setSelectedEvents(e.target.checked ? [...selectedEvents, 'submission.validated'] : selectedEvents.filter(x => x !== 'submission.validated'));
                  }}
                  className="rounded border-slate-300 text-primary-600"
                />
                <span>submission.validated (Khi người quản lý phê duyệt/từ chối phiếu)</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Hủy
            </Button>
            <Button id="btn-submit-create-webhook" type="submit" variant="primary">
              Lưu cấu hình
            </Button>
          </div>
        </form>
      </Modal>

      {/* Drawer Xem Lịch Sử Gửi */}
      <Drawer
        id="drawer-webhook-logs"
        isOpen={isLogDrawerOpen}
        onClose={() => setIsLogDrawerOpen(false)}
        title="Lịch Sử Gửi Gói Tin Webhook (Delivery Logs)"
        width="xl"
      >
        <div className="space-y-3 text-xs">
          {deliveries.map((del) => (
            <div id={`webhook-delivery-${del.id}`} key={del.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono font-semibold text-slate-800">{del.eventType}</span>
                <Badge variant={del.status === 'success' ? 'success' : 'danger'}>
                  HTTP {del.responseCode}
                </Badge>
              </div>
              <div className="text-[11px] text-slate-400 flex items-center justify-between">
                <span>Thời gian: {del.durationMs}ms</span>
                <span>{new Date(del.deliveredAt).toLocaleString('vi-VN')}</span>
              </div>
              {del.error && <p className="text-[11px] text-rose-600 font-mono mt-1">{del.error}</p>}
            </div>
          ))}
        </div>
      </Drawer>
    </div>
  );
};
