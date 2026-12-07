import { useEffect, useState } from 'react';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api } from '../../../services/api/client';
import type { ApiResponse, ClinicSettlement, PageResponse, PayoutRequest } from '../../../services/api/types';

export function AdminFinancePage() {
  const { lang } = useLanguage();
  const [settlements, setSettlements] = useState<ClinicSettlement[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);

  const load = () => {
    api.get<ApiResponse<PageResponse<ClinicSettlement>>>('/api/v1/admin/settlements?status=PENDING')
      .then((r) => setSettlements(r.data.data.content));
    api.get<ApiResponse<PageResponse<PayoutRequest>>>('/api/v1/admin/payouts?status=PENDING')
      .then((r) => setPayouts(r.data.data.content));
  };

  useEffect(load, []);

  const reviewSettlement = async (id: number, approved: boolean) => {
    await api.post(`/api/v1/admin/settlements/${id}/review`, { approved });
    load();
  };

  const reviewPayout = async (id: number, approved: boolean) => {
    let transferReference: string | undefined;
    if (approved) {
      const ref = window.prompt(lang === 'ar' ? 'رقم مرجع التحويل (InstaPay / محفظة):' : 'Transfer reference:');
      if (!ref) return;
      transferReference = ref;
    }
    await api.post(`/api/v1/admin/payouts/${id}/review`, { approved, transferReference });
    load();
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-black text-[#0F4C5C]">
        {lang === 'ar' ? 'التسويات وطلبات السحب (InstaPay & المحافظ)' : 'Clinic Settlements & Blogger Payouts'}
      </h1>

      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">
          {lang === 'ar' ? `تسويات وشحن العيادات المعلقة (${settlements.length})` : `Pending Clinic Settlements (${settlements.length})`}
        </h2>
        <div className="grid gap-3">
          {settlements.map((s) => (
            <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-extrabold text-slate-900">
                  Clinic #{s.clinicId} — <span className="text-[#0F4C5C]">{s.amount} EGP</span> ({s.paymentMethod})
                </p>
                <p className="text-xs text-slate-500">Ref: {s.transferReference} • {s.settlementType}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={s.status} />
                <button type="button" onClick={() => reviewSettlement(s.id, true)} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                  {lang === 'ar' ? 'تأكيد وتحرير عمولات البلوجرز' : 'Approve & Release'}
                </button>
                <button type="button" onClick={() => reviewSettlement(s.id, false)} className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold">
                  {lang === 'ar' ? 'رفض' : 'Reject'}
                </button>
              </div>
            </div>
          ))}
          {settlements.length === 0 && (
            <p className="text-sm text-slate-500 bg-white rounded-2xl border border-slate-200 p-6 text-center">
              {lang === 'ar' ? 'لا توجد تسويات معلقة' : 'No pending settlements'}
            </p>
          )}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">
          {lang === 'ar' ? `طلبات سحب البلوجرز المعلقة (${payouts.length})` : `Pending Blogger Payouts (${payouts.length})`}
        </h2>
        <div className="grid gap-3">
          {payouts.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-extrabold text-slate-900">
                  Blogger #{p.bloggerUserId} — <span className="text-[#D97706]">{p.amount} EGP</span> ({p.paymentMethod})
                </p>
                <p className="text-xs text-slate-500 font-mono">To: {p.destinationAccount}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => reviewPayout(p.id, true)} className="px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold">
                  {lang === 'ar' ? 'تم التحويل' : 'Mark Paid'}
                </button>
                <button type="button" onClick={() => reviewPayout(p.id, false)} className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold">
                  {lang === 'ar' ? 'رفض' : 'Reject'}
                </button>
              </div>
            </div>
          ))}
          {payouts.length === 0 && (
            <p className="text-sm text-slate-500 bg-white rounded-2xl border border-slate-200 p-6 text-center">
              {lang === 'ar' ? 'لا توجد طلبات سحب معلقة' : 'No pending payouts'}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
