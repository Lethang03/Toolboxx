import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authService } from '../../services';
import { useToast } from '../../context/ToastContext';
import { Lock, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Button } from '../../components/ui';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || 'demo-reset-token-2026';
  const navigate = useNavigate();
  const { success, error } = useToast();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      error('Mật khẩu quá ngắn', 'Mật khẩu phải chứa ít nhất 8 ký tự.');
      return;
    }
    if (password !== confirmPassword) {
      error('Mật khẩu không khớp', 'Mật khẩu xác nhận phải trùng khớp với mật khẩu mới.');
      return;
    }

    setIsLoading(true);
    try {
      await authService.resetPassword(token, password);
      setIsLoading(false);
      setIsDone(true);
      success('Đặt lại mật khẩu thành công', 'Bạn có thể đăng nhập bằng mật khẩu mới.');
    } catch {
      setIsLoading(false);
      error('Lỗi đặt lại mật khẩu', 'Token không hợp lệ hoặc đã hết hạn.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-14 h-14 rounded-2xl bg-primary-600 mx-auto flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-primary-500/30">
          M
        </div>
        <h2 className="mt-4 text-2xl font-bold text-white tracking-tight">
          Thiết lập Mật khẩu Mới
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Nhập mật khẩu an toàn mới cho tài khoản Munashi Toolbox
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl rounded-2xl sm:px-10 border border-slate-100">
          {!isDone ? (
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary-600 flex-shrink-0" />
                <span>Mã xác thực token: <code className="font-mono text-slate-800 font-bold">{token.substring(0, 16)}...</code></span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Mật khẩu mới</label>
                <div className="mt-1 relative rounded-lg shadow-xs">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="block w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <span className="text-[11px] text-slate-400 mt-1 block">Tối thiểu 8 ký tự, gồm chữ và số</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Xác nhận mật khẩu mới</label>
                <div className="mt-1 relative rounded-lg shadow-xs">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="block w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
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
                  Xác nhận đổi mật khẩu
                </Button>
              </div>
            </form>
          ) : (
            <div className="text-center space-y-4 py-2">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Mật khẩu đã được thay đổi thành công!</h3>
              <p className="text-xs text-slate-500">
                Bạn đã có thể sử dụng mật khẩu mới này để đăng nhập vào hệ thống Munashi Toolbox.
              </p>
              <Button
                variant="primary"
                onClick={() => navigate('/login')}
                className="w-full"
              >
                Chuyển đến trang Đăng nhập
              </Button>
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 text-center">
            <Link to="/login" className="text-xs font-semibold text-primary-600 hover:text-primary-500">
              &larr; Quay lại trang Đăng nhập
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

