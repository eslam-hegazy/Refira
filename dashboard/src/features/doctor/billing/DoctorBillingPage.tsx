import { useEffect, useState } from 'react';
import { AlertCircle, Eye, Image as ImageIcon, MessageCircle, Upload, X } from 'lucide-react';
import { AuthImage } from '../../../components/common/AuthImage';
import { SupportBanner } from '../../../components/common/SupportBanner';
import { SavedWalletDropdown, SavedWalletsManager, useSavedWallets } from '../../../components/common/SavedWalletsSection';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Pagination, paginateSlice } from '../../../components/ui/Pagination';
import { Skeleton, SkeletonGroup } from '../../../components/ui/Skeleton';
import { LoadingButton, Spinner } from '../../../components/ui/Spinner';
import { useAuth } from '../../../app/providers/AuthContext';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { tCurrency, tPaymentMethod, tSettlementType } from '../../../lib/i18n/labels';
import { compressImageForUpload } from '../../../lib/utils/imageCompress';
import { buildSupportWhatsappUrl, usePublicPlatformConfig } from '../../../lib/utils/supportWhatsapp';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, ClinicSettlement } from '../../../services/api/types';

interface Instructions {
  instaPayAccount: string;
  eWalletNumber: string;
  currentDebt: number;
  prepaidBalance: number;
  creditLimit: number;
  minSettlementAmount?: number;
  maxSettlementAmount?: number;
}

