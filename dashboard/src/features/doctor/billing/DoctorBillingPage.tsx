import { useEffect, useState } from 'react';
import { Eye, Image as ImageIcon, MessageCircle, Upload, X } from 'lucide-react';
import { AuthImage } from '../../../components/common/AuthImage';
import { SupportBanner } from '../../../components/common/SupportBanner';
import { StatusBadge } from '../../../components/ui/StatusBadge';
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
}

export function DoctorBillingPage() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const { supportWhatsappPhone } = usePublicPlatformConfig();
  const cur = tCurrency(lang);
  const [info, setInfo] = useState<Instructions | null>(null);
  const [list, setList] = useState<ClinicSettlement[]>([]);
  const [selected, setSelected] = useState<ClinicSettlement | null>(null);

  const [amount, setAmount] = useState('');
  const [settlementType, setSettlementType] = useState<'DEBT_PAYMENT' | 'PREPAID_TOPUP'>('DEBT_PAYMENT');
  const [paymentMethod, setPaymentMethod] = useState<'INSTAPAY' | 'E_WALLET'>('INSTAPAY');
  const [senderAccount, setSenderAccount] = useState('');
  const [transferReference, setTransferReference] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string; waUrl?: string } | null>(null);

  const load = () => {
    api.get<ApiResponse<Instructions>>('/api/v1/doctor/settlements/instructions').then((r) => setInfo(r.data.data));
    api.get<ApiResponse<ClinicSettlement[]>>('/api/v1/doctor/settlements').then((r) => setList(r.data.data));
  };

  useEffect(load, []);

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
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-[#0F4C5C]">
        {lang === 'ar' ? 'الشحن وتسوية العمولات (إنستاباي / المحافظ الإلكترونية)' : 'Billing & Settlements (InstaPay / E-Wallets)'}
      </h1>

      {info && (
        <div className="grid sm:grid-cols-2 gap-4">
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
      )}

      <form onSubmit={submit} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="font-extrabold text-[#0F4C5C]">
          {lang === 'ar' ? 'تسجيل تحويل جديد (إرفاق الإيصال مطلوب)' : 'Submit Transfer Proof (Receipt Required)'}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input type="number" required min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={lang === 'ar' ? 'المبلغ المحوّل (ج.م) *' : 'Transfer Amount (EGP) *'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as 'INSTAPAY' | 'E_WALLET')} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white">
            <option value="INSTAPAY">{lang === 'ar' ? 'إنستاباي' : 'InstaPay'}</option>
            <option value="E_WALLET">{lang === 'ar' ? 'محفظة إلكترونية' : 'E-Wallet'}</option>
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
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#0F4C5C]/40 bg-[#EAF4F6]/40 hover:bg-[#EAF4F6] text-xs font-bold text-[#0F4C5C] cursor-pointer">
            <Upload className="w-4 h-4" />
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
        <button type="submit" disabled={uploading} className="px-6 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold disabled:opacity-60">
          {lang === 'ar' ? 'إرسال التحويل للمراجعة' : 'Submit Transfer for Review'}
        </button>
      </form>

      <SupportBanner
        titleAr="مشكلة في التسوية أو التحويل؟ تواصل مع الدعم الفني"
        titleEn="Settlement or transfer issue? Contact Refira Support"
        subtitleAr="لو واجهتك أي مشكلة في رفع الإيصال أو مراجعة التسوية أو حساب المديونية، كلمنا مباشرة على واتساب أو التليفون."
        subtitleEn="If you face any issue with receipts, settlement review, or balances, reach us directly on WhatsApp or phone."
        whatsappMessage={`مرحباً دعم ريفيرا، أنا د. ${user?.fullName || ''}، أحتاج مساعدة بخصوص التسويات والفواتير في حساب العيادة.`}
      />

      <div className="grid gap-3">
        {list.map((s) => (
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
              {s.adminNote && <p className="text-xs text-rose-600 mt-0.5">{s.adminNote}</p>}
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
            </div>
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
