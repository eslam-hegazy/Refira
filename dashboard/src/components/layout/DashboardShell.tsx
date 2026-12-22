import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ExternalLink, Globe, KeyRound, LogOut, Menu, Store, X } from 'lucide-react';
import { RefiraLogo } from '../common/RefiraLogo';
import { LoadingButton, Spinner } from '../ui/Spinner';
import { PasswordInput } from '../ui/PasswordInput';
import { useAuth } from '../../app/providers/AuthContext';
import { useLanguage } from '../../app/providers/LanguageContext';
import { tRole } from '../../lib/i18n/labels';
import { api, extractErrorMessage, setApiAccessToken } from '../../services/api/client';
import type { ApiResponse, AuthResponse } from '../../services/api/types';

export interface NavItem {
  to: string;
  labelAr: string;
  labelEn: string;
  icon: ReactNode;
  end?: boolean;
  badgeAr?: string;
  badgeEn?: string;
}

interface DashboardShellProps {
  navItems: NavItem[];
  children: ReactNode;
}

export function DashboardShell({ navItems, children }: DashboardShellProps) {
  const { user, logout, refreshProfile } = useAuth();
  const { lang, toggleLang } = useLanguage();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Forced change-password modal when mustChangePassword is true
  const [pwOpen, setPwOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pwSaving, setPwSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwSaving) return;
    setPwSaving(true);
    setPwMsg(null);
    try {
      const res = await api.post<ApiResponse<AuthResponse>>('/api/v1/auth/change-password', { currentPassword, newPassword });
      if (res.data.data?.accessToken) {
        setApiAccessToken(res.data.data.accessToken);
      }
      setPwMsg({ type: 'ok', text: lang === 'ar' ? 'تم تحديث كلمة المرور بنجاح' : 'Password updated!' });
      setCurrentPassword('');
      setNewPassword('');
      await refreshProfile();
      setTimeout(() => setPwOpen(false), 900);
    } catch (err) {
      setPwMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setPwSaving(false);
    }
  };

  const showForcedModal = pwOpen || Boolean(user?.mustChangePassword);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0F4C5C] text-white">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
        <RefiraLogo variant="white" size="sm" showSub />
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-2 rounded-lg text-white/80 hover:bg-white/10"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors min-h-[44px] ${
                isActive
                  ? 'bg-[#F59E0B] text-slate-950 shadow-sm'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <span className="shrink-0">{item.icon}</span>
            <span className="flex-1 truncate">{lang === 'ar' ? item.labelAr : item.labelEn}</span>
            {(item.badgeAr || item.badgeEn) && (
              <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-300/20 text-amber-200 border border-amber-300/40">
                {lang === 'ar' ? item.badgeAr : item.badgeEn}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2">
        <Link
          to="/explore"
          onClick={() => setDrawerOpen(false)}
          className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-[#F59E0B] hover:text-slate-950 text-white text-xs font-extrabold transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <Store className="w-4 h-4 shrink-0" />
            <span>{lang === 'ar' ? 'تصفح موقع المرضى والعروض' : 'Patient Website & Offers'}</span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
        </Link>
        <div className="px-3 py-2 rounded-xl bg-white/10">
          <p className="text-sm font-bold truncate">{user?.fullName}</p>
          <p className="text-xs text-white/70 truncate">{user?.email}</p>
          <span className="inline-block mt-1.5 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#F59E0B]/20 text-[#FCD34D]">
            {tRole(user?.role, lang)}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setPwOpen(true)}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-white/80 hover:bg-white/10"
        >
          <KeyRound className="w-4 h-4" />
          <span>{lang === 'ar' ? 'تغيير كلمة المرور' : 'Change Password'}</span>
        </button>
        <button
          type="button"
          disabled={loggingOut}
          aria-busy={loggingOut || undefined}
          onClick={() => void handleLogout()}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-200 hover:bg-rose-500/20 disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {loggingOut ? <Spinner className="w-4 h-4" /> : <LogOut className="w-4 h-4" />}
          <span>{loggingOut ? (lang === 'ar' ? 'جاري الخروج...' : 'Signing out...') : lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden">
              <RefiraLogo size="sm" />
            </div>
          </div>

          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#0F4C5C] hover:bg-[#EAF4F6] transition-colors min-h-[40px]"
          >
            <Globe className="w-4 h-4" />
            <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {/* Password Change Modal */}
      {showForcedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-[#0F4C5C]">
                {user?.mustChangePassword
                  ? lang === 'ar'
                    ? 'تغيير كلمة المرور المؤقتة (مطلوب)'
                    : 'Change Temporary Password (Required)'
                  : lang === 'ar'
                    ? 'تغيير كلمة المرور'
                    : 'Change Password'}
              </h3>
              {!user?.mustChangePassword && (
                <button type="button" onClick={() => setPwOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'ar' ? 'كلمة المرور الحالية' : 'Current Password'}
                </label>
                <PasswordInput
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full ps-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'ar' ? 'كلمة المرور الجديدة (8 أحرف على الأقل)' : 'New Password (min 8 chars)'}
                </label>
                <PasswordInput
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full ps-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none"
                />
              </div>
              {pwMsg && (
                <p className={`text-xs font-bold ${pwMsg.type === 'ok' ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {pwMsg.text}
                </p>
              )}
              <LoadingButton
                type="submit"
                loading={pwSaving}
                loadingText={lang === 'ar' ? 'جاري الحفظ...' : 'Saving...'}
                className="w-full py-3 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white font-bold transition-colors"
              >
                {lang === 'ar' ? 'حفظ كلمة المرور' : 'Update Password'}
              </LoadingButton>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
