import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  SearchCheck,
  GitCompareArrows,
  ShieldCheck,
  PackageCheck,
  Bell,
  Settings,
  ShieldAlert,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TraceBackLogo } from './Logo';
import { DetectiveChat } from './DetectiveChat';
import { apiRequest } from '../lib/api';
import type { NotificationRecord } from '../../../shared/types';

export function DashboardLayout() {
  const { user, demoMode, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    apiRequest<{ notifications: NotificationRecord[] }>('/notifications')
      .then((res) => setUnreadCount(res.notifications.filter((n) => !n.read).length))
      .catch(() => {});
  }, []);

  const navItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/dashboard/report-lost', label: 'Report Lost Item', icon: PlusCircle },
    { to: '/dashboard/report-found', label: 'Report Found Item', icon: SearchCheck },
    { to: '/dashboard/reports', label: 'My Reports', icon: PackageCheck },
    { to: '/dashboard/matches', label: 'Potential Matches', icon: GitCompareArrows },
    { to: '/dashboard/verifications', label: 'Verifications', icon: ShieldCheck },
    { to: '/dashboard/recoveries', label: 'Recovery Center', icon: PackageCheck },
    { to: '/dashboard/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/dashboard/settings', label: 'Account Settings', icon: Settings },
  ];

  if (user?.role === 'admin') {
    navItems.push({ to: '/dashboard/admin', label: 'Admin Console', icon: ShieldAlert });
  }

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#060918] text-slate-100 flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-white/10 bg-[#0B1124] flex flex-col transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <Link to="/">
            <TraceBackLogo size={32} />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Dashboard Navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-gradient-to-r from-purple-600/30 to-cyan-500/20 text-white border border-purple-500/30'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <item.icon className="h-4 w-4 text-cyan-400" />
                {item.label}
              </span>
              {item.badge ? (
                <span className="rounded-full bg-purple-600 px-2 py-0.5 text-[11px] font-bold text-white">
                  {item.badge}
                </span>
              ) : null}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3">
            <div className="text-sm font-semibold text-white truncate">{user?.fullName}</div>
            <div className="text-xs text-slate-400 truncate">{user?.email}</div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-2 text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#060918]/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden rounded-lg p-2 text-slate-300 hover:bg-white/5"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-3 ml-auto">
            {demoMode && (
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
                Demo Environment Active
              </span>
            )}
            <Link
              to="/dashboard/notifications"
              className="relative rounded-xl border border-white/10 p-2 text-slate-300 hover:bg-white/5"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-purple-600 text-[10px] font-bold flex items-center justify-center text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <DetectiveChat />
    </div>
  );
}
