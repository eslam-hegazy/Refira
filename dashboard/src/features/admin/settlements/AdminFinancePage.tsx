import { useCallback, useEffect, useRef, useState } from 'react';
import { Building2, CheckCircle2, Eye, Image as ImageIcon, Phone, Upload, User, X, XCircle } from 'lucide-react';
import { AuthImage } from '../../../components/common/AuthImage';
import { Pagination } from '../../../components/ui/Pagination';
import { SkeletonList } from '../../../components/ui/Skeleton';
import { LoadingButton, Spinner } from '../../../components/ui/Spinner';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { tCurrency, tPaymentMethod, tSettlementType, tStatus } from '../../../lib/i18n/labels';
import { compressImageForUpload } from '../../../lib/utils/imageCompress';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, ClinicSettlement, PageResponse, PayoutRequest } from '../../../services/api/types';

export function AdminFinancePage() {
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const [statusFilter, setStatusFilter] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | ''>('PENDING');
  const [settlements, setSettlements] = useState<ClinicSettlement[]>([]);
  const [settlementsPage, setSettlementsPage] = useState(0);
  const [settlementsTotalPages, setSettlementsTotalPages] = useState(1);
  const [settlementsTotalElements, setSettlementsTotalElements] = useState(0);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [payoutsPage, setPayoutsPage] = useState(0);
  const [payoutsTotalPages, setPayoutsTotalPages] = useState(1);
  const [payoutsTotalElements, setPayoutsTotalElements] = useState(0);
  const [loadingSettlements, setLoadingSettlements] = useState(true);
  const [loadingPayouts, setLoadingPayouts] = useState(true);
  const settlementsSeqRef = useRef(0);
  const payoutsSeqRef = useRef(0);

  // Detail & Review Modals
  const [activeSettlement, setActiveSettlement] = useState<ClinicSettlement | null>(null);
  const [settlementNote, setSettlementNote] = useState('');

  const [activePayout, setActivePayout] = useState<PayoutRequest | null>(null);
  const [payoutRef, setPayoutRef] = useState('');
  const [payoutReceiptUrl, setPayoutReceiptUrl] = useState('');
  const [payoutNote, setPayoutNote] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const [actionErr, setActionErr] = useState('');
  const [submittingAction, setSubmittingAction] = useState<'approve' | 'reject' | null>(null);

  const loadSettlements = useCallback(() => {
    const seq = ++settlementsSeqRef.current;
    setLoadingSettlements(true);
    api
      .get<ApiResponse<PageResponse<ClinicSettlement>>>('/api/v1/admin/settlements', {
        params: {
          ...(statusFilter ? { status: statusFilter } : {}),
          page: settlementsPage,
          size: 10,
        },
      })
      .then((r) => {
        if (settlementsSeqRef.current === seq) {
          const data = r.data.data;
          setSettlements(data.content);
          setSettlementsTotalPages(data.totalPages);
          setSettlementsTotalElements(data.totalElements);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (settlementsSeqRef.current === seq) setLoadingSettlements(false);
      });
  }, [statusFilter, settlementsPage]);

  const loadPayouts = useCallback(() => {
    const seq = ++payoutsSeqRef.current;
    setLoadingPayouts(true);
    api
      .get<ApiResponse<PageResponse<PayoutRequest>>>('/api/v1/admin/payouts', {
        params: {
          ...(statusFilter ? { status: statusFilter } : {}),
          page: payoutsPage,
          size: 10,
        },
      })
      .then((r) => {
        if (payoutsSeqRef.current === seq) {
          const data = r.data.data;
          setPayouts(data.content);
          setPayoutsTotalPages(data.totalPages);
          setPayoutsTotalElements(data.totalElements);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (payoutsSeqRef.current === seq) setLoadingPayouts(false);
      });
  }, [statusFilter, payoutsPage]);

  useEffect(() => {
    loadSettlements();
  }, [loadSettlements]);

  useEffect(() => {
    loadPayouts();
  }, [loadPayouts]);

  const openSettlement = (s: ClinicSettlement) => {
    setActiveSettlement(s);
    setSettlementNote(s.adminNote ?? '');
    setActionErr('');
  };

  const openPayout = (p: PayoutRequest) => {
    setActivePayout(p);
    setPayoutRef(p.transferReference ?? '');
    setPayoutReceiptUrl(p.receiptUrl ?? '');
    setPayoutNote(p.adminNote ?? '');
    setActionErr('');
  };

  const submitSettlementReview = async (approved: boolean) => {
    if (!activeSettlement || submittingAction) return;
    if (!approved && !settlementNote.trim()) {
      setActionErr(lang === 'ar' ? 'يرجى كتابة سبب الرفض أولاً' : 'Please provide a rejection reason');
      return;
    }
    setSubmittingAction(approved ? 'approve' : 'reject');
    setActionErr('');
    try {
      await api.post(`/api/v1/admin/settlements/${activeSettlement.id}/review`, {
        approved,
        adminNote: settlementNote.trim() || undefined,
      });
      setActiveSettlement(null);
      if (settlements.length === 1 && settlementsPage > 0) {
        setSettlementsPage((p) => Math.max(0, p - 1));
      } else {
        loadSettlements();
      }
    } catch (err) {
      setActionErr(extractErrorMessage(err));
    } finally {
      setSubmittingAction(null);
    }
  };

  const uploadPayoutReceipt = async (file: File | undefined) => {
    if (!file || uploadingReceipt) return;
    setUploadingReceipt(true);
    setActionErr('');
    try {
      const prepared = await compressImageForUpload(file);
      const form = new FormData();
      form.append('file', prepared);
      const res = await api.post<ApiResponse<{ url: string }>>('/api/v1/uploads/receipts', form);
      setPayoutReceiptUrl(res.data.data.url);
    } catch (err) {
      setActionErr(extractErrorMessage(err));
    } finally {
      setUploadingReceipt(false);
    }
  };

  const submitPayoutReview = async (approved: boolean) => {
    if (!activePayout || submittingAction) return;
    if (approved && !payoutRef.trim()) {
      setActionErr(lang === 'ar' ? 'رقم مرجع التحويل مطلوب عند تأكيد الدفع' : 'Transfer reference is required to approve');
      return;
    }
    if (!approved && !payoutNote.trim()) {
      setActionErr(lang === 'ar' ? 'يرجى كتابة سبب الرفض أولاً' : 'Please provide a rejection reason');
      return;
    }
    setSubmittingAction(approved ? 'approve' : 'reject');
    setActionErr('');
    try {
      await api.post(`/api/v1/admin/payouts/${activePayout.id}/review`, {
        approved,
        transferReference: approved ? payoutRef.trim() : undefined,
        receiptUrl: approved && payoutReceiptUrl ? payoutReceiptUrl : undefined,
        adminNote: payoutNote.trim() || undefined,
      });
      setActivePayout(null);
      if (payouts.length === 1 && payoutsPage > 0) {
        setPayoutsPage((p) => Math.max(0, p - 1));
      } else {
        loadPayouts();
      }
    } catch (err) {
      setActionErr(extractErrorMessage(err));
    } finally {
      setSubmittingAction(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-[#0F4C5C]">
            {lang === 'ar' ? 'التسويات وطلبات السحب (إنستاباي والمحافظ)' : 'Clinic Settlements & Blogger Payouts'}
          </h1>
          <p className="text-sm text-slate-500">
            {lang === 'ar'
              ? 'اضغط على أي تحويلة لعرض التفاصيل الكاملة وصورة الإيصال ومراجعتها'
              : 'Click any transfer to inspect full details, receipt screenshot, and approve or reject'}
          </p>
        </div>
        <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
          {(['PENDING', 'APPROVED', 'REJECTED', ''] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setSettlementsPage(0);
                setPayoutsPage(0);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                statusFilter === st ? 'bg-[#0F4C5C] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {st ? tStatus(st, lang) : lang === 'ar' ? 'الكل' : 'All'}
            </button>
          ))}
        </div>
      </div>

      {/* Clinic Settlements */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">
          {lang === 'ar'
            ? `تسويات وشحن العيادات${loadingSettlements ? '' : ` (${settlementsTotalElements})`}`
            : `Clinic Settlements${loadingSettlements ? '' : ` (${settlementsTotalElements})`}`}
        </h2>
        {loadingSettlements ? (
          <SkeletonList rows={3} withAction />
        ) : (
          <div className="space-y-4 rf-fade-in">
            <div className="grid gap-3">
            {settlements.map((s) => (
              <div
                key={s.id}
                onClick={() => openSettlement(s)}
                className="bg-white rounded-2xl border border-slate-200 hover:border-[#0F4C5C]/50 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 cursor-pointer transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Building2 className="w-4 h-4 text-[#0F4C5C]" />
                    <p className="font-extrabold text-slate-900">
                      {s.clinicName ?? (lang === 'ar' ? `عيادة #${s.clinicId}` : `Clinic #${s.clinicId}`)}
                      {s.doctorName ? <span className="text-xs font-semibold text-slate-500"> ({s.doctorName})</span> : null}
                    </p>
                    <span className="font-extrabold text-[#0F4C5C] text-sm">{s.amount} {cur}</span>
                    <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold">
                      {tPaymentMethod(s.paymentMethod, lang)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {lang === 'ar' ? 'مرجع:' : 'Ref:'} <span className="font-mono font-bold">{s.transferReference}</span>
                    {s.senderAccount ? ` • ${lang === 'ar' ? 'المُحوِّل:' : 'From:'} ${s.senderAccount}` : ''}
                    {' • '}{tSettlementType(s.settlementType, lang)}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {new Date(s.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                    {s.clinicCity ? ` • ${s.clinicCity}` : ''}
                  </p>
                  {s.status === 'APPROVED' && (Number(s.bloggerReleasedAmount ?? 0) > 0 || Number(s.platformShareAmount ?? 0) > 0) && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] font-bold">
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {lang === 'ar'
                          ? `تم تحريره للبلوجر: ${s.bloggerReleasedAmount ?? 0} ${cur}`
                          : `Blogger Released: ${s.bloggerReleasedAmount ?? 0} ${cur}`}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-[#EAF4F6] text-[#0F4C5C] border border-[#0F4C5C]/20">
                        {lang === 'ar'
                          ? `حصة المنصة: ${s.platformShareAmount ?? 0} ${cur}`
                          : `Platform Share: ${s.platformShareAmount ?? 0} ${cur}`}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {s.receiptUrl && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EAF4F6] text-[#0F4C5C] text-xs font-bold">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'صورة الإيصال' : 'Receipt'}</span>
                    </span>
                  )}
                  <StatusBadge status={s.status} />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openSettlement(s);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold"
                  >
                    <Eye className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'التفاصيل والإيصال' : 'View Details'}</span>
                  </button>
                </div>
              </div>
            ))}
              {settlements.length === 0 && (
                <p className="text-sm text-slate-500 bg-white rounded-2xl border border-slate-200 p-6 text-center">
                  {lang === 'ar' ? 'لا توجد تسويات في هذه الحالة' : 'No settlements found'}
                </p>
              )}
            </div>
            <Pagination
              page={settlementsPage}
              totalPages={settlementsTotalPages}
              totalElements={settlementsTotalElements}
              onPageChange={setSettlementsPage}
              loading={loadingSettlements}
            />
          </div>
        )}
      </section>

      {/* Blogger Payouts */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">
          {lang === 'ar'
            ? `طلبات سحب البلوجرز${loadingPayouts ? '' : ` (${payoutsTotalElements})`}`
            : `Blogger Payouts${loadingPayouts ? '' : ` (${payoutsTotalElements})`}`}
        </h2>
        {loadingPayouts ? (
          <SkeletonList rows={3} withAction />
        ) : (
          <div className="space-y-4 rf-fade-in">
            <div className="grid gap-3">
            {payouts.map((p) => (
              <div
                key={p.id}
                onClick={() => openPayout(p)}
                className="bg-white rounded-2xl border border-slate-200 hover:border-[#0F4C5C]/50 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 cursor-pointer transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <User className="w-4 h-4 text-[#D97706]" />
                    <p className="font-extrabold text-slate-900">
                      {p.bloggerName ?? (lang === 'ar' ? `بلوجر #${p.bloggerUserId}` : `Blogger #${p.bloggerUserId}`)}
                    </p>
                    <span className="font-extrabold text-[#D97706] text-sm">{p.amount} {cur}</span>
                    <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold">
                      {tPaymentMethod(p.paymentMethod, lang)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {lang === 'ar' ? 'حساب الاستلام:' : 'To:'} <span className="font-mono font-bold" dir="ltr">{p.destinationAccount}</span>
                    {p.transferReference ? ` • ${lang === 'ar' ? 'مرجع:' : 'Ref:'} ${p.transferReference}` : ''}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {new Date(p.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                    {p.bloggerPhone ? ` • ${p.bloggerPhone}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {p.receiptUrl && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EAF4F6] text-[#0F4C5C] text-xs font-bold">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'إيصال الدفع' : 'Receipt'}</span>
                    </span>
                  )}
                  <StatusBadge status={p.status} />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openPayout(p);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold"
                  >
                    <Eye className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'التفاصيل' : 'View Details'}</span>
                  </button>
                </div>
              </div>
            ))}
              {payouts.length === 0 && (
                <p className="text-sm text-slate-500 bg-white rounded-2xl border border-slate-200 p-6 text-center">
                  {lang === 'ar' ? 'لا توجد طلبات سحب في هذه الحالة' : 'No payouts found'}
                </p>
              )}
            </div>
            <Pagination
              page={payoutsPage}
              totalPages={payoutsTotalPages}
              totalElements={payoutsTotalElements}
              onPageChange={setPayoutsPage}
              loading={loadingPayouts}
            />
          </div>
        )}
      </section>

      {/* Clinic Settlement Details & Review Modal */}
      {activeSettlement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-[#0F4C5C]">
                  {lang === 'ar' ? `تفاصيل تحويلة العيادة #${activeSettlement.id}` : `Clinic Settlement #${activeSettlement.id}`}
                </h3>
                <p className="text-xs text-slate-500">
                  {new Date(activeSettlement.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                </p>
              </div>
              <button type="button" onClick={() => setActiveSettlement(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200/70">
              <div>
                <span className="text-slate-500">{lang === 'ar' ? 'العيادة:' : 'Clinic:'}</span>
                <p className="font-extrabold text-slate-900">{activeSettlement.clinicName}</p>
              </div>
              <div>
                <span className="text-slate-500">{lang === 'ar' ? 'الدكتور:' : 'Doctor:'}</span>
                <p className="font-bold text-slate-800">{activeSettlement.doctorName ?? '—'}</p>
              </div>
              <div>
                <span className="text-slate-500">{lang === 'ar' ? 'تواصل الدكتور:' : 'Doctor Phone:'}</span>
                {activeSettlement.doctorPhone ? (
                  <a href={`tel:${activeSettlement.doctorPhone}`} className="font-mono font-bold text-[#0F4C5C] inline-flex items-center gap-1" dir="ltr">
                    <Phone className="w-3 h-3" /> {activeSettlement.doctorPhone}
                  </a>
                ) : (
                  <p>—</p>
                )}
              </div>
              <div>
                <span className="text-slate-500">{lang === 'ar' ? 'الحالة:' : 'Status:'}</span>
                <div className="mt-0.5"><StatusBadge status={activeSettlement.status} /></div>
              </div>
              <div>
                <span className="text-slate-500">{lang === 'ar' ? 'المبلغ المحوّل:' : 'Amount:'}</span>
                <p className="font-black text-[#0F4C5C] text-base">{activeSettlement.amount} {cur}</p>
              </div>
              <div>
                <span className="text-slate-500">{lang === 'ar' ? 'المديونية / الحد:' : 'Debt / Limit:'}</span>
                <p className="font-bold text-slate-800">{activeSettlement.clinicCurrentDebt} / {activeSettlement.clinicCreditLimit} {cur}</p>
              </div>
              <div>
                <span className="text-slate-500">{lang === 'ar' ? 'طريقة التحويل:' : 'Method:'}</span>
                <p className="font-bold">{tPaymentMethod(activeSettlement.paymentMethod, lang)} ({tSettlementType(activeSettlement.settlementType, lang)})</p>
              </div>
              <div>
                <span className="text-slate-500">{lang === 'ar' ? 'الحساب المُحوِّل منه:' : 'Sender Account:'}</span>
                <p className="font-mono font-bold text-slate-900" dir="ltr">{activeSettlement.senderAccount ?? '—'}</p>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500">{lang === 'ar' ? 'رقم مرجع التحويل:' : 'Transfer Reference:'}</span>
                <p className="font-mono font-extrabold text-slate-900 text-sm" dir="ltr">{activeSettlement.transferReference}</p>
              </div>
              {activeSettlement.status === 'APPROVED' && (Number(activeSettlement.bloggerReleasedAmount ?? 0) > 0 || Number(activeSettlement.platformShareAmount ?? 0) > 0) && (
                <>
                  <div>
                    <span className="text-slate-500">{lang === 'ar' ? 'عمولة البلوجر المُحرّرة:' : 'Blogger Released:'}</span>
                    <p className="font-extrabold text-emerald-700">{activeSettlement.bloggerReleasedAmount ?? 0} {cur}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">{lang === 'ar' ? 'حصة منصة ريفيرا:' : 'Platform Share:'}</span>
                    <p className="font-extrabold text-[#0F4C5C]">{activeSettlement.platformShareAmount ?? 0} {cur}</p>
                  </div>
                </>
              )}
              {activeSettlement.reviewedAt && (
                <div className="col-span-2 pt-2 border-t border-slate-200">
                  <span className="text-slate-500">{lang === 'ar' ? 'تمت المراجعة بواسطة:' : 'Reviewed by:'}</span>{' '}
                  <strong>{activeSettlement.reviewedByName ?? 'Admin'}</strong> • {new Date(activeSettlement.reviewedAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                </div>
              )}
              {activeSettlement.adminNote && (
                <div className="col-span-2 text-rose-700 font-bold">
                  {lang === 'ar' ? 'ملاحظة الإدارة:' : 'Admin Note:'} {activeSettlement.adminNote}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold text-slate-700">{lang === 'ar' ? 'صورة إيصال التحويل (سكرين شوت):' : 'Transfer Receipt Screenshot:'}</p>
              {activeSettlement.receiptUrl ? (
                <AuthImage src={activeSettlement.receiptUrl} alt={`Settlement #${activeSettlement.id} receipt`} />
              ) : (
                <div className="p-5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800 text-center">
                  {lang === 'ar' ? 'لم يقم الدكتور بإرفاق صورة إيصال مع هذا التحويل' : 'No receipt screenshot was attached to this transfer'}
                </div>
              )}
            </div>

            {activeSettlement.status === 'PENDING' && (
              <div className="space-y-3 pt-3 border-t border-slate-200">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'ar' ? 'ملاحظة الإدارة (إجبارية في حالة الرفض)' : 'Admin Note (required if rejecting)'}
                  </label>
                  <input
                    value={settlementNote}
                    onChange={(e) => setSettlementNote(e.target.value)}
                    placeholder={lang === 'ar' ? 'مثلاً: تم التأكد من وصول التحويل / المبلغ غير مطابق...' : 'e.g., Transfer verified / Amount mismatch...'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                {actionErr && <p className="text-xs font-bold text-rose-600">{actionErr}</p>}
                <div className="flex flex-wrap gap-2">
                  <LoadingButton
                    loading={submittingAction === 'approve'}
                    disabled={submittingAction !== null}
                    loadingText={lang === 'ar' ? 'جاري التأكيد...' : 'Approving...'}
                    onClick={() => void submitSettlementReview(true)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'تأكيد وتحرير عمولات البلوجرز' : 'Approve & Release Commissions'}</span>
                  </LoadingButton>
                  <LoadingButton
                    loading={submittingAction === 'reject'}
                    disabled={submittingAction !== null}
                    loadingText={lang === 'ar' ? 'جاري الرفض...' : 'Rejecting...'}
                    onClick={() => void submitSettlementReview(false)}
                    className="py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'رفض التحويل' : 'Reject'}</span>
                  </LoadingButton>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Blogger Payout Details & Review Modal */}
      {activePayout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-[#0F4C5C]">
                  {lang === 'ar' ? `تفاصيل طلب السحب #${activePayout.id}` : `Blogger Payout #${activePayout.id}`}
                </h3>
                <p className="text-xs text-slate-500">
                  {new Date(activePayout.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                </p>
              </div>
              <button type="button" onClick={() => setActivePayout(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200/70">
              <div>
                <span className="text-slate-500">{lang === 'ar' ? 'البلوجر:' : 'Blogger:'}</span>
                <p className="font-extrabold text-slate-900">{activePayout.bloggerName}</p>
              </div>
              <div>
                <span className="text-slate-500">{lang === 'ar' ? 'الحالة:' : 'Status:'}</span>
                <div className="mt-0.5"><StatusBadge status={activePayout.status} /></div>
              </div>
              <div>
                <span className="text-slate-500">{lang === 'ar' ? 'واتساب البلوجر:' : 'Phone:'}</span>
                <p className="font-mono font-bold" dir="ltr">{activePayout.bloggerPhone ?? '—'}</p>
              </div>
              <div>
                <span className="text-slate-500">{lang === 'ar' ? 'البريد:' : 'Email:'}</span>
                <p className="font-semibold truncate">{activePayout.bloggerEmail ?? '—'}</p>
              </div>
              <div>
                <span className="text-slate-500">{lang === 'ar' ? 'المبلغ المطلوب:' : 'Amount:'}</span>
                <p className="font-black text-[#D97706] text-base">{activePayout.amount} {cur}</p>
              </div>
              <div>
                <span className="text-slate-500">{lang === 'ar' ? 'طريقة التحويل:' : 'Method:'}</span>
                <p className="font-bold">{tPaymentMethod(activePayout.paymentMethod, lang)}</p>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500">{lang === 'ar' ? 'حساب الاستلام:' : 'Destination Account:'}</span>
                <p className="font-mono font-extrabold text-slate-900 text-sm" dir="ltr">{activePayout.destinationAccount}</p>
              </div>
              {activePayout.transferReference && (
                <div className="col-span-2">
                  <span className="text-slate-500">{lang === 'ar' ? 'رقم مرجع التحويل:' : 'Transfer Reference:'}</span>
                  <p className="font-mono font-bold text-[#0F4C5C]" dir="ltr">{activePayout.transferReference}</p>
                </div>
              )}
              {activePayout.reviewedAt && (
                <div className="col-span-2 pt-2 border-t border-slate-200">
                  <span className="text-slate-500">{lang === 'ar' ? 'تمت المراجعة بواسطة:' : 'Reviewed by:'}</span>{' '}
                  <strong>{activePayout.reviewedByName ?? 'Admin'}</strong> • {new Date(activePayout.reviewedAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                </div>
              )}
              {activePayout.adminNote && (
                <div className="col-span-2 text-rose-700 font-bold">
                  {lang === 'ar' ? 'ملاحظة الإدارة:' : 'Admin Note:'} {activePayout.adminNote}
                </div>
              )}
            </div>

            {activePayout.receiptUrl && (
              <div className="space-y-1.5">
                <p className="text-xs font-extrabold text-slate-700">{lang === 'ar' ? 'صورة إيصال التحويل للبلوجر:' : 'Payout Receipt Screenshot:'}</p>
                <AuthImage src={activePayout.receiptUrl} alt={`Payout #${activePayout.id} receipt`} />
              </div>
            )}

            {activePayout.status === 'PENDING' && (
              <div className="space-y-3 pt-3 border-t border-slate-200">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'ar' ? 'رقم مرجع التحويل (مطلوب عند تأكيد الدفع)' : 'Transfer Reference (required to mark paid)'}
                  </label>
                  <input
                    value={payoutRef}
                    onChange={(e) => setPayoutRef(e.target.value)}
                    placeholder="IP-123456"
                    dir="ltr"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm"
                  />
                </div>

                <div>
                  <label
                    aria-busy={uploadingReceipt || undefined}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-dashed border-slate-300 text-xs font-bold text-slate-700 ${
                      uploadingReceipt ? 'opacity-70 cursor-not-allowed pointer-events-none' : 'hover:bg-slate-50 cursor-pointer'
                    }`}
                  >
                    {uploadingReceipt ? <Spinner className="w-4 h-4 text-[#0F4C5C]" /> : <Upload className="w-4 h-4 text-[#0F4C5C]" />}
                    <span>
                      {uploadingReceipt
                        ? lang === 'ar'
                          ? 'جاري رفع الإيصال...'
                          : 'Uploading receipt...'
                        : payoutReceiptUrl
                          ? lang === 'ar'
                            ? 'تم إرفاق صورة إيصال الدفع ✓'
                            : 'Receipt Attached ✓'
                          : lang === 'ar'
                            ? 'إرفاق صورة إيصال التحويل للبلوجر (اختياري)'
                            : 'Attach Payout Receipt Screenshot (optional)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingReceipt}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        void uploadPayoutReceipt(file);
                      }}
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'ar' ? 'ملاحظة الإدارة (إجبارية في حالة الرفض)' : 'Admin Note (required if rejecting)'}
                  </label>
                  <input
                    value={payoutNote}
                    onChange={(e) => setPayoutNote(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                {actionErr && <p className="text-xs font-bold text-rose-600">{actionErr}</p>}

                <div className="flex flex-wrap gap-2">
                  <LoadingButton
                    loading={submittingAction === 'approve'}
                    disabled={submittingAction !== null || uploadingReceipt}
                    loadingText={lang === 'ar' ? 'جاري التأكيد...' : 'Confirming...'}
                    onClick={() => void submitPayoutReview(true)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs font-extrabold"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'تأكيد إتمام التحويل' : 'Mark Paid'}</span>
                  </LoadingButton>
                  <LoadingButton
                    loading={submittingAction === 'reject'}
                    disabled={submittingAction !== null}
                    loadingText={lang === 'ar' ? 'جاري الرفض...' : 'Rejecting...'}
                    onClick={() => void submitPayoutReview(false)}
                    className="py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'رفض وإرجاع الرصيد' : 'Reject & Unlock'}</span>
                  </LoadingButton>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
