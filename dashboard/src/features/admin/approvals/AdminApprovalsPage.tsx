import { useEffect, useState } from 'react';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useAuth } from '../../../app/providers/AuthContext';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { tCurrency, tRole, tSpecialty } from '../../../lib/i18n/labels';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, ClinicServiceItem, PageResponse, UserProfile } from '../../../services/api/types';

export function AdminApprovalsPage() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const [pendingUsers, setPendingUsers] = useState<UserProfile[]>([]);
  const [pendingServices, setPendingServices] = useState<ClinicServiceItem[]>([]);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRole, setStaffRole] = useState<'FINANCE_ADMIN' | 'SUPPORT_AGENT' | 'SUPER_ADMIN'>('FINANCE_ADMIN');
  const [staffMsg, setStaffMsg] = useState('');

  const load = () => {
    api.get<ApiResponse<PageResponse<UserProfile>>>('/api/v1/admin/users?status=PENDING_APPROVAL')
      .then((r) => setPendingUsers(r.data.data.content));
    api.get<ApiResponse<PageResponse<ClinicServiceItem>>>('/api/v1/admin/services?approvalStatus=PENDING_REVIEW')
      .then((r) => setPendingServices(r.data.data.content));
  };

  useEffect(load, []);

  const decideUser = async (id: number, status: 'ACTIVE' | 'SUSPENDED') => {
    await api.patch(`/api/v1/admin/users/${id}/status`, { status });
    load();
  };

  const decideService = async (id: number, decision: 'APPROVED' | 'REJECTED') => {
    await api.post(`/api/v1/admin/services/${id}/review`, {
      decision,
      rejectionReason: decision === 'REJECTED' ? 'Rejected by admin review' : undefined,
    });
    load();
  };

  const createInternalStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffMsg('');
    try {
      await api.post('/api/v1/admin/users/internal', {
        fullName: staffName,
        email: staffEmail,
        password: staffPassword,
        role: staffRole,
      });
      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
      setStaffMsg(lang === 'ar' ? 'تم إنشاء حساب الموظف بنجاح (سيُطلب منه تغيير كلمة المرور عند الدخول)' : 'Internal staff created (must change password on first login)');
    } catch (err) {
      setStaffMsg(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'الموافقات المعلقة' : 'Pending Approvals'}
        </h1>
      </div>

      {/* Pending Services */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">
          {lang === 'ar' ? `عروض وسيرفس بانتظار الاعتماد (${pendingServices.length})` : `Pending Services (${pendingServices.length})`}
        </h2>
        <div className="grid gap-3">
          {pendingServices.map((s) => (
            <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-slate-900">{s.title}</h3>
                  <StatusBadge status={s.approvalStatus} />
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  {tSpecialty(s.specialty, lang)} • {s.offerPrice} {cur} • {lang === 'ar' ? 'عمولة البلوجر:' : 'Blogger:'} <strong>{s.bloggerCommissionPercent}%</strong>
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => decideService(s.id, 'APPROVED')} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                  {lang === 'ar' ? 'اعتماد' : 'Approve'}
                </button>
                <button type="button" onClick={() => decideService(s.id, 'REJECTED')} className="px-4 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
                  {lang === 'ar' ? 'رفض' : 'Reject'}
                </button>
              </div>
            </div>
          ))}
          {pendingServices.length === 0 && (
            <p className="text-sm text-slate-500 bg-white rounded-2xl border border-slate-200 p-6 text-center">
              {lang === 'ar' ? 'لا توجد عروض معلقة' : 'No pending services'}
            </p>
          )}
        </div>
      </section>

      {/* Pending Users */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">
          {lang === 'ar' ? `حسابات مسجلة بانتظار التفعيل (${pendingUsers.length})` : `Pending Accounts (${pendingUsers.length})`}
        </h2>
        <div className="grid gap-3">
          {pendingUsers.map((u) => (
            <div key={u.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-extrabold text-slate-900">{u.fullName} <span className="text-xs text-[#0F4C5C]">({tRole(u.role, lang)})</span></p>
                <p className="text-xs text-slate-500">{u.email} • {u.whatsappPhone}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => decideUser(u.id, 'ACTIVE')} className="px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold">
                  {lang === 'ar' ? 'تفعيل' : 'Activate'}
                </button>
                <button type="button" onClick={() => decideUser(u.id, 'SUSPENDED')} className="px-4 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold">
                  {lang === 'ar' ? 'رفض' : 'Reject'}
                </button>
              </div>
            </div>
          ))}
          {pendingUsers.length === 0 && (
            <p className="text-sm text-slate-500 bg-white rounded-2xl border border-slate-200 p-6 text-center">
              {lang === 'ar' ? 'لا توجد حسابات معلقة' : 'No pending accounts'}
            </p>
          )}
        </div>
      </section>

      {/* Create Internal Admin Staff (SUPER_ADMIN only) */}
      {user?.role === 'SUPER_ADMIN' && (
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-slate-900">
            {lang === 'ar' ? 'إضافة موظف إدارة داخلي (RBAC)' : 'Create Internal Admin Staff (RBAC)'}
          </h2>
          <form onSubmit={createInternalStaff} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input required value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder={lang === 'ar' ? 'الاسم الكامل' : 'Full Name'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
              <input type="email" required value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} placeholder="staff@refira.com" className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
              <input type="password" required minLength={8} value={staffPassword} onChange={(e) => setStaffPassword(e.target.value)} placeholder={lang === 'ar' ? 'كلمة مرور مؤقتة' : 'Temp Password'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
              <select value={staffRole} onChange={(e) => setStaffRole(e.target.value as 'FINANCE_ADMIN' | 'SUPPORT_AGENT' | 'SUPER_ADMIN')} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white">
                <option value="FINANCE_ADMIN">{tRole('FINANCE_ADMIN', lang)}</option>
                <option value="SUPPORT_AGENT">{tRole('SUPPORT_AGENT', lang)}</option>
                <option value="SUPER_ADMIN">{tRole('SUPER_ADMIN', lang)}</option>
              </select>
            </div>
            {staffMsg && <p className="text-xs font-bold text-[#0F4C5C]">{staffMsg}</p>}
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-xs font-extrabold">
              {lang === 'ar' ? 'إنشاء حساب الموظف' : 'Create Staff Account'}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
