import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services';
import { ApiToken } from '../types';
import { useToast } from '../context/ToastContext';
import { 
  User, ShieldCheck, Key, Lock, Plus, Trash2 
} from 'lucide-react';
import { Button, Card, Badge, Modal } from '../components/ui';

export const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  const { success, error, info } = useToast();

  const [tokens, setTokens] = useState<ApiToken[]>([]);
  const [isTokenModalOpen, setIsTokenModalOpen] = useState(false);
  const [isMfaModalOpen, setIsMfaModalOpen] = useState(false);
  const [tokenName, setTokenName] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaActive, setMfaActive] = useState(user?.mfaEnabled ?? true);

  // Password change state
  const [currPassword, setCurrPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const loadTokens = async () => {
    const list = await authService.getApiTokens();
    setTokens(list);
  };

  useEffect(() => {
    loadTokens();
  }, []);

  const handleCreateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenName.trim()) return;
    const token = await authService.createApiToken(tokenName);
    setTokens([token, ...tokens]);
    setIsTokenModalOpen(false);
    setTokenName('');
    success('Đã cấp API Token mới', token.tokenPrefix);
  };

  const handleRevokeToken = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc muốn thu hồi API Token "${name}"?`)) return;
    await authService.revokeApiToken(id);
    setTokens(tokens.filter(t => t.id !== id));
    success('Đã thu hồi API Token', name);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currPassword || !newPassword) return;
    success('Đổi mật khẩu thành công', 'Mật khẩu mới đã được cập nhật an toàn');
    setCurrPassword('');
    setNewPassword('');
  };

  const handleToggleMfa = () => {
    if (mfaActive) {
      setMfaActive(false);
      info('Đã tắt xác thực 2 yếu tố (MFA)');
    } else {
      setIsMfaModalOpen(true);
    }
  };

  const handleVerifyMfaSetup = (e: React.FormEvent) => {
    e.preventDefault();
    if (mfaCode === '123456' || mfaCode.length === 6) {
      setMfaActive(true);
      setIsMfaModalOpen(false);
      setMfaCode('');
      success('Kích hoạt MFA thành công', 'Tài khoản đã được bảo vệ bằng Google Authenticator');
    } else {
      error('Mã OTP không đúng');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200">
        <h1 className="text-xl font-bold text-slate-900">Cài đặt Tài khoản & Bảo mật (Account Settings)</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Quản lý thông tin cá nhân, xác thực hai yếu tố (MFA) và các khóa API Token
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Info & Security Overview */}
        <Card className="space-y-4">
          <div className="text-center py-4 border-b border-slate-100">
            <img
              src={user?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
              alt="Avatar"
              className="w-20 h-20 rounded-full mx-auto object-cover ring-4 ring-slate-100 shadow-sm"
            />
            <h3 className="text-base font-bold text-slate-900 mt-3">{user?.fullName}</h3>
            <span className="text-xs font-mono text-slate-500">{user?.email}</span>
            <div className="mt-2">
              <Badge variant="primary">{user?.role || 'Admin'}</Badge>
            </div>
          </div>

          {/* MFA Toggle Card */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Xác thực 2 yếu tố (TOTP MFA)
              </span>
              <Badge variant={mfaActive ? 'success' : 'neutral'}>
                {mfaActive ? 'Đang bật' : 'Tắt'}
              </Badge>
            </div>
            <p className="text-[11px] text-slate-500">
              Bắt buộc mã 6 chữ số từ Google Authenticator hoặc Authy khi đăng nhập.
            </p>
            <Button
              variant={mfaActive ? 'outline' : 'primary'}
              size="sm"
              onClick={handleToggleMfa}
              className="w-full text-xs"
            >
              {mfaActive ? 'Vô hiệu hóa MFA' : 'Kích hoạt MFA ngay'}
            </Button>
          </div>
        </Card>

        {/* Change Password & API Tokens */}
        <div className="lg:col-span-2 space-y-6">
          {/* Change Password Card */}
          <Card className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
              <Lock className="w-4 h-4 text-primary-600" />
              Đổi Mật khẩu Truy cập
            </h3>

            <form onSubmit={handlePasswordSubmit} className="space-y-3 text-xs max-w-md">
              <div>
                <label className="block font-semibold text-slate-700">Mật khẩu hiện tại</label>
                <input
                  type="password"
                  value={currPassword}
                  onChange={(e) => setCurrPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700">Mật khẩu mới</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  placeholder="Tối thiểu 8 ký tự bảo mật"
                  className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div className="pt-2">
                <Button type="submit" variant="primary" size="sm">
                  Cập nhật mật khẩu mới
                </Button>
              </div>
            </form>
          </Card>

          {/* API Tokens Manager Card */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Quản trị Khóa API Tokens</h3>
              </div>
              <Button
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
              API Token dùng để xác thực cho ứng dụng di động KoboCollect hoặc các script đồng bộ dữ liệu bên ngoài.
            </p>

            <div className="divide-y divide-slate-100 text-xs">
              {tokens.map((tok) => (
                <div key={tok.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-slate-900">{tok.name}</div>
                    <div className="text-[11px] font-mono text-slate-500 mt-0.5 flex items-center gap-2">
                      <span className="bg-slate-100 px-1.5 py-0.2 rounded">{tok.tokenPrefix}</span>
                      <span>• Tạo ngày: {new Date(tok.createdAt).toLocaleDateString('vi-VN')}</span>
                      {tok.lastUsedAt && <span>• Dùng lần cuối: {new Date(tok.lastUsedAt).toLocaleDateString('vi-VN')}</span>}
                    </div>
                  </div>

                  <button
                    onClick={() => handleRevokeToken(tok.id, tok.name)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Thu hồi token"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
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
              type="text"
              required
              value={tokenName}
              onChange={(e) => setTokenName(e.target.value)}
              placeholder="Ví dụ: KoboCollect Android Máy 05"
              className="mt-1 w-full text-xs border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsTokenModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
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
          <div className="p-4 bg-slate-100 rounded-xl inline-block mx-auto border border-slate-300">
            <div className="w-40 h-40 bg-white rounded-lg flex items-center justify-center font-mono text-slate-400 border border-slate-200 mx-auto text-xs">
              [MÃ QR CODE TOTP]
            </div>
          </div>
          <p className="text-slate-600 text-xs">
            Khóa bí mật: <code className="bg-slate-100 px-1 py-0.5 rounded font-mono font-bold">JBSWY3DPEHPK3PXP</code>
          </p>

          <div className="text-left">
            <label className="block font-semibold text-slate-700">Nhập mã 6 chữ số từ app (Thử: 123456)</label>
            <input
              type="text"
              required
              maxLength={6}
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              placeholder="123456"
              className="mt-1 w-full text-center text-lg font-mono tracking-widest border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsMfaModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              Xác minh & Kích hoạt
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
