import { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api } from '../../../services/api/client';
import type { ApiResponse, Clinic, PageResponse } from '../../../services/api/types';

export function AdminClinicsPage() {
  const { lang } = useLanguage();
  const [clinics, setClinics] = useState<Clinic[]>([]);

  const load = () => {
    api.get<ApiResponse<PageResponse<Clinic>>>('/api/v1/admin/clinics').then((r) => setClinics(r.data.data.content));
  };

  useEffect(load, []);

  const issueStrike = async (clinicId: number) => {
    const reason = window.prompt(lang === 'ar' ? 'سبب المخالفة (مثلاً: تهرب من إدخال الكود):' : 'Violation reason:');
    if (!reason) return;
    await api.post(`/api/v1/admin/clinics/${clinicId}/violations`, { reason, forceCompleteBooking: false });
    load();
  };

  const toggleStatus = async (clinic: Clinic) => {
    const next = clinic.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    await api.patch(`/api/v1/admin/clinics/${clinic.id}`, { status: next });
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-[#0F4C5C]">
        {lang === 'ar' ? 'العيادات ونظام المخالفات (Strikes)' : 'Clinics & Anti-Bypass Strikes'}
      </h1>
      <div className="grid gap-3">
        {clinics.map((c) => (
          <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-extrabold text-slate-900">{c.name}</h3>
                <StatusBadge status={c.status} />
                {c.strikesCount > 0 && (
                  <span className="text-xs font-extrabold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
                    Strikes: {c.strikesCount}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600">
                {c.specialty} • {c.city} • {lang === 'ar' ? 'المديونية:' : 'Debt:'} <strong>{c.currentDebt}</strong> / {c.creditLimit} EGP
                {c.licenseNumber ? ` • License: ${c.licenseNumber}` : ''}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => issueStrike(c.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>{lang === 'ar' ? 'تسجيل مخالفة' : 'Issue Strike'}</span>
              </button>
              <button
                type="button"
                onClick={() => toggleStatus(c)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold"
              >
                {c.status === 'SUSPENDED' ? (lang === 'ar' ? 'إعادة تفعيل' : 'Reactivate') : (lang === 'ar' ? 'إيقاف' : 'Suspend')}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
