import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { 
  Lock, Mail, ShieldCheck, ArrowRight, UserCheck, 
  Globe, Eye, EyeOff, Sparkles, MapPin, Database, 
  Layers, CheckCircle2, Shield 
} from 'lucide-react';
import { Button } from '../../components/ui';
import { ssoService } from '../../services';
import loginBg from '../../assets/images/Munashi_Login_Background.png';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('admin@munashi.org');
  const [password, setPassword] = useState('password123');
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
      success('Đăng nhập thành công', `Chào mừng quay trở lại hệ thống`);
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
      className="min-h-screen w-full relative flex items-center justify-center p-4 sm:p-8 lg:p-12 overflow-x-hidden bg-slate-950 font-sans"
      style={{
        backgroundImage: `url(${loginBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* Premium Navy / Teal Atmospheric Overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/92 via-slate-950/80 to-teal-950/85 backdrop-blur-[2px]" />

      <div className="relative z-10 w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
        
        {/* Left Hero Area */}
        <div className="lg:col-span-7 text-white space-y-6 sm:space-y-8 py-4 sm:py-8">
          {/* Brand Pill */}
          <div className="inline-flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 shadow-glass-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-semibold tracking-wider text-emerald-300 uppercase">
              Munashi Enterprise SaaS
            </span>
          </div>

          {/* Brand Header */}
          <div className="space-y-3">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-400 via-teal-500 to-emerald-600 flex items-center justify-center text-white text-2xl font-black shadow-lg shadow-teal-500/40 ring-2 ring-white/30">
                M
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
                  Munashi <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-emerald-300 to-teal-200">Toolbox</span>
                </h1>
                <p className="text-xs text-teal-200/80 font-medium tracking-wide uppercase">
                  Nền tảng Thu thập & Quản lý Dữ liệu Chuẩn KoboToolbox / OpenRosa
                </p>
              </div>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight text-white drop-shadow-sm">
              Thu thập dữ liệu.<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-teal-200 to-emerald-300">
                Kết nối cộng đồng.
              </span><br />
              Kiến tạo tác động.
            </h2>

            <p className="text-sm sm:text-base text-slate-300 max-w-xl font-normal leading-relaxed pt-1">
              Giải pháp toàn diện cho khảo sát thực địa thông minh: thiết kế biểu mẫu XLSForm, định vị GPS vệ tinh, lưu trữ phân tích PostGIS và tự động hóa xử lý dữ liệu với Celery.
            </p>
          </div>

          {/* Feature Badges / Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 max-w-xl">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 hover:border-teal-400/30 transition">
              <div className="w-9 h-9 rounded-lg bg-teal-500/20 text-teal-300 flex items-center justify-center flex-shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold text-white">Form Builder XLSForm</div>
                <div className="text-[11px] text-slate-400">Trực quan & tương thích 100%</div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 hover:border-teal-400/30 transition">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center flex-shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold text-white">Giám sát GPS & PostGIS</div>
                <div className="text-[11px] text-slate-400">Định vị thực địa & bản đồ lớp</div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 hover:border-teal-400/30 transition">
              <div className="w-9 h-9 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center flex-shrink-0">
                <Database className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold text-white">Tác vụ nền Celery & Redis</div>
                <div className="text-[11px] text-slate-400">Xuất file Excel/GeoJSON tức thì</div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 hover:border-teal-400/30 transition">
              <div className="w-9 h-9 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center flex-shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold text-white">Bảo mật SSO / MFA TOTP</div>
                <div className="text-[11px] text-slate-400">Tiêu chuẩn cấp Doanh nghiệp</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Glassmorphism Panel */}
        <div className="lg:col-span-5 w-full">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 shadow-2xl border border-white/60 relative">
            
            {!mfaModal ? (
              <form className="space-y-4" onSubmit={handleLoginSubmit}>
                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    Chào mừng trở lại
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Đăng nhập để tiếp tục làm việc với <span className="font-semibold text-teal-700">Munashi Toolbox</span>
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

                {/* Quick Fill Buttons for Testing (Dev only) */}
                {import.meta.env.DEV && (
                  <div className="pt-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                      Tài khoản kiểm thử nhanh:
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => { setEmail('admin@munashi.org'); setPassword('password123'); }}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium text-left truncate flex items-center gap-1.5 transition border border-slate-200/60"
                      >
                        <UserCheck className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                        Admin (có MFA)
                      </button>
                      <button
                        type="button"
                        onClick={() => { setEmail('surveyor.gialai@munashi.org'); setPassword('password123'); }}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium text-left truncate flex items-center gap-1.5 transition border border-slate-200/60"
                      >
                        <UserCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        Điều tra viên
                      </button>
                    </div>
                  </div>
                )}

                <div className="pt-2 space-y-2.5">
                  <Button
                    id="btn-login-submit"
                    type="submit"
                    variant="primary"
                    className="w-full py-2.5 font-semibold text-sm shadow-md"
                    isLoading={isLoading}
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                  >
                    Đăng nhập hệ thống
                  </Button>

                  <div className="relative my-3">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200" />
                    </div>
                    <div className="relative flex justify-center text-[11px]">
                      <span className="bg-white px-3 text-slate-400 font-medium">Hoặc tiếp tục với</span>
                    </div>
                  </div>

                  <Button
                    id="btn-sso-login"
                    type="button"
                    variant="outline"
                    className="w-full text-xs font-semibold text-slate-700 hover:text-indigo-600 hover:border-indigo-300 py-2.5 rounded-xl"
                    leftIcon={<Globe className="w-4 h-4 text-indigo-600" />}
                    onClick={() => setSsoModal(true)}
                  >
                    Đăng nhập qua SSO Doanh nghiệp
                  </Button>
                </div>
              </form>
            ) : (
              /* MFA Verification Modal Form */
              <form className="space-y-4" onSubmit={handleMfaSubmit}>
                <div className="text-center">
                  <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-3 shadow-sm border border-teal-100">
                    <ShieldCheck className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">Xác thực 2 yếu tố (TOTP)</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                    Nhập mã 6 chữ số từ ứng dụng Google Authenticator trên điện thoại của bạn.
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

      </div>

      {/* Enterprise SSO Modal */}
      {ssoModal && (
        <div id="modal-sso-login" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3.5">
              <div className="p-2.5 bg-indigo-50 rounded-xl text-indigo-600">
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

