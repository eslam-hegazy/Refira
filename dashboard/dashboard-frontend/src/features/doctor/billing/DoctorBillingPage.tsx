import { useEffect, useState } from 'react';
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
}

export function DoctorBillingPage() {
  const { lang } = useLanguage();
  const [info, setInfo] = useState<Instructions | null>(null);
  const [list, setList] = useState<ClinicSettlement[]>([]);
  const [amount, setAmount] = useState('');
  const [settlementType, setSettlementType] = useState<'DEBT_PAYMENT' | 'PREPAID_TOPUP'>('DEBT_PAYMENT');
  const [paymentMethod, setPaymentMethod] = useState<'INSTAPAY' | 'E_WALLET'>('INSTAPAY');
  const [transferReference, setTransferReference] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    api.get<ApiResponse<Instructions>>('/api/v1/doctor/settlements/instructions').then((r) => setInfo(r.data.data));
    api.get<ApiResponse<ClinicSettlement[]>>('/api/v1/doctor/settlements').then((r) => setList(r.data.data));
  };

  useEffect(load, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await api.post('/api/v1/doctor/settlements', {
        amount: Number(amount),
        settlementType,
        paymentMethod,
        transferReference,
      });
      setAmount('');
      setTransferReference('');
      setMsg(lang === 'ar' ? 'تم إرسال طلب التسوية للمراجعة' : 'Settlement submitted for review');
      load();
    } catch (err) {
      setMsg(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-[#0F4C5C]">
        {lang === 'ar' ? 'الشحن وتسوية العمولات (InstaPay / المحافظ الإلكترونية)' : 'Billing & Settlements (InstaPay / E-Wallets)'}
      </h1>

      {info && (
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="bg-[#0F4C5C] text-white rounded-2xl p-5 space-y-2">
            <p className="text-xs text-white/75">{lang === 'ar' ? 'حسابات التحويل الرسمية لمنصة ريفيرا' : 'Official Refira Transfer Accounts'}</p>
            <p className="text-sm font-bold">InstaPay: <span className="font-mono text-[#FCD34D]">{info.instaPayAccount}</span></p>
            <p className="text-sm font-bold">{lang === 'ar' ? 'محفظة إلكترونية:' : 'E-Wallet:'} <span className="font-mono text-[#FCD34D]">{info.eWalletNumber}</span></p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
            <p className="text-xs text-slate-500">{lang === 'ar' ? 'المديونية الحالية' : 'Current Debt'}</p>
            <p className="text-2xl font-black text-rose-700">{info.currentDebt} EGP</p>
            <p className="text-xs text-slate-500">
              {lang === 'ar' ? 'الرصيد المقدم:' : 'Prepaid:'} <strong>{info.prepaidBalance} EGP</strong> • {lang === 'ar' ? 'الحد الائتماني:' : 'Limit:'} {info.creditLimit} EGP
            </p>
          </div>
        </div>
      )}

      <form onSubmit={submit} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="font-extrabold text-[#0F4C5C]">
          {lang === 'ar' ? 'تسجيل تحويل جديد' : 'Submit Transfer Receipt'}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input type="number" required min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={lang === 'ar' ? 'المبلغ (جنيه)' : 'Amount (EGP)'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as 'INSTAPAY' | 'E_WALLET')} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white">
            <option value="INSTAPAY">InstaPay</option>
            <option value="E_WALLET">{lang === 'ar' ? 'محفظة إلكترونية' : 'E-Wallet'}</option>
          </select>
          <select value={settlementType} onChange={(e) => setSettlementType(e.target.value as 'DEBT_PAYMENT' | 'PREPAID_TOPUP')} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white">
            <option value="DEBT_PAYMENT">{lang === 'ar' ? 'سداد عمولات' : 'Debt Payment'}</option>
            <option value="PREPAID_TOPUP">{lang === 'ar' ? 'شحن رصيد مقدم' : 'Prepaid Top-up'}</option>
          </select>
          <input required value={transferReference} onChange={(e) => setTransferReference(e.target.value)} placeholder={lang === 'ar' ? 'رقم مرجع التحويل' : 'Transfer Reference'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
        </div>
        {msg && <p className="text-xs font-bold text-[#0F4C5C]">{msg}</p>}
        <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#F59E0B] text-slate-950 font-extrabold">
          {lang === 'ar' ? 'إرسال للمراجعة' : 'Submit Settlement'}
        </button>
      </form>

      <div className="grid gap-3">
        {list.map((s) => (
          <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="font-extrabold text-slate-900">{s.amount} EGP ({s.paymentMethod})</p>
              <p className="text-xs text-slate-500">Ref: {s.transferReference} • {s.settlementType}</p>
            </div>
            <StatusBadge status={s.status} />
          </div>
        ))}
      </div>
    </div>
  );
}
