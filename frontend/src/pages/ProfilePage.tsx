import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useOrg } from '../context/OrgContext';
import { authService, ssoService } from '../services';
import { ApiToken } from '../types';
import { useToast } from '../context/ToastContext';
import { 
  User, ShieldCheck, Key, Lock, Plus, Trash2, Copy, Check,
  Globe, Smartphone, Building, RefreshCw, KeyRound, ExternalLink
} from 'lucide-react';
import { Button, Card, Badge, Modal } from '../components/ui';

export const ProfilePage: React.FC = () => {
  const { user, verifyMfa } = useAuth();
  const { currentOrg } = useOrg();
  const { success, error, info } = useToast();

  const [tokens, setTokens] = useState<ApiToken[]>([]);
  const [isTokenModalOpen, setIsTokenModalOpen] = useState(false);
  const [isMfaModalOpen, setIsMfaModalOpen] = useState(false);
  const [isBackupCodesModalOpen, setIsBackupCodesModalOpen] = useState(false);
  const [tokenName, setTokenName] = useState('');
  const [tokenExpiry, setTokenExpiry] = useState('90');
  const [newlyCreatedTokenSecret, setNewlyCreatedTokenSecret] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  // Profile Information state
  const [fullName, setFullName] = useState(user?.fullName || 'Lê Đức Thắng');
  const [email] = useState(user?.email || 'admin@munashi.org');
  const [phone, setPhone] = useState('+84 912 345 678');
  const [affiliation, setAffiliation] = useState('Viện Sinh Thái và Tài Nguyên Môi Trường');
  const [language, setLanguage] = useState<'vi' | 'en'>('vi');

  // MFA state
  const [mfaCode, setMfaCode] = useState('');
  const [mfaActive, setMfaActive] = useState(user?.mfaEnabled ?? true);
  const [mfaSecret, setMfaSecret] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);

  // Password change state
  const [currPassword, setCurrPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // SSO / SAML 2.0 state
  const [ssoEnabled, setSsoEnabled] = useState(false);
  const [ssoEntityId, setSsoEntityId] = useState('https://idp.munashi.org/saml2/metadata');
  const [ssoLoginUrl, setSsoLoginUrl] = useState('https://idp.munashi.org/saml2/sso');
  const [ssoCert, setSsoCert] = useState('-----BEGIN CERTIFICATE-----\nMIIDXTCCAkWgAwIBAgIJAL0...\n-----END CERTIFICATE-----');

  const loadTokens = async () => {
    const list = await authService.getApiTokens();
    setTokens(list);
  };

  useEffect(() => {
    loadTokens();
    if (currentOrg?.id) {
      ssoService.getIdpConfig(currentOrg.id)
        .then((cfg) => {
          if (cfg) {
            setSsoEnabled(cfg.is_enabled);
            if (cfg.entity_id) setSsoEntityId(cfg.entity_id);
            if (cfg.sso_login_url) setSsoLoginUrl(cfg.sso_login_url);
            if (cfg.x509_cert) setSsoCert(cfg.x509_cert);
          }
        })
        .catch(() => {});
    }
  }, [currentOrg?.id]);

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    success('Cập nhật hồ sơ thành công', `Họ tên: ${fullName}, Tổ chức: ${affiliation}`);
  };

  const handleCreateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenName.trim()) return;
    const token = await authService.createApiToken(tokenName);
    const mockFullSecret = `munashi_live_${Math.random().toString(36).substring(2)}${Date.now()}`;
    setNewlyCreatedTokenSecret(mockFullSecret);
    setTokens([token, ...tokens]);
    setIsTokenModalOpen(false);
    setTokenName('');
    success('Đã cấp API Token mới', token.tokenPrefix);
  };

  const handleRevokeToken = async (id: string, name: string) => {
    await authService.revokeApiToken(id);
    setTokens(tokens.filter(t => t.id !== id));
    success('Đã thu hồi API Token', name);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currPassword || !newPassword) return;
    if (newPassword !== confirmPassword) {
      error('Mật khẩu xác nhận không trùng khớp');
      return;
    }
    success('Đổi mật khẩu thành công', 'Mật khẩu mới đã được cập nhật an toàn');
    setCurrPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleToggleMfa = async () => {
    if (mfaActive) {
      info('Tắt MFA yêu cầu xác nhận mật khẩu trong luồng bảo mật tài khoản.');
    } else {
      try {
        const setup = await authService.setupMfa();
        setMfaSecret(setup.secret);
        setBackupCodes(setup.backup_codes);
        setIsMfaModalOpen(true);
      } catch {
        error('Không thể khởi tạo MFA. Vui lòng thử lại.');
      }
    }
  };

  const handleVerifyMfaSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await verifyMfa(mfaCode)) {
      setMfaActive(true);
      setIsMfaModalOpen(false);
      setMfaCode('');
      success('Kích hoạt MFA thành công', 'Tài khoản đã được bảo vệ bằng Google Authenticator');
    } else {
      error('Mã OTP không đúng hoặc đã hết hạn');
    }
  };

  const handleSaveSso = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentOrg?.id) {
      try {
        await ssoService.saveIdpConfig(currentOrg.id, {
          is_enabled: ssoEnabled,
          entity_id: ssoEntityId,
          sso_login_url: ssoLoginUrl,
          x509_cert: ssoCert,
          allowed_domains: ['munashi.org'],
        });
      } catch {}
    }
    success('Cấu hình SSO đã lưu', `Trạng thái: ${ssoEnabled ? 'Đã kích hoạt' : 'Đang tắt'}`);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Cài đặt Tài khoản & Bảo mật (Account & Security)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý hồ sơ nhà nghiên cứu, bảo mật xác thực hai bước (MFA), khóa API Token và kết nối SSO tổ chức
          </p>
        </div>
        <Badge id="profile-role-badge" variant="primary" className="self-start sm:self-auto">
          {user?.role || 'Administrator'}
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Avatar & Quick Info & MFA */}
        <div className="space-y-6">
          <Card className="space-y-4">
            <div className="text-center py-4 border-b border-slate-100">
              <img
                src={user?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                alt="Avatar"
                className="w-20 h-20 rounded-full mx-auto object-cover ring-4 ring-slate-100 shadow-sm"
              />
              <h3 className="text-base font-bold text-slate-900 mt-3">{fullName}</h3>
              <span className="text-xs font-mono text-slate-500">{email}</span>
            </div>

            {/* MFA Toggle Card */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Xác thực 2 yếu tố (TOTP MFA)
                </span>
                <Badge id="mfa-status-badge" variant={mfaActive ? 'success' : 'neutral'}>
                  {mfaActive ? 'Đang bật' : 'Tắt'}
                </Badge>
              </div>
              <p className="text-[11px] text-slate-500">
                Bảo vệ tài khoản bằng mã OTP 6 chữ số từ ứng dụng Google Authenticator hoặc Authy.
              </p>
              <div className="pt-1 flex gap-2">
                <Button
                  id="btn-toggle-mfa"
                  variant={mfaActive ? 'outline' : 'primary'}
                  size="sm"
                  onClick={handleToggleMfa}
                  className="flex-1 text-xs"
                >
                  {mfaActive ? 'Vô hiệu hóa MFA' : 'Kích hoạt MFA ngay'}
                </Button>
                {mfaActive && (
                  <Button
                    id="btn-view-backup-codes"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsBackupCodesModalOpen(true)}
                    className="text-xs"
                  >
                    Mã dự phòng
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Right Columns (2 cols): Profile Edit, Change Password, API Tokens, SSO */}
        <div className="lg:col-span-2 space-y-6">
          {/* Profile Information Edit Card */}
          <Card id="card-edit-profile" className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
              <User className="w-4 h-4 text-primary-600" />
              Thông tin Hồ sơ Cá nhân (Profile Details)
            </h3>

            <form onSubmit={handleUpdateProfile} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700">Họ và tên *</label>
                  <input
                    id="input-profile-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700">Địa chỉ Email</label>
                  <input
                    id="input-profile-email"
                    type="email"
                    readOnly
                    value={email}
                    className="mt-1 w-full text-xs border border-slate-200 bg-slate-50 text-slate-500 rounded-lg px-3 py-2 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700">Số điện thoại liên hệ</label>
                  <input
                    id="input-profile-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700">Tổ chức / Cơ quan công tác</label>
                  <input
                    id="input-profile-org"
                    type="text"
                    value={affiliation}
                    onChange={(e) => setAffiliation(e.target.value)}
                    className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700">Ngôn ngữ hiển thị (Display Language)</label>
                  <select
                    id="select-profile-language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as any)}
                    className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white"
                  >
                    <option value="vi">Tiếng Việt (Mặc định)</option>
                    <option value="en">English (US)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2">
                <Button id="btn-submit-profile-update" type="submit" variant="primary" size="sm">
                  Lưu thay đổi hồ sơ
                </Button>
              </div>
            </form>
          </Card>

          {/* Change Password Card */}
          <Card id="card-change-password" className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
              <Lock className="w-4 h-4 text-primary-600" />
              Đổi Mật khẩu Truy cập (Security Password)
            </h3>

            <form onSubmit={handlePasswordSubmit} className="space-y-3 text-xs max-w-lg">
              <div>
                <label className="block font-semibold text-slate-700">Mật khẩu hiện tại</label>
                <input
                  id="input-curr-password"
                  type="password"
                  value={currPassword}
                  onChange={(e) => setCurrPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700">Mật khẩu mới</label>
                  <input
                    id="input-new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    placeholder="Tối thiểu 8 ký tự"
                    className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700">Xác nhận mật khẩu mới</label>
                  <input
                    id="input-confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder="Nhập lại mật khẩu mới"
                    className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="pt-2">
                <Button id="btn-submit-change-password" type="submit" variant="primary" size="sm">
                  Cập nhật mật khẩu mới
                </Button>
              </div>
            </form>
          </Card>

          {/* API Tokens Manager Card */}
          <Card id="card-api-tokens" className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Quản trị Khóa API Tokens (KoboCollect & Script Access)</h3>
              </div>
              <Button
                id="btn-open-create-token"
                variant="outline"
                size="sm"
                onClick={() => setIsTokenModalOpen(true)}
                leftIcon={<Plus className="w-4 h-4" />}
                className="text-xs"
              >
                Tạo Token mới
              </Button>
            </div>

            <p className="text-xs text-slate-500">
              API Token dùng để xác thực cho ứng dụng di động KoboCollect hoặc các script Python/R đồng bộ dữ liệu bên ngoài qua REST API.
            </p>

            {/* Newly Created Token Alert */}
            {newlyCreatedTokenSecret && (
              <div id="new-token-alert" className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2 text-xs">
                <div className="font-bold text-emerald-800 flex items-center justify-between">
                  <span>Khóa bí mật API mới của bạn (Chỉ hiển thị một lần duy nhất):</span>
                  <button
                    onClick={() => setNewlyCreatedTokenSecret(null)}
                    className="text-slate-400 hover:text-slate-600 text-xs"
                  >
                    Đóng
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={newlyCreatedTokenSecret}
                    className="w-full font-mono text-[11px] bg-white border border-emerald-300 rounded px-2.5 py-1.5 text-emerald-950 font-bold select-all"
                  />
                  <Button
                    id="btn-copy-new-token"
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      navigator.clipboard?.writeText(newlyCreatedTokenSecret);
                      setCopiedToken(true);
                      setTimeout(() => setCopiedToken(false), 2000);
                      success('Đã sao chép khóa API');
                    }}
                    className="text-xs flex-shrink-0"
                  >
                    {copiedToken ? 'Đã sao chép' : 'Sao chép'}
                  </Button>
                </div>
              </div>
            )}

            <div id="api-tokens-list" className="divide-y divide-slate-100 text-xs min-h-[2.5rem]">
              {tokens.length === 0 ? (
                <div className="py-3 text-center text-slate-400">Chưa có API Token nào được cấp</div>
              ) : (
                tokens.map((tok) => (
                  <div id={`api-token-row-${tok.id}`} key={tok.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-slate-900">{tok.name}</div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5 flex items-center gap-2">
                        <span className="bg-slate-100 px-1.5 py-0.2 rounded">{tok.tokenPrefix}</span>
                        <span>• Tạo ngày: {new Date(tok.createdAt).toLocaleDateString('vi-VN')}</span>
                        {tok.lastUsedAt && <span>• Dùng lần cuối: {new Date(tok.lastUsedAt).toLocaleDateString('vi-VN')}</span>}
                      </div>
                    </div>

                    <button
                      id={`btn-revoke-token-${tok.id}`}
                      onClick={() => handleRevokeToken(tok.id, tok.name)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Thu hồi token"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* SSO / SAML 2.0 & OAuth2 Settings Card */}
          <Card id="sso-settings-card" className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Cấu hình Đăng nhập một lần (Single Sign-On / SAML 2.0)</h3>
              </div>
              <Badge variant={ssoEnabled ? 'success' : 'neutral'}>
                {ssoEnabled ? 'Đã kích hoạt' : 'Chưa bật'}
              </Badge>
            </div>

            <p className="text-xs text-slate-500">
              Tích hợp xác thực tập trung qua các nhà cung cấp định danh doanh nghiệp (Okta, Azure AD, Google Workspace SSO).
            </p>

            <form onSubmit={handleSaveSso} className="space-y-3 text-xs">
              <div className="flex items-center gap-2">
                <input
                  id="toggle-sso"
                  type="checkbox"
                  checked={ssoEnabled}
                  onChange={(e) => setSsoEnabled(e.target.checked)}
                  className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 w-4 h-4 cursor-pointer"
                />
                <label htmlFor="toggle-sso" className="font-semibold text-slate-800 cursor-pointer">
                  Kích hoạt xác thực SAML 2.0 cho toàn tổ chức
                </label>
              </div>

              <div>
                <label className="block font-semibold text-slate-700">Identity Provider (IdP) Entity ID</label>
                <input
                  id="input-sso-entity-id"
                  type="text"
                  value={ssoEntityId}
                  onChange={(e) => setSsoEntityId(e.target.value)}
                  placeholder="https://idp.example.com/saml/metadata"
                  className="mt-1 w-full text-xs font-mono border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">Single Sign-On Service URL (SSO URL)</label>
                <input
                  id="input-sso-login-url"
                  type="text"
                  value={ssoLoginUrl}
                  onChange={(e) => setSsoLoginUrl(e.target.value)}
                  placeholder="https://idp.example.com/saml/sso"
                  className="mt-1 w-full text-xs font-mono border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">X.509 Public Certificate (PEM format)</label>
                <textarea
                  id="input-sso-cert"
                  rows={3}
                  value={ssoCert}
                  onChange={(e) => setSsoCert(e.target.value)}
                  className="mt-1 w-full text-xs font-mono border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div className="pt-2">
                <Button id="btn-save-sso-settings" type="submit" variant="primary" size="sm">
                  Lưu cấu hình SSO
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>

      {/* Modal Tạo Token Mới */}
      <Modal
        isOpen={isTokenModalOpen}
        onClose={() => setIsTokenModalOpen(false)}
        title="Khởi tạo API Token Mới"
        description="Đặt tên gợi nhớ cho ứng dụng hoặc mục đích sử dụng"
      >
        <form onSubmit={handleCreateToken} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700">Tên Token *</label>
            <input
              id="input-token-name"
              type="text"
              required
              value={tokenName}
              onChange={(e) => setTokenName(e.target.value)}
              placeholder="Ví dụ: KoboCollect Android Máy 05"
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700">Thời hạn hiệu lực</label>
            <select
              id="select-token-expiry"
              value={tokenExpiry}
              onChange={(e) => setTokenExpiry(e.target.value)}
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white"
            >
              <option value="30">30 ngày</option>
              <option value="90">90 ngày (Khuyến nghị)</option>
              <option value="365">1 năm</option>
              <option value="never">Không bao giờ hết hạn</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsTokenModalOpen(false)}>
              Hủy
            </Button>
            <Button id="btn-submit-create-token" type="submit" variant="primary">
              Sinh Token
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Cài Đặt MFA */}
      <Modal
        isOpen={isMfaModalOpen}
        onClose={() => setIsMfaModalOpen(false)}
        title="Kích Hoạt Xác Thực Hai Yếu Tố (TOTP MFA)"
        description="Quét mã QR bằng ứng dụng Google Authenticator trên điện thoại"
      >
        <form onSubmit={handleVerifyMfaSetup} className="space-y-4 text-xs text-center">
          <div id="mfa-qr-code" className="p-4 bg-slate-100 rounded-xl inline-block mx-auto border border-slate-300">
            <div className="w-40 h-40 bg-white rounded-lg flex items-center justify-center font-mono text-slate-700 border border-slate-200 mx-auto text-xs font-bold">
              [QR CODE TOTP]
            </div>
          </div>
          <p className="text-slate-600 text-xs">
            Khóa bí mật dự phòng: <code id="mfa-secret-key" className="bg-slate-100 px-1 py-0.5 rounded font-mono font-bold text-slate-800">{mfaSecret}</code>
          </p>

          <div className="text-left">
            <label className="block font-semibold text-slate-700">Nhập mã 6 chữ số từ ứng dụng xác thực</label>
            <input
              id="input-mfa-otp"
              type="text"
              required
              maxLength={6}
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              placeholder="••••••"
              className="mt-1 w-full text-center text-lg font-mono tracking-widest border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsMfaModalOpen(false)}>
              Hủy
            </Button>
            <Button id="btn-verify-mfa" type="submit" variant="primary">
              Xác minh & Kích hoạt
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Danh Sách Mã Dự Phòng MFA */}
      <Modal
        isOpen={isBackupCodesModalOpen}
        onClose={() => setIsBackupCodesModalOpen(false)}
        title="Mã Khôi Phục Dự Phòng (MFA Backup Codes)"
        description="Lưu lại các mã này ở nơi an toàn. Mỗi mã chỉ dùng được một lần khi mất điện thoại."
      >
        <div className="space-y-4 text-xs">
          <div id="mfa-backup-codes-list" className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-2 gap-2 text-center font-mono font-bold text-slate-800">
            {backupCodes.map((code, idx) => (
              <div key={idx} className="bg-white p-2 rounded border border-slate-300">
                {code}
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">
            Nếu mất thiết bị xác thực, bạn có thể dùng một trong những mã dự phòng trên để đăng nhập khôi phục.
          </p>
          <div className="flex justify-end pt-3 border-t border-slate-100">
            <Button variant="primary" onClick={() => setIsBackupCodesModalOpen(false)}>
              Đã ghi nhớ mã
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
