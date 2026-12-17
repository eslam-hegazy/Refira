import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useLanguage } from '../../../app/providers/LanguageContext';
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
  const { lang } = useLanguage();
  const [info, setInfo] = useState<Instructions | null>(null);
  const minSettlement = info?.minSettlementAmount ?? 100;
  const maxSettlement = info?.maxSettlementAmount ?? 50000;
  const [list, setList] = useState<ClinicSettlement[]>([]);
  const [amount, setAmount] = useState('');
  const [settlementType, setSettlementType] = useState<'DEBT_PAYMENT' | 'PREPAID_TOPUP'>('DEBT_PAYMENT');
  const [paymentMethod, setPaymentMethod] = useState<'INSTAPAY' | 'E_WALLET'>('INSTAPAY');
  const [transferReference, setTransferReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = () => {
    api.get<ApiResponse<Instructions>>('/api/v1/doctor/settlements/instructions').then((r) => setInfo(r.data.data));
    api.get<ApiResponse<ClinicSettlement[]>>('/api/v1/doctor/settlements').then((r) => setList(r.data.data));
  };

  useEffect(load, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed < minSettlement) {
      setFeedback({
        type: 'err',
        text:
          lang === 'ar'
            ? `الحد الأدنى لمبلغ التسوية أو الشحن هو ${minSettlement} جنيه`
            : `Minimum settlement / top-up amount is ${minSettlement} EGP`,
      });
      return;
    }
    if (parsed > maxSettlement) {
      setFeedback({
        type: 'err',
        text:
          lang === 'ar'
            ? `الحد الأقصى للتحويل الواحد هو ${maxSettlement} جنيه`
            : `Maximum single transfer amount is ${maxSettlement} EGP`,
      });
      return;
    }
    if (transferReference.trim().length < 3) {
      setFeedback({
        type: 'err',
        text:
          lang === 'ar'
            ? 'يرجى إدخال رقم مرجع التحويل بشكل صحيح (3 أحرف على الأقل)'
            : 'Please enter a valid transfer reference (at least 3 characters)',
      });
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/api/v1/doctor/settlements', {
        amount: parsed,
        settlementType,
        paymentMethod,
        transferReference: transferReference.trim(),
      });
      setAmount('');
      setTransferReference('');
      setFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم إرسال إيصال التحويل للإدارة للمراجعة والاعتماد'
            : 'Transfer receipt submitted for admin review',
      });
      load();
    } catch (err) {
      setFeedback({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-[#0F4C5C]">
        {lang === 'ar'
          ? 'الشحن وتسوية العمولات (InstaPay / المحافظ الإلكترونية)'
          : 'Billing & Settlements (InstaPay / E-Wallets)'}
      </h1>

      {info && (
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="bg-[#0F4C5C] text-white rounded-2xl p-5 space-y-2">
            <p className="text-xs text-white/75">
              {lang === 'ar' ? 'حسابات التحويل الرسمية لمنصة ريفيرا' : 'Official Refira Transfer Accounts'}
            </p>
            <p className="text-sm font-bold">
              InstaPay: <span className="font-mono text-[#FCD34D]">{info.instaPayAccount}</span>
            </p>
            <p className="text-sm font-bold">
              {lang === 'ar' ? 'محفظة إلكترونية:' : 'E-Wallet:'}{' '}
              <span className="font-mono text-[#FCD34D]">{info.eWalletNumber}</span>
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1.5">
            <p className="text-xs text-slate-500">{lang === 'ar' ? 'المديونية الحالية' : 'Current Debt'}</p>
            <p className="text-2xl font-black text-rose-700">{info.currentDebt} EGP</p>
            <p className="text-xs text-slate-500">
              {lang === 'ar' ? 'الرصيد المقدم:' : 'Prepaid:'} <strong>{info.prepaidBalance} EGP</strong> •{' '}
              {lang === 'ar' ? 'الحد الائتماني الأقصى:' : 'Credit Limit:'} <strong>{info.creditLimit} EGP</strong>
            </p>
            {info.currentDebt >= info.creditLimit && info.creditLimit > 0 && (
              <p className="text-xs font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg">
                {lang === 'ar'
                  ? 'وصلت العيادة للحد الائتماني — يرجى سداد المديونية لاستمرار ظهور العروض.'
                  : 'Credit limit reached — please settle debt to keep offers active.'}
              </p>
            )}
          </div>
        </div>
      )}

      <form onSubmit={submit} noValidate className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-extrabold text-[#0F4C5C]">
            {lang === 'ar' ? 'تسجيل تحويل جديد' : 'Submit Transfer Receipt'}
          </h2>
          {info && info.currentDebt > 0 && (
            <button
              type="button"
              onClick={() => {
                setSettlementType('DEBT_PAYMENT');
                setAmount(String(info.currentDebt));
              }}
              className="text-xs font-extrabold text-[#0F4C5C] bg-[#EAF4F6] hover:bg-[#d8ecef] px-3 py-1.5 rounded-lg cursor-pointer"
            >
              {lang === 'ar'
                ? `سداد كامل المديونية (${info.currentDebt} ج.م)`
                : `Pay Full Debt (${info.currentDebt} EGP)`}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-[#0F4C5C] bg-[#EAF4F6]/70 border border-[#0F4C5C]/15 px-3.5 py-2.5 rounded-xl">
          <Info className="w-4 h-4 shrink-0" />
          <span>
            {lang === 'ar'
              ? `حدود التحويل: من ${minSettlement} ج.م حتى ${maxSettlement} ج.م • أي فائض فوق المديونية يُضاف تلقائياً لرصيدك المقدم.`
              : `Transfer limits: ${minSettlement} EGP – ${maxSettlement} EGP • Any surplus above debt is credited to your prepaid balance.`}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="number"
            required
            min={minSettlement}
            max={maxSettlement}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={lang === 'ar' ? 'المبلغ (جنيه)' : 'Amount (EGP)'}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300"
          />
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as 'INSTAPAY' | 'E_WALLET')}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white"
          >
            <option value="INSTAPAY">InstaPay</option>
            <option value="E_WALLET">{lang === 'ar' ? 'محفظة إلكترونية' : 'E-Wallet'}</option>
          </select>
          <select
            value={settlementType}
            onChange={(e) => setSettlementType(e.target.value as 'DEBT_PAYMENT' | 'PREPAID_TOPUP')}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white"
          >
            <option value="DEBT_PAYMENT">{lang === 'ar' ? 'سداد عمولات' : 'Debt Payment'}</option>
            <option value="PREPAID_TOPUP">{lang === 'ar' ? 'شحن رصيد مقدم' : 'Prepaid Top-up'}</option>
          </select>
          <input
            required
            value={transferReference}
            onChange={(e) => setTransferReference(e.target.value)}
            placeholder={lang === 'ar' ? 'رقم مرجع التحويل' : 'Transfer Reference'}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300"
          />
        </div>

        {feedback && (
          <div
            role="alert"
            className={`flex items-center gap-2 text-xs font-bold px-3.5 py-2.5 rounded-xl ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-60 text-slate-950 font-extrabold cursor-pointer"
        >
          {submitting
            ? lang === 'ar'
              ? 'جاري الإرسال...'
              : 'Submitting...'
            : lang === 'ar'
              ? 'إرسال للمراجعة'
              : 'Submit Settlement'}
        </button>
      </form>

      <div className="grid gap-3">
        {list.map((s) => (
          <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-extrabold text-slate-900">
                  {s.amount} EGP ({s.paymentMethod})
                </p>
                <p className="text-xs text-slate-500">
                  Ref: {s.transferReference} • {s.settlementType}
                </p>
              </div>
              <StatusBadge status={s.status} />
            </div>
            {s.status === 'REJECTED' && (
              <div className="flex items-start gap-2 text-xs font-bold text-rose-800 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>
                  {lang === 'ar' ? 'سبب الرفض: ' : 'Rejection reason: '}
                  {s.adminNote ||
                    (lang === 'ar'
                      ? 'تعذر التحقق من مرجع التحويل، يرجى مراجعة الرقم وإعادة الإرسال.'
                      : 'Could not verify transfer reference. Please double-check and resubmit.')}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
