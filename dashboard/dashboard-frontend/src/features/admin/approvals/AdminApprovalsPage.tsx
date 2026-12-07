import { useEffect, useState } from 'react';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api } from '../../../services/api/client';
import type { ApiResponse, ClinicServiceItem, PageResponse, UserProfile } from '../../../services/api/types';

export function AdminApprovalsPage() {
  const { lang } = useLanguage();
  const [pendingUsers, setPendingUsers] = useState<UserProfile[]>([]);
  const [pendingServices, setPendingServices] = useState<ClinicServiceItem[]>([]);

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
                  {s.specialty} • {s.offerPrice} EGP • {lang === 'ar' ? 'عمولة البلوجر:' : 'Blogger:'} <strong>{s.bloggerCommissionPercent}%</strong>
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
                <p className="font-extrabold text-slate-900">{u.fullName} <span className="text-xs text-[#0F4C5C]">({u.role})</span></p>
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
    </div>
  );
}