export function DoctorBillingPage() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const { supportWhatsappPhone } = usePublicPlatformConfig();
  const { wallets: savedWallets, persist: saveWallets } = useSavedWallets();
  const cur = tCurrency(lang);
  const [info, setInfo] = useState<Instructions | null>(null);
  const [loadingInfo, setLoadingInfo] = useState(true);
  const [list, setList] = useState<ClinicSettlement[]>([]);
  const [page, setPage] = useState(0);
  const [loadingList, setLoadingList] = useState(true);
  const [selected, setSelected] = useState<ClinicSettlement | null>(null);

  const [amount, setAmount] = useState('');
  const [settlementType, setSettlementType] = useState<'DEBT_PAYMENT' | 'PREPAID_TOPUP'>('DEBT_PAYMENT');
  const [paymentMethod, setPaymentMethod] = useState<'INSTAPAY' | 'E_WALLET'>('INSTAPAY');
  const [senderAccount, setSenderAccount] = useState('');
  const [transferReference, setTransferReference] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string; waUrl?: string } | null>(null);

  const load = (showSkeleton = false) => {
    if (showSkeleton) {
      setLoadingInfo(true);
      setLoadingList(true);
    }
    api
      .get<ApiResponse<Instructions>>('/api/v1/doctor/settlements/instructions')
      .then((r) => setInfo(r.data.data))
      .catch(() => {})
      .finally(() => setLoadingInfo(false));
    api
      .get<ApiResponse<ClinicSettlement[]>>('/api/v1/doctor/settlements')
      .then((r) => setList(r.data.data))
      .catch(() => {})
      .finally(() => setLoadingList(false));
  };

  useEffect(() => {
    load(true);
  }, []);

  const handleReceiptUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setMsg(null);
    try {
      const prepared = await compressImageForUpload(file);
      const form = new FormData();
      form.append('file', prepared);
      const res = await api.post<ApiResponse<{ url: string }>>('/api/v1/uploads/receipts', form);
      setReceiptUrl(res.data.data.url);
      setMsg({ type: 'ok', text: lang === 'ar' ? 'تم ضغط ورفع صورة إيصال التحويل بنجاح ✓' : 'Transfer receipt compressed & uploaded ✓' });
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || uploading) return;
    setMsg(null);
    if (!receiptUrl) {
      setMsg({
        type: 'err',
        text: lang === 'ar'
          ? 'يرجى إرفاق صورة (سكرين شوت) إيصال التحويل أولاً قبل الإرسال'
          : 'Please attach a screenshot of the transfer receipt before submitting',
      });
      return;
    }
    const numAmt = Number(amount);
    const minSett = Number(info?.minSettlementAmount ?? 0);
    const maxSett = Number(info?.maxSettlementAmount ?? 0);
    if (!Number.isFinite(numAmt) || numAmt <= 0) {
      setMsg({ type: 'err', text: lang === 'ar' ? 'يرجى إدخال مبلغ صحيح أكبر من 0' : 'Please enter a valid amount greater than 0' });
      return;
    }
    if (minSett > 0 && numAmt < minSett) {
      setMsg({
        type: 'err',
        text: lang === 'ar'
          ? `الحد الأدنى لمبلغ التسوية أو الشحن هو ${minSett} ${cur}.`
          : `Minimum settlement/top-up amount is ${minSett} ${cur}.`,
      });
      return;
    }
    if (maxSett > 0 && numAmt > maxSett) {
      setMsg({
        type: 'err',
        text: lang === 'ar'
          ? `الحد الأقصى لمبلغ التسوية أو الشحن في الطلب الواحد هو ${maxSett} ${cur}.`
          : `Maximum settlement/top-up amount per request is ${maxSett} ${cur}.`,
      });
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/api/v1/doctor/settlements', {
        amount: Number(amount),
        settlementType,
        paymentMethod,
        senderAccount,
        transferReference,
        receiptUrl,
      });
      const sentAmount = amount;
      const sentMethod = paymentMethod === 'INSTAPAY' ? 'إنستاباي' : 'محفظة إلكترونية';
      const sentRef = transferReference;
      setAmount('');
      setSenderAccount('');
      setTransferReference('');
      setReceiptUrl('');
      const waText = `مرحباً دعم ريفيرا، أنا د. ${user?.fullName || ''}، قمت بإرسال طلب تسوية مالية بمبلغ ${sentAmount} ج.م عبر ${sentMethod} (رقم المرجع: ${sentRef}) ومرفق صورة الإيصال، ومنتظر تأكيد ومراجعة الأدمن.`;
      setMsg({
        type: 'ok',
        text: lang === 'ar'
          ? 'تم إرسال طلب التسوية مع الإيصال للمراجعة ✓ — اضغط الزر لإبلاغ الدعم فوراً على واتساب'
          : 'Settlement & receipt submitted ✓ — click below to notify support on WhatsApp',
        waUrl: buildSupportWhatsappUrl(supportWhatsappPhone, waText),
      });
      load();
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const paginated = paginateSlice(list, page, 10);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-[#0F4C5C]">
        {lang === 'ar' ? 'الشحن وتسوية العمولات (إنستاباي / المحافظ الإلكترونية)' : 'Billing & Settlements (InstaPay / E-Wallets)'}
      </h1>

      {loadingInfo ? (
        <SkeletonGroup className="grid sm:grid-cols-2 gap-4" label={lang === 'ar' ? 'جاري تحميل بيانات الحساب...' : 'Loading billing info...'}>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
            <Skeleton className="h-3 w-48" />
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-4 w-52" />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-7 w-36" />
            <Skeleton className="h-3 w-56" />
          </div>
        </SkeletonGroup>
      ) : info ? (
        <div className="grid sm:grid-cols-2 gap-4 rf-fade-in">
          <div className="bg-[#0F4C5C] text-white rounded-2xl p-5 space-y-2">
            <p className="text-xs text-white/75">{lang === 'ar' ? 'حسابات التحويل الرسمية لمنصة ريفيرا' : 'Official Refira Transfer Accounts'}</p>
            <p className="text-sm font-bold">{lang === 'ar' ? 'إنستاباي:' : 'InstaPay:'} <span className="font-mono text-[#FCD34D]" dir="ltr">{info.instaPayAccount}</span></p>
            <p className="text-sm font-bold">{lang === 'ar' ? 'محفظة إلكترونية:' : 'E-Wallet:'} <span className="font-mono text-[#FCD34D]" dir="ltr">{info.eWalletNumber}</span></p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
            <p className="text-xs text-slate-500">{lang === 'ar' ? 'المديونية الحالية' : 'Current Debt'}</p>
            <p className="text-2xl font-black text-rose-700">{info.currentDebt} {cur}</p>
            <p className="text-xs text-slate-500">
              {lang === 'ar' ? 'الرصيد المقدم:' : 'Prepaid:'} <strong>{info.prepaidBalance} {cur}</strong> • {lang === 'ar' ? 'الحد الائتماني:' : 'Limit:'} {info.creditLimit} {cur}
            </p>
          </div>
        </div>
      ) : null}

      <SavedWalletsManager wallets={savedWallets} onSave={saveWallets} />

      <form onSubmit={submit} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-extrabold text-[#0F4C5C]">
            {lang === 'ar' ? 'تسجيل تحويل جديد (إرفاق الإيصال مطلوب)' : 'Submit Transfer Proof (Receipt Required)'}
          </h2>
          {info && (Number(info.minSettlementAmount ?? 0) > 0 || Number(info.maxSettlementAmount ?? 0) > 0) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {Number(info.minSettlementAmount ?? 0) > 0 && (
                <span className="px-2.5 py-1 rounded-lg bg-[#EAF4F6] text-[#0F4C5C] font-bold">
                  {lang === 'ar' ? `الحد الأدنى للتحويل: ${info.minSettlementAmount} ${cur}` : `Min transfer: ${info.minSettlementAmount} ${cur}`}
                </span>
              )}
              {Number(info.maxSettlementAmount ?? 0) > 0 && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                  {lang === 'ar' ? `الحد الأقصى للتحويل: ${info.maxSettlementAmount} ${cur}` : `Max transfer: ${info.maxSettlementAmount} ${cur}`}
                </span>
              )}
            </div>
          )}
        </div>
        <SavedWalletDropdown
          wallets={savedWallets}
          onSelect={(w) => {
            setPaymentMethod(w.method);
            setSenderAccount(w.account);
          }}
        />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input type="number" step="0.01" required min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={lang === 'ar' ? 'المبلغ المحوّل (ج.م) *' : 'Transfer Amount (EGP) *'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as 'INSTAPAY' | 'E_WALLET')} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white">
            <option value="INSTAPAY">{lang === 'ar' ? 'إنستاباي (InstaPay)' : 'InstaPay'}</option>
            <option value="E_WALLET">{lang === 'ar' ? 'فودافون كاش / محفظة إلكترونية' : 'Vodafone Cash / E-Wallet'}</option>
          </select>
          <select value={settlementType} onChange={(e) => setSettlementType(e.target.value as 'DEBT_PAYMENT' | 'PREPAID_TOPUP')} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white">
            <option value="DEBT_PAYMENT">{lang === 'ar' ? 'سداد عمولات' : 'Debt Payment'}</option>
            <option value="PREPAID_TOPUP">{lang === 'ar' ? 'شحن رصيد مقدم' : 'Prepaid Top-up'}</option>
          </select>
          <input
            required
            value={senderAccount}
            onChange={(e) => setSenderAccount(e.target.value)}
            placeholder={
              paymentMethod === 'INSTAPAY'
                ? lang === 'ar'
                  ? 'حساب إنستاباي المُحوِّل منه *'
                  : 'Sender InstaPay Address *'
                : lang === 'ar'
                  ? 'رقم المحفظة المُحوِّل منها *'
                  : 'Sender E-Wallet Number *'
            }
            className="px-3.5 py-2.5 rounded-xl border border-slate-300"
          />
          <input
            required
            value={transferReference}
            onChange={(e) => setTransferReference(e.target.value)}
            placeholder={lang === 'ar' ? 'رقم مرجع التحويل (من الإيصال) *' : 'Transfer Reference Number *'}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 sm:col-span-2"
          />
        </div>

        <div className="space-y-3">
          <label className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#0F4C5C]/40 bg-[#EAF4F6]/40 hover:bg-[#EAF4F6] text-xs font-bold text-[#0F4C5C] ${uploading ? 'opacity-70 pointer-events-none cursor-wait' : 'cursor-pointer'}`}>
            {uploading ? <Spinner className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
            <span>
              {uploading
                ? lang === 'ar'
                  ? 'جاري رفع الإيصال...'
                  : 'Uploading receipt...'
                : receiptUrl
                  ? lang === 'ar'
                    ? 'تم إرفاق صورة الإيصال ✓ (اضغط للتغيير)'
                    : 'Receipt Attached ✓ (Click to change)'
                  : lang === 'ar'
                    ? 'إرفاق سكرين شوت إيصال التحويل * (JPG / PNG / WebP)'
                    : 'Attach Transfer Receipt Screenshot * (JPG / PNG / WebP)'}
            </span>
            <input
              type="file"
              accept="image/*"
              disabled={uploading}
              className="hidden"
              onChange={(e) => void handleReceiptUpload(e.target.files?.[0])}
            />
          </label>
          {receiptUrl && (
            <div className="max-w-xs">
              <AuthImage src={receiptUrl} alt="Receipt preview" className="w-full max-h-48 object-contain rounded-xl border border-slate-200 bg-slate-50" />
            </div>
          )}
        </div>

        {msg && (
          <div className={`rounded-xl p-3.5 text-xs font-bold flex flex-wrap items-center justify-between gap-2 ${msg.type === 'ok' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
            <span>{msg.text}</span>
            {msg.waUrl && (
              <a
                href={msg.waUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{lang === 'ar' ? 'إرسال تفاصيل التسوية للدعم (واتساب)' : 'Send Settlement Notice (WhatsApp)'}</span>
              </a>
            )}
          </div>
        )}
        <LoadingButton
          type="submit"
          loading={submitting}
          disabled={uploading}
          loadingText={lang === 'ar' ? 'جاري الإرسال...' : 'Submitting...'}
          className="px-6 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold"
        >
          {lang === 'ar' ? 'إرسال التحويل للمراجعة' : 'Submit Transfer for Review'}
        </LoadingButton>
      </form>

      <SupportBanner
        titleAr="مشكلة في التسوية أو التحويل؟ تواصل مع الدعم الفني"
        titleEn="Settlement or transfer issue? Contact Refira Support"
        subtitleAr="لو واجهتك أي مشكلة في رفع الإيصال أو مراجعة التسوية أو حساب المديونية، كلمنا مباشرة على واتساب أو التليفون."
        subtitleEn="If you face any issue with receipts, settlement review, or balances, reach us directly on WhatsApp or phone."
        whatsappMessage={`مرحباً دعم ريفيرا، أنا د. ${user?.fullName || ''}، أحتاج مساعدة بخصوص التسويات والفواتير في حساب العيادة.`}
      />

      {loadingList ? (
        <SkeletonGroup className="grid gap-3" label={lang === 'ar' ? 'جاري تحميل سجل التحويلات...' : 'Loading settlements...'}>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-2 flex-1 min-w-0">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-3 w-64 max-w-full" />
                <Skeleton className="h-2.5 w-32" />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Skeleton className="h-7 w-24 rounded-lg" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            </div>
          ))}
        </SkeletonGroup>
      ) : (
        <div className="space-y-3 rf-fade-in">
          <div className="grid gap-3">
            {paginated.slice.map((s) => (
            <div
              key={s.id}
              onClick={() => setSelected(s)}
              className="bg-white rounded-2xl border border-slate-200 hover:border-[#0F4C5C]/40 p-4 flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-colors"
            >
              <div className="space-y-0.5">
                <p className="font-extrabold text-slate-900">
                  {s.amount} {cur} ({tPaymentMethod(s.paymentMethod, lang)})
                </p>
                <p className="text-xs text-slate-500">
                  {lang === 'ar' ? 'مرجع:' : 'Ref:'} <span className="font-mono">{s.transferReference}</span>
                  {s.senderAccount ? ` • ${lang === 'ar' ? 'من:' : 'From:'} ${s.senderAccount}` : ''}
                  {' • '}{tSettlementType(s.settlementType, lang)}
                </p>
                <p className="text-[11px] text-slate-400">{new Date(s.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}</p>
                {s.status === 'APPROVED' && (Number(s.bloggerReleasedAmount ?? 0) > 0 || Number(s.platformShareAmount ?? 0) > 0) && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {lang === 'ar'
                        ? `تم تحريره للبلوجر: ${s.bloggerReleasedAmount ?? 0} ${cur}`
                        : `Released to Blogger: ${s.bloggerReleasedAmount ?? 0} ${cur}`}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-[#EAF4F6] text-[#0F4C5C] border border-[#0F4C5C]/20">
                      {lang === 'ar'
                        ? `حصة المنصة: ${s.platformShareAmount ?? 0} ${cur}`
                        : `Platform Share: ${s.platformShareAmount ?? 0} ${cur}`}
                    </span>
                  </div>
                )}
                {s.status === 'REJECTED' ? (
                  <div className="mt-1.5 inline-flex items-start gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      {lang === 'ar' ? 'سبب الرفض: ' : 'Rejection reason: '}
                      {s.adminNote || (lang === 'ar' ? 'تم رفض التحويل من الإدارة، يرجى مراجعة البيانات أو الإيصال.' : 'Transfer rejected by admin, please review receipt/details.')}
                    </span>
                  </div>
                ) : s.adminNote ? (
                  <p className="text-xs text-slate-600 mt-0.5">{s.adminNote}</p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                {s.receiptUrl && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EAF4F6] text-[#0F4C5C] text-xs font-bold">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'إيصال مرفق' : 'Receipt'}</span>
                  </span>
                )}
                <StatusBadge status={s.status} />
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0F4C5C]">
                  <Eye className="w-4 h-4" />
                </span>
              </div>
            </div>
          ))}
          </div>
          <Pagination
            page={paginated.page}
            totalPages={paginated.totalPages}
            totalElements={paginated.totalElements}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Settlement Details Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0F4C5C]">
                {lang === 'ar' ? `تفاصيل التحويل #${selected.id}` : `Transfer #${selected.id} Details`}
              </h3>
              <button type="button" onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div><span className="text-slate-500">{lang === 'ar' ? 'المبلغ:' : 'Amount:'}</span><p className="font-extrabold text-slate-900 text-sm">{selected.amount} {cur}</p></div>
              <div><span className="text-slate-500">{lang === 'ar' ? 'الحالة:' : 'Status:'}</span><div className="mt-0.5"><StatusBadge status={selected.status} /></div></div>
              <div><span className="text-slate-500">{lang === 'ar' ? 'طريقة التحويل:' : 'Method:'}</span><p className="font-bold">{tPaymentMethod(selected.paymentMethod, lang)}</p></div>
              <div><span className="text-slate-500">{lang === 'ar' ? 'نوع العملية:' : 'Type:'}</span><p className="font-bold">{tSettlementType(selected.settlementType, lang)}</p></div>
              <div><span className="text-slate-500">{lang === 'ar' ? 'الحساب المُحوِّل منه:' : 'Sender Account:'}</span><p className="font-mono font-bold" dir="ltr">{selected.senderAccount ?? '—'}</p></div>
              <div><span className="text-slate-500">{lang === 'ar' ? 'رقم المرجع:' : 'Reference:'}</span><p className="font-mono font-bold" dir="ltr">{selected.transferReference}</p></div>
              {selected.status === 'APPROVED' && (Number(selected.bloggerReleasedAmount ?? 0) > 0 || Number(selected.platformShareAmount ?? 0) > 0) && (
                <>
                  <div>
                    <span className="text-slate-500">{lang === 'ar' ? 'عمولة البلوجر المُحرّرة:' : 'Blogger Released:'}</span>
                    <p className="font-extrabold text-emerald-700">{selected.bloggerReleasedAmount ?? 0} {cur}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">{lang === 'ar' ? 'حصة منصة ريفيرا:' : 'Platform Share:'}</span>
                    <p className="font-extrabold text-[#0F4C5C]">{selected.platformShareAmount ?? 0} {cur}</p>
                  </div>
                </>
              )}
            </div>
            {selected.status === 'REJECTED' && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {lang === 'ar' ? 'سبب الرفض: ' : 'Rejection reason: '}
                  {selected.adminNote || (lang === 'ar' ? 'تم رفض التحويل من الإدارة، يرجى التأكد من الإيصال والبيانات.' : 'Rejected by admin.')}
                </span>
              </div>
            )}
            {selected.receiptUrl ? (
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-slate-700">{lang === 'ar' ? 'صورة إيصال التحويل:' : 'Receipt Screenshot:'}</p>
                <AuthImage src={selected.receiptUrl} alt={`Receipt #${selected.id}`} />
              </div>
            ) : (
              <p className="text-xs text-slate-500 text-center py-4 bg-slate-50 rounded-xl">
                {lang === 'ar' ? 'لا توجد صورة إيصال مرفقة لهذا التحويل' : 'No receipt image attached'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
