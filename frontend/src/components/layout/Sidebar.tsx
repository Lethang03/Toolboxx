import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, FolderKanban, Building2, History, 
  Settings, ShieldCheck, Database, FileSpreadsheet, 
  Cpu, ChevronDown, Library, CreditCard, X, Sparkles, Building
} from 'lucide-react';
import { useOrg } from '../../context/OrgContext';

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen = false, onCloseMobile }) => {
  const { organizations, currentOrg, setCurrentOrg, isLoading } = useOrg();

  const navItems = [
    { label: 'Bảng điều khiển', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Dự án khảo sát', to: '/projects', icon: FolderKanban },
    { label: 'Thư viện biểu mẫu', to: '/library', icon: Library },
    { label: 'Tổ chức & Thành viên', to: '/organizations', icon: Building2 },
    { label: 'Gói cước & Định mức', to: '/billing', icon: CreditCard },
    { label: 'Nhật ký Audit Log', to: '/audit', icon: History },
    { label: 'Cài đặt tài khoản', to: '/profile', icon: Settings },
    { label: 'Quản trị hệ thống', to: '/admin', icon: ShieldCheck },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-950/70 z-40 md:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-300 flex flex-col h-full border-r border-slate-800/80 flex-shrink-0 select-none transform transition-transform duration-300 ease-in-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-slate-800/80 bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 via-teal-500 to-emerald-600 flex items-center justify-center text-white font-black text-lg shadow-md shadow-teal-500/20 ring-1 ring-white/20">
              M
            </div>
            <div>
              <div className="font-extrabold text-white tracking-tight leading-none text-base">
                Munashi <span className="text-teal-400 font-semibold">Toolbox</span>
              </div>
              <div className="text-[10px] text-teal-300/80 font-medium tracking-wider uppercase mt-1 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                Enterprise SaaS
              </div>
            </div>
          </div>

          {/* Mobile Close Button */}
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="p-1 rounded-lg text-slate-400 hover:text-white md:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Organization Switcher */}
        <div className="p-3 border-b border-slate-800/80 bg-slate-950/20">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-1.5 flex items-center justify-between">
            <span>Tổ chức hoạt động</span>
            <Building className="w-3 h-3 text-slate-500" />
          </label>
          <div className="relative">
            {isLoading ? (
              <div className="w-full bg-slate-800/70 text-slate-400 text-xs rounded-xl px-3 py-2 border border-slate-700/60 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                <span className="truncate">Đang tải tổ chức...</span>
              </div>
            ) : organizations.length === 0 ? (
              <div className="w-full bg-slate-800/70 text-slate-400 text-xs rounded-xl px-3 py-2 border border-slate-700/60 truncate">
                Chưa có tổ chức nào
              </div>
            ) : (
              <>
                <select
                  id="active-org-select"
                  value={currentOrg?.id || ''}
                  onChange={(e) => {
                    const selected = organizations.find(o => String(o.id) === String(e.target.value));
                    if (selected) setCurrentOrg(selected);
                  }}
                  className="w-full bg-slate-800 hover:bg-slate-750 text-white text-xs rounded-xl px-3 py-2 appearance-none border border-slate-700/80 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 cursor-pointer pr-8 font-medium truncate transition shadow-xs"
                >
                  {organizations.map(org => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
              </>
            )}
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3 py-1.5">
            Quản trị & Khảo sát
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-teal-500/20 via-teal-500/10 to-transparent text-teal-300 font-semibold border-l-2 border-teal-400 pl-2.5 shadow-xs'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-800/80">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3 py-1">
              Dịch vụ tích hợp
            </div>
            <div className="px-3 py-1.5 text-xs text-slate-400 flex items-center justify-between">
              <span className="flex items-center gap-2 text-[11px]">
                <Cpu className="w-3.5 h-3.5 text-emerald-400" /> OpenRosa v1.0
              </span>
              <span className="text-[9px] bg-emerald-950/80 text-emerald-400 px-1.5 py-0.5 rounded-full border border-emerald-800/80 font-medium">Active</span>
            </div>
            <div className="px-3 py-1.5 text-xs text-slate-400 flex items-center justify-between">
              <span className="flex items-center gap-2 text-[11px]">
                <FileSpreadsheet className="w-3.5 h-3.5 text-teal-400" /> pyxform Engine
              </span>
              <span className="text-[9px] bg-teal-950/80 text-teal-400 px-1.5 py-0.5 rounded-full border border-teal-800/80 font-medium">v2.0</span>
            </div>
          </div>
        </nav>

        {/* Footer Info */}
        <div className="p-3 border-t border-slate-800/80 text-[11px] text-slate-400 bg-slate-950/30 flex items-center justify-between">
          <span className="font-medium">Munashi v1.0.0</span>
          <span className="text-emerald-400 flex items-center gap-1.5 text-[10px] font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            Ready
          </span>
        </div>
      </aside>
    </>
  );
};
