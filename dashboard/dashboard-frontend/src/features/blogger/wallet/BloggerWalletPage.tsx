import { useEffect, useState } from 'react';
import { Clock, Lock, Wallet as WalletIcon } from 'lucide-react';
import { StatCard } from '../../../components/ui/StatCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, PayoutRequest, Wallet } from '../../../services/api/types';

export function BloggerWalletPage() {
  const { lang } = useLanguage();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'INSTAPAY' | 'E_WALLET'>('INSTAPAY');
  const [destinationAccount, setDestinationAccount] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    api.get<ApiResponse<Wallet>>('/api/v1/blogger/wallet').then((r) => setWallet(r.data.data));
    api.get<ApiResponse<PayoutRequest[]>>('/api/v1/blogger/payouts').then((r) => setPayouts(r.data.data));
  };

  useEffect(load, []);

  const requestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await api.post('/api/v1/blogger/payouts', {
        amount: Number(amount),
        paymentMethod,
        destinationAccount,
      });
      setAmount('');
      setDestinationAccount('');
      setMsg(lang === 'ar' ? 'تم إرسال طلب السحب وسيتم التحويل خلال 1-2 يوم' : 'Payout requested! Transfer within 1-2 days.');
      load();
    } catch (err) {
      setMsg(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-[#0F4C5C]">
        {lang === 'ar' ? 'المحفظة وطلبات السحب' : 'Wallet & Withdrawals'}
      </h1>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard
          label={lang === 'ar' ? 'الرصيد المتاح للسحب' : 'Available Balance'}
          value={wallet ? `${wallet.availableBalance} EGP` : '—'}
          icon={<WalletIcon className="w-5 h-5" />}
          accent="emerald"
        />
        <StatCard
          label={lang === 'ar' ? 'رصيد معلق (بانتظار تحصيل العيادة)' : 'Pending (Clinic Settlement)'}
          value={wallet ? `${wallet.pendingBalance} EGP` : '—'}
          icon={<Clock className="w-5 h-5" />}
          accent="gold"
        />
        <StatCard
          label={lang === 'ar' ? 'محجوز لطلبات سحب جارية' : 'Locked for Pending Payouts'}
          value={wallet ? `${wallet.lockedBalance} EGP` : '—'}
          sub={wallet ? `${lang === 'ar' ? 'إجمالي المسحوب:' : 'Withdrawn:'} ${wallet.totalWithdrawn} EGP` : undefined}
          icon={<Lock className="w-5 h-5" />}
          accent="teal"
        />
      </div>

      <form onSubmit={requestPayout} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="font-extrabold text-[#0F4C5C]">
          {lang === 'ar' ? 'طلب سحب رصيد (كلي أو جزئي)' : 'Request Partial or Full Withdrawal'}
        </h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <input type="number" required min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={lang === 'ar' ? 'المبلغ المطلوب سحبه (جنيه)' : 'Amount (EGP)'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as 'INSTAPAY' | 'E_WALLET')} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white">
            <option value="INSTAPAY">InstaPay</option>
            <option value="E_WALLET">{lang === 'ar' ? 'محفظة إلكترونية' : 'E-Wallet'}</option>
          </select>
          <input required value={destinationAccount} onChange={(e) => setDestinationAccount(e.target.value)} placeholder={lang === 'ar' ? 'عنوان InstaPay أو رقم المحفظة' : 'InstaPay IPA or Wallet Number'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
        </div>
        {msg && <p className="text-xs font-bold text-[#0F4C5C]">{msg}</p>}
        <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold">
          {lang === 'ar' ? 'تأكيد طلب السحب' : 'Submit Withdrawal Request'}
        </button>
      </form>

      <div className="grid gap-3">
        {payouts.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-extrabold text-slate-900">{p.amount} EGP ({p.paymentMethod})</p>
              <p className="text-xs text-slate-500 font-mono">
                {p.destinationAccount} {p.transferReference ? `• Ref: ${p.transferReference}` : ''}
              </p>
            </div>
            <StatusBadge status={p.status} />
          </div>
        ))}
      </div>
    </div>
  );
}
