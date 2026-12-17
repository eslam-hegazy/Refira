import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { StatCard } from '../../../components/ui/StatCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../../services/api/client';
import type {
  ApiResponse,
  ClinicSettlement,
  PageResponse,
  PayoutRequest,
  PayoutSummary,
} from '../../../services/api/types';

type PayoutFilter = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL';

function formatMoney(val?: number | null) {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val ?? 0);
}

function formatDate(iso?: string | null, lang: 'ar' | 'en' = 'ar') {
  if (!iso) return '';
  return new Date(iso).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function AdminFinancePage() {
  const { lang } = useLanguage();
  const [settlements, setSettlements] = useState<ClinicSettlement[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [summary, setSummary] = useState<PayoutSummary | null>(null);
  const [payoutFilter, setPayoutFilter] = useState<PayoutFilter>('PENDING');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Inline review panel state (replaces window.prompt which breaks in embedded webviews)
  const [reviewing, setReviewing] = useState<{ id: number; mode: 'APPROVE' | 'REJECT' } | null>(null);
  const [rejectingSettlementId, setRejectingSettlementId] = useState<number | null>(null);
  const [settlementRejectNote, setSettlementRejectNote] = useState('');
  const [transferReference, setTransferReference] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const payoutUrl =
        payoutFilter === 'ALL'
          ? '/api/v1/admin/payouts?size=100'
          : `/api/v1/admin/payouts?status=${payoutFilter}&size=100`;
      const [sRes, pRes, sumRes] = await Promise.all([
        api.get<ApiResponse<PageResponse<ClinicSettlement>>>('/api/v1/admin/settlements?status=PENDING'),
        api.get<ApiResponse<PageResponse<PayoutRequest>>>(payoutUrl),
        api.get<ApiResponse<PayoutSummary>>('/api/v1/admin/payouts/summary'),
      ]);
      setSettlements(sRes.data.data.content);
      setPayouts(pRes.data.data.content);
      setSummary(sumRes.data.data);
    } catch (err) {
      setFeedback({ type: 'err', text: extractErrorMessage(err) });
    }
  }, [payoutFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const reviewSettlement = async (id: number, approved: boolean, note?: string) => {
    setFeedback(null);
    try {
      await api.post(`/api/v1/admin/settlements/${id}/review`, {
        approved,
        adminNote: note?.trim() || undefined,
      });
      setRejectingSettlementId(null);
      setSettlementRejectNote('');
      setFeedback({
        type: 'ok',
        text: approved
          ? lang === 'ar'
            ? 'تم اعتماد التسوية وتحرير عمولات البلوجرز'
            : 'Settlement approved & blogger commissions released'
          : lang === 'ar'
            ? 'تم رفض التسوية وإبلاغ الطبيب بالسبب'
            : 'Settlement rejected and doctor notified',
      });
      await load();
    } catch (err) {
      setFeedback({ type: 'err', text: extractErrorMessage(err) });
    }
  };

  const openReview = (id: number, mode: 'APPROVE' | 'REJECT') => {
    setFeedback(null);
    setReviewing({ id, mode });
    setTransferReference('');
    setAdminNote('');
  };

  const submitPayoutReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewing) return;
    setFeedback(null);

    if (reviewing.mode === 'APPROVE' && !transferReference.trim()) {
      setFeedback({
        type: 'err',
        text: lang === 'ar' ? 'رقم مرجع التحويل مطلوب عند التأكيد' : 'Transfer reference is required',
      });
      return;
    }

    setSubmitting(true);
    try {
      await api.post(`/api/v1/admin/payouts/${reviewing.id}/review`, {
        approved: reviewing.mode === 'APPROVE',
        transferReference: reviewing.mode === 'APPROVE' ? transferReference.trim() : undefined,
        adminNote: adminNote.trim() || undefined,
      });
      setReviewing(null);
      setTransferReference('');
      setAdminNote('');
      setFeedback({
        type: 'ok',
        text:
          reviewing.mode === 'APPROVE'
            ? lang === 'ar'
              ? 'تم تأكيد التحويل للبلوجر وتسجيله في كشف الحساب'
              : 'Payout marked as paid and recorded in ledger'
            : lang === 'ar'
              ? 'تم رفض طلب السحب وإرجاع الرصيد لمحفظة البلوجر'
              : 'Payout rejected and refunded to blogger balance',
      });
      await load();
    } catch (err) {
      setFeedback({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const filterTabs: { id: PayoutFilter; label: string; count?: number }[] = [
    { id: 'PENDING', label: lang === 'ar' ? 'معلق' : 'Pending', count: summary?.pendingCount },
    { id: 'APPROVED', label: lang === 'ar' ? 'تم التحويل' : 'Approved', count: summary?.approvedCount },
    { id: 'REJECTED', label: lang === 'ar' ? 'مرفوض' : 'Rejected', count: summary?.rejectedCount },
    { id: 'ALL', label: lang === 'ar' ? 'الكل' : 'All' },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-black text-[#0F4C5C]">
        {lang === 'ar' ? 'التسويات وطلبات السحب (InstaPay & المحافظ)' : 'Clinic Settlements & Blogger Payouts'}
      </h1>

      {feedback && (
        <div
          role="alert"
          className={`flex items-center gap-2 text-sm font-bold px-4 py-3 rounded-2xl ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Accurate Payout Summary KPIs */}
      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard
          label={lang === 'ar' ? 'سحوبات معلقة للتحويل' : 'Pending Blogger Payouts'}
          value={summary ? `${formatMoney(summary.pendingAmount)} EGP` : '—'}
          sub={summary ? `${summary.pendingCount} ${lang === 'ar' ? 'طلب' : 'requests'}` : undefined}
          icon={<Clock className="w-5 h-5" />}
          accent="gold"
        />
        <StatCard
          label={lang === 'ar' ? 'إجمالي المحوّل للبلوجرز' : 'Total Paid to Bloggers'}
          value={summary ? `${formatMoney(summary.approvedAmount)} EGP` : '—'}
          sub={summary ? `${summary.approvedCount} ${lang === 'ar' ? 'تحويل ناجح' : 'completed'}` : undefined}
          icon={<CheckCircle2 className="w-5 h-5" />}
          accent="emerald"
        />
        <StatCard
          label={lang === 'ar' ? 'طلبات سحب مرفوضة' : 'Rejected Payouts'}
          value={summary ? `${formatMoney(summary.rejectedAmount)} EGP` : '—'}
          sub={summary ? `${summary.rejectedCount} ${lang === 'ar' ? 'طلب' : 'requests'}` : undefined}
          icon={<XCircle className="w-5 h-5" />}
          accent="teal"
        />
      </div>

      {/* Clinic Settlements */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">
          {lang === 'ar'
            ? `تسويات وشحن العيادات المعلقة (${settlements.length})`
            : `Pending Clinic Settlements (${settlements.length})`}
        </h2>
        <div className="grid gap-3">
          {settlements.map((s) => (
            <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-extrabold text-slate-900">
                    Clinic #{s.clinicId} — <span className="text-[#0F4C5C]">{formatMoney(s.amount)} EGP</span> (
                    {s.paymentMethod})
                  </p>
                  <p className="text-xs text-slate-500">
                    Ref: {s.transferReference} • {s.settlementType} • {formatDate(s.createdAt, lang)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={s.status} />
                  <button
                    type="button"
                    onClick={() => reviewSettlement(s.id, true)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    {lang === 'ar' ? 'تأكيد وتحرير عمولات البلوجرز' : 'Approve & Release'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRejectingSettlementId(s.id);
                      setSettlementRejectNote('');
                    }}
                    className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
                  >
                    {lang === 'ar' ? 'رفض' : 'Reject'}
                  </button>
                </div>
              </div>
              {rejectingSettlementId === s.id && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void reviewSettlement(s.id, false, settlementRejectNote);
                  }}
                  className="pt-3 border-t border-slate-100 bg-rose-50/60 rounded-xl p-3 flex flex-wrap items-center gap-2"
                >
                  <input
                    required
                    value={settlementRejectNote}
                    onChange={(e) => setSettlementRejectNote(e.target.value)}
                    placeholder={lang === 'ar' ? 'سبب رفض التحويل (سيظهر للدكتور) *' : 'Rejection reason (visible to doctor) *'}
                    className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-rose-200 bg-white text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
                  >
                    {lang === 'ar' ? 'تأكيد الرفض' : 'Confirm Reject'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRejectingSettlementId(null)}
                    className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                  </button>
                </form>
              )}
            </div>
          ))}
          {settlements.length === 0 && (
            <p className="text-sm text-slate-500 bg-white rounded-2xl border border-slate-200 p-6 text-center">
              {lang === 'ar' ? 'لا توجد تسويات معلقة' : 'No pending settlements'}
            </p>
          )}
        </div>
      </section>

      {/* Blogger Payouts with Filter Tabs & Inline Review Panel */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-slate-900">
            {lang === 'ar' ? 'سجل وطلبات سحب البلوجرز' : 'Blogger Payout Requests & History'}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setReviewing(null);
                  setPayoutFilter(tab.id);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                  payoutFilter === tab.id
                    ? 'bg-[#0F4C5C] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
                {tab.count !== undefined ? ` (${tab.count})` : ''}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3">
          {payouts.map((p) => {
            const isReviewingThis = reviewing?.id === p.id;
            return (
              <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-extrabold text-slate-900">
                      #{p.id} • {p.bloggerName || `Blogger #${p.bloggerUserId}`} —{' '}
                      <span className="text-[#D97706]">{formatMoney(p.amount)} EGP</span> ({p.paymentMethod})
                    </p>
                    <p className="text-xs text-slate-600 font-mono" dir="ltr">
                      To: {p.destinationAccount}
                      {p.bloggerPhone ? ` • WhatsApp: ${p.bloggerPhone}` : ''}
                    </p>
                    {p.transferReference && (
                      <p className="text-xs font-bold text-emerald-700 font-mono" dir="ltr">
                        Transfer Ref: {p.transferReference}
                      </p>
                    )}
                    {p.adminNote && (
                      <p className="text-xs text-slate-600">
                        {lang === 'ar' ? 'ملاحظة:' : 'Note:'} {p.adminNote}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400">
                      {formatDate(p.createdAt, lang)}
                      {p.reviewedAt ? ` • ${lang === 'ar' ? 'المراجعة:' : 'Reviewed:'} ${formatDate(p.reviewedAt, lang)}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <StatusBadge status={p.status} />
                    {p.status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openReview(p.id, 'APPROVE')}
                          className="px-4 py-2 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs font-bold cursor-pointer"
                        >
                          {lang === 'ar' ? 'تأكيد التحويل' : 'Mark Paid'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openReview(p.id, 'REJECT')}
                          className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
                        >
                          {lang === 'ar' ? 'رفض' : 'Reject'}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Inline Approve / Reject Form */}
                {isReviewingThis && (
                  <form
                    onSubmit={submitPayoutReview}
                    className="pt-3 border-t border-slate-100 bg-slate-50 rounded-xl p-3.5 space-y-3"
                  >
                    <p className="text-xs font-extrabold text-[#0F4C5C]">
                      {reviewing.mode === 'APPROVE'
                        ? lang === 'ar'
                          ? `تأكيد تحويل ${formatMoney(p.amount)} ج.م إلى ${p.destinationAccount}`
                          : `Confirm transfer of ${formatMoney(p.amount)} EGP to ${p.destinationAccount}`
                        : lang === 'ar'
                          ? `رفض طلب السحب وإرجاع ${formatMoney(p.amount)} ج.م لرصيد البلوجر`
                          : `Reject payout and refund ${formatMoney(p.amount)} EGP to blogger`}
                    </p>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {reviewing.mode === 'APPROVE' && (
                        <input
                          required
                          dir="ltr"
                          value={transferReference}
                          onChange={(e) => setTransferReference(e.target.value)}
                          placeholder={
                            lang === 'ar' ? 'رقم مرجع التحويل (InstaPay / محفظة) *' : 'Transfer Reference *'
                          }
                          className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-start"
                        />
                      )}
                      <input
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        placeholder={
                          reviewing.mode === 'REJECT'
                            ? lang === 'ar'
                              ? 'سبب الرفض (يظهر للبلوجر)'
                              : 'Rejection reason (visible to blogger)'
                            : lang === 'ar'
                              ? 'ملاحظة اختيارية'
                              : 'Optional note'
                        }
                        className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className={`px-4 py-2 rounded-xl text-white text-xs font-extrabold cursor-pointer disabled:opacity-60 ${
                          reviewing.mode === 'APPROVE'
                            ? 'bg-emerald-600 hover:bg-emerald-700'
                            : 'bg-rose-600 hover:bg-rose-700'
                        }`}
                      >
                        {submitting
                          ? '...'
                          : reviewing.mode === 'APPROVE'
                            ? lang === 'ar'
                              ? 'تأكيد وإتمام التحويل'
                              : 'Confirm Transfer'
                            : lang === 'ar'
                              ? 'تأكيد الرفض وإرجاع الرصيد'
                              : 'Confirm Rejection'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setReviewing(null)}
                        className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
          {payouts.length === 0 && (
            <p className="text-sm text-slate-500 bg-white rounded-2xl border border-slate-200 p-6 text-center">
              {lang === 'ar' ? 'لا توجد طلبات سحب في هذا التصنيف' : 'No payouts in this category'}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
