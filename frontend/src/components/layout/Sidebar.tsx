import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, FolderKanban, Building2, History, 
  Settings, ShieldCheck, Database, FileSpreadsheet, 
  Cpu, ExternalLink, ChevronDown 
} from 'lucide-react';
import { useOrg } from '../../context/OrgContext';

export const Sidebar: React.FC = () => {
  const { organizations, currentOrg, setCurrentOrg } = useOrg();

  const navItems = [
    { label: 'Bảng điều khiển', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Dự án khảo sát', to: '/projects', icon: FolderKanban },
    { label: 'Tổ chức & Thành viên', to: '/organizations', icon: Building2 },
    { label: 'Nhật ký Audit Log', to: '/audit', icon: History },
    { label: 'Cài đặt tài khoản', to: '/profile', icon: Settings },
    { label: 'Quản trị hệ thống', to: '/admin', icon: ShieldCheck },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col min-h-screen border-r border-slate-800 flex-shrink-0 select-none">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
        <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-primary-500/30">
          M
        </div>
        <div>
          <div className="font-bold text-white tracking-tight leading-none text-base">Munashi Toolbox</div>
          <div className="text-[10px] text-primary-400 font-medium tracking-wider uppercase mt-1">Enterprise Survey</div>
        </div>
      </div>

      {/* Organization Switcher */}
      <div className="p-3 border-b border-slate-800/80">
        <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-2 mb-1 block">
          Tổ chức hoạt động
        </label>
        <div className="relative">
          <select
            value={currentOrg?.id || ''}
            onChange={(e) => {
              const selected = organizations.find(o => o.id === e.target.value);
              if (selected) setCurrentOrg(selected);
            }}
            className="w-full bg-slate-800 text-white text-xs rounded-lg px-3 py-2 appearance-none border border-slate-700 focus:outline-none focus:border-primary-500 cursor-pointer pr-8 font-medium truncate"
          >
            {organizations.map(org => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider px-3 py-1.5">
          Quản trị & Khảo sát
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary-600 text-white shadow-sm shadow-primary-600/30 font-semibold'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
                }`
              }
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}

        <div className="pt-4 mt-4 border-t border-slate-800">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider px-3 py-1.5">
            Dịch vụ tích hợp
          </div>
          <div className="px-3 py-2 text-xs text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" /> OpenRosa v1.0
            </span>
            <span className="text-[10px] bg-emerald-950 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-800">Active</span>
          </div>
          <div className="px-3 py-2 text-xs text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <FileSpreadsheet className="w-3.5 h-3.5 text-blue-400" /> pyxform Engine
            </span>
            <span className="text-[10px] bg-blue-950 text-blue-400 px-1.5 py-0.5 rounded border border-blue-800">v2.0</span>
          </div>
        </div>
      </nav>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-800 text-xs text-slate-500 flex items-center justify-between">
        <span>Munashi v1.0.0</span>
        <span className="text-emerald-400 flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          Ready
        </span>
      </div>
    </aside>
  );
};
