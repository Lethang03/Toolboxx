import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Lock, Mail, ShieldCheck, ArrowRight, UserCheck } from 'lucide-react';
import { Button } from '../../components/ui';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('admin@munashi.org');
  const [password, setPassword] = useState('password123');
  const [isLoading, setIsLoading] = useState(false);
  const [mfaModal, setMfaModal] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  const { login, verifyMfa } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      error('Vui lòng nhập đầy đủ email và mật khẩu');
      return;
    }

    setIsLoading(true);
    try {
      // If admin, simulate MFA prompt
      if (email.includes('admin')) {
        setMfaModal(true);
        setIsLoading(false);
        return;
      }
      await login(email, password);
      success('Đăng nhập thành công', `Chào mừng quay trở lại hệ thống`);
      navigate('/dashboard');
    } catch {
      error('Đăng nhập thất bại', 'Email hoặc mật khẩu không chính xác');
    } finally {
      setIsLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const valid = await verifyMfa(otpCode);
    if (valid) {
      await login(email, password);
      success('Xác thực MFA thành công', 'Đã cấp quyền truy cập hệ thống');
      setMfaModal(false);
      navigate('/dashboard');
    } else {
      error('Mã OTP không hợp lệ', 'Vui lòng kiểm tra lại mã 6 chữ số');
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-14 h-14 rounded-2xl bg-primary-600 mx-auto flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-primary-500/30">
          M
        </div>
        <h2 className="mt-4 text-2xl font-bold text-white tracking-tight">
          Munashi Toolbox
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Nền tảng Quản trị Khảo sát & Dữ liệu Chuẩn KoboToolbox / OpenRosa
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl rounded-2xl sm:px-10 border border-slate-100">
          {!mfaModal ? (
            <form className="space-y-4" onSubmit={handleLoginSubmit}>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Địa chỉ Email</label>
                <div className="mt-1 relative rounded-lg shadow-xs">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="block w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    placeholder="tenban@munashi.org"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700">Mật khẩu</label>
                  <Link to="/forgot-password" className="text-xs font-medium text-primary-600 hover:text-primary-500">
                    Quên mật khẩu?
                  </Link>
                </div>
                <div className="mt-1 relative rounded-lg shadow-xs">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="block w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              {/* Quick Fill Buttons for Testing */}
              <div className="pt-2">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">
                  Tài khoản kiểm thử nhanh (Demo Accounts):
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => { setEmail('admin@munashi.org'); setPassword('password123'); }}
                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium text-left truncate flex items-center gap-1.5 transition"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-primary-600 flex-shrink-0" />
                    Admin (có MFA)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setEmail('surveyor.gialai@munashi.org'); setPassword('password123'); }}
                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium text-left truncate flex items-center gap-1.5 transition"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    Điều tra viên
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  className="w-full"
                  isLoading={isLoading}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Đăng nhập hệ thống
                </Button>
              </div>
            </form>
          ) : (
            /* MFA Verification Modal Form */
            <form className="space-y-4" onSubmit={handleMfaSubmit}>
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center mx-auto mb-3">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Xác thực 2 yếu tố (TOTP)</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Nhập mã 6 chữ số từ ứng dụng Google Authenticator (Nhập <code className="bg-slate-100 px-1 py-0.5 rounded font-mono font-bold">123456</code> để thử nghiệm).
                </p>
              </div>

              <div>
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  required
                  autoFocus
                  placeholder="123456"
                  className="block w-full text-center tracking-widest text-2xl font-mono py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="w-1/2"
                  onClick={() => setMfaModal(false)}
                >
                  Quay lại
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  className="w-1/2"
                  isLoading={isLoading}
                >
                  Xác nhận
                </Button>
              </div>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-600">
              Chưa có tài khoản?{' '}
              <Link to="/register" className="font-semibold text-primary-600 hover:text-primary-500">
                Đăng ký tài khoản mới
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

