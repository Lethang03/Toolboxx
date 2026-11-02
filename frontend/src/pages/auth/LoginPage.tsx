import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { 
  Lock, Mail, ShieldCheck, ArrowRight, 
  Globe, Eye, EyeOff 
} from 'lucide-react';
import { Button } from '../../components/ui';
import { ssoService } from '../../services';
import loginBg from '../../assets/images/Munashi_Login_Background.png';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [mfaModal, setMfaModal] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [ssoModal, setSsoModal] = useState(false);
  const [ssoDomain, setSsoDomain] = useState('munashi.org');
  const [isSsoLoading, setIsSsoLoading] = useState(false);

  const { login } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();

  const handleSsoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSsoLoading(true);
    try {
      const res = await ssoService.initiateSso(ssoDomain);
      if (res.authorization_url) {
        const cbRes = await ssoService.callbackSso({
          state: res.state,
          code: 'auth-code-mock',
          mock_claims: {
            iss: 'https://idp.munashi.org',
            email: `enterprise.analyst@${ssoDomain}`,
            name: 'Enterprise SSO Analyst',
            nonce: res.nonce,
            exp: Math.floor(Date.now() / 1000) + 3600
          }
        });
        if (cbRes.token) {
          localStorage.setItem('auth_token', cbRes.token);
          success('Đăng nhập SSO thành công!', `Chào mừng ${cbRes.user?.full_name || 'thành viên tổ chức'}`);
          navigate('/dashboard');
        }
      }
    } catch (err: any) {
      error('Lỗi SSO', err?.response?.data?.detail || 'Không thể khởi tạo đăng nhập SSO cho tên miền này');
    } finally {
      setIsSsoLoading(false);
      setSsoModal(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      error('Vui lòng nhập đầy đủ email và mật khẩu');
      return;
    }

    setIsLoading(true);
    try {
      await login(email, password);
      success('Đăng nhập thành công', 'Chào mừng quay trở lại hệ thống');
      navigate('/dashboard');
    } catch (err: any) {
      if (err?.mfa_required || err?.data?.mfa_required) {
        setMfaModal(true);
        return;
      }
      error('Đăng nhập thất bại', 'Email hoặc mật khẩu không chính xác');
    } finally {
      setIsLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode) return;
    setIsLoading(true);
    try {
      await login(email, password, otpCode);
      success('Xác thực MFA thành công', 'Đã cấp quyền truy cập hệ thống');
      setMfaModal(false);
      navigate('/dashboard');
    } catch {
      error('Mã OTP không hợp lệ', 'Vui lòng kiểm tra lại mã 6 chữ số');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className="min-h-screen w-full relative flex items-center justify-center p-4 sm:p-6 lg:p-8 overflow-x-hidden bg-slate-950 font-sans"
      style={{
        backgroundImage: `url(${loginBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* Soft dark atmospheric overlay to showcase the cave photo while ensuring high contrast */}
      <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[1px]" />

      {/* Main Login Card - The Sole Focus */}
      <div className="relative z-10 w-full max-w-[440px]">
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 shadow-2xl border border-white/60">
          
          {/* Brand header above form */}
          <div className="flex items-center gap-3 pb-5 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white text-xl font-black shadow-md shadow-teal-500/30">
              M
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 leading-none">
                Munashi <span className="text-teal-600">Toolbox</span>
              </h1>
              <p className="text-[11px] text-slate-500 font-medium tracking-wide uppercase mt-0.5">
                Nền tảng Quản lý & Khảo sát Dữ liệu
              </p>
            </div>
          </div>

          {!mfaModal ? (
            <form className="space-y-4 pt-4" onSubmit={handleLoginSubmit}>
              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight">
                  Đăng nhập
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Nhập thông tin tài khoản để tiếp tục làm việc
                </p>
              </div>

              <div className="space-y-3.5 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Địa chỉ Email
                  </label>
                  <div className="relative rounded-xl shadow-xs">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Mail className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      id="input-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="block w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition"
                      placeholder="tenban@munashi.org"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Mật khẩu
                    </label>
                    <Link 
                      to="/forgot-password" 
                      className="text-xs font-medium text-teal-600 hover:text-teal-700 hover:underline transition"
                    >
                      Quên mật khẩu?
                    </Link>
                  </div>
                  <div className="relative rounded-xl shadow-xs">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Lock className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      id="input-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="block w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50/70 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                      title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 border-slate-300"
                    />
                    <span className="text-xs text-slate-600">Ghi nhớ đăng nhập</span>
                  </label>
                </div>
              </div>

              <div className="pt-2 space-y-2.5">
                <Button
                  id="btn-login-submit"
                  type="submit"
                  variant="primary"
                  className="w-full py-2.5 font-semibold text-sm shadow-md"
                  isLoading={isLoading}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Đăng nhập
                </Button>

                <div className="relative my-3">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200" />
                  </div>
                  <div className="relative flex justify-center text-[11px]">
                    <span className="bg-white px-3 text-slate-400 font-medium">Hoặc</span>
                  </div>
                </div>

                <Button
                  id="btn-sso-login"
                  type="button"
                  variant="outline"
                  className="w-full text-xs font-semibold text-slate-700 hover:text-teal-700 hover:border-teal-300 py-2 rounded-xl"
                  leftIcon={<Globe className="w-4 h-4 text-teal-600" />}
                  onClick={() => setSsoModal(true)}
                >
                  Đăng nhập qua SSO Doanh nghiệp
                </Button>
              </div>
            </form>
          ) : (
            /* MFA Verification Modal Form */
            <form className="space-y-4 pt-4" onSubmit={handleMfaSubmit}>
              <div className="text-center">
                <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-3 shadow-sm border border-teal-100">
                  <ShieldCheck className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Xác thực 2 yếu tố (TOTP)</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Nhập mã 6 chữ số từ ứng dụng xác thực trên điện thoại của bạn.
                </p>
              </div>

              <div className="py-2">
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  required
                  autoFocus
                  placeholder="••••••"
                  className="block w-full text-center tracking-widest text-3xl font-mono py-3 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                />
              </div>

              <div className="flex gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  className="w-1/2 rounded-xl"
                  onClick={() => setMfaModal(false)}
                >
                  Quay lại
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  className="w-1/2 rounded-xl"
                  isLoading={isLoading}
                >
                  Xác nhận
                </Button>
              </div>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500">
              Chưa có tài khoản?{' '}
              <Link to="/register" className="font-semibold text-teal-600 hover:text-teal-700 hover:underline">
                Đăng ký tài khoản mới
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Enterprise SSO Modal */}
      {ssoModal && (
        <div id="modal-sso-login" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3.5">
              <div className="p-2.5 bg-teal-50 rounded-xl text-teal-600">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Đăng nhập Doanh nghiệp (SSO / OIDC)</h3>
                <p className="text-xs text-slate-500">Nhập tên miền email tổ chức để chuyển hướng IdP</p>
              </div>
            </div>

            <form onSubmit={handleSsoSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tên miền Tổ chức (Domain)</label>
                <input
                  id="input-sso-domain"
                  type="text"
                  value={ssoDomain}
                  onChange={(e) => setSsoDomain(e.target.value)}
                  placeholder="munashi.org"
                  className="w-full text-xs font-mono border border-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setSsoModal(false)}>
                  Hủy bỏ
                </Button>
                <Button id="btn-submit-sso-redirect" type="submit" variant="primary" size="sm" isLoading={isSsoLoading}>
                  Tiếp tục với SSO
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
