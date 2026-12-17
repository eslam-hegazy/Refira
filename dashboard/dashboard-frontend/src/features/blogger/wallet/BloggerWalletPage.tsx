import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Lock,
  Save,
  TrendingUp,
  Wallet as WalletIcon,
} from 'lucide-react';
import { StatCard } from '../../../components/ui/StatCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../../services/api/client';
import type {
  ApiResponse,
  LedgerTransaction,
  PageResponse,
  PayoutRequest,
  Wallet,
} from '../../../services/api/types';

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

export function BloggerWalletPage() {
  const { lang } = useLanguage();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [ledger, setLedger] = useState<LedgerTransaction[]>([]);
  const [activeTab, setActiveTab] = useState<'payouts' | 'ledger'>('payouts');

  // Saved payout wallet form
  const [savedMethod, setSavedMethod] = useState<'INSTAPAY' | 'E_WALLET'>('INSTAPAY');
  const [savedAccount, setSavedAccount] = useState('');
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountFeedback, setAccountFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Withdrawal form
  const [amount, setAmount] = useState('');
  const [accountMode, setAccountMode] = useState<'SAVED' | 'MANUAL'>('MANUAL');
  const [paymentMethod, setPaymentMethod] = useState<'INSTAPAY' | 'E_WALLET'>('INSTAPAY');
  const [destinationAccount, setDestinationAccount] = useState('');
  const [saveAsDefault, setSaveAsDefault] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [wRes, pRes, lRes] = await Promise.all([
        api.get<ApiResponse<Wallet>>('/api/v1/blogger/wallet'),
        api.get<ApiResponse<PayoutRequest[]>>('/api/v1/blogger/payouts'),
        api.get<ApiResponse<PageResponse<LedgerTransaction>>>('/api/v1/blogger/wallet/ledger?size=50'),
      ]);
      const w = wRes.data.data;
      setWallet(w);
      setPayouts(pRes.data.data ?? []);
      setLedger(lRes.data.data?.content ?? []);

      if (w.defaultPaymentMethod && w.defaultDestinationAccount) {
        setSavedMethod(w.defaultPaymentMethod);
        setSavedAccount(w.defaultDestinationAccount);
        setAccountMode((prev) => (prev === 'MANUAL' && !destinationAccount ? 'SAVED' : prev));
      }
    } catch (err) {
      setFeedback({ type: 'err', text: extractErrorMessage(err) });
    }
  }, [destinationAccount]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveDefaultAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountFeedback(null);
    setSavingAccount(true);
    try {
      const res = await api.put<ApiResponse<Wallet>>('/api/v1/blogger/wallet/payout-account', {
        paymentMethod: savedMethod,
        destinationAccount: savedAccount.trim(),
      });
      setWallet(res.data.data);
      setAccountMode('SAVED');
      setAccountFeedback({
        type: 'ok',
        text: lang === 'ar' ? 'تم حفظ بيانات محفظتك الافتراضية بنجاح' : 'Default payout wallet saved!',
      });
    } catch (err) {
      setAccountFeedback({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setSavingAccount(false);
    }
  };

  const requestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFeedback({
        type: 'err',
        text: lang === 'ar' ? 'أدخل مبلغ سحب صحيح' : 'Please enter a valid withdrawal amount',
      });
      return;
    }
    if (parsedAmount < minPayout) {
      setFeedback({
        type: 'err',
        text:
          lang === 'ar'
            ? `لا يمكن إتمام السحب: الحد الأدنى للسحب هو ${minPayout} ج.م`
            : `Cannot withdraw: minimum withdrawal amount is ${minPayout} EGP`,
      });
      return;
    }
    if (parsedAmount > maxPayout) {
      setFeedback({
        type: 'err',
        text:
          lang === 'ar'
            ? `لا يمكن إتمام السحب: الحد الأقصى للسحب الواحد هو ${maxPayout} ج.م`
            : `Cannot withdraw: maximum single withdrawal amount is ${maxPayout} EGP`,
      });
      return;
    }
    if (wallet && parsedAmount > wallet.availableBalance) {
      setFeedback({
        type: 'err',
        text:
          lang === 'ar'
            ? `لا يمكن إتمام السحب: المبلغ المطلوب (${formatMoney(parsedAmount)} ج.م) أكبر من رصيدك المتاح (${formatMoney(wallet.availableBalance)} ج.م)`
            : `Cannot withdraw: requested amount (${formatMoney(parsedAmount)} EGP) exceeds available balance (${formatMoney(wallet.availableBalance)} EGP)`,
      });
      return;
    }

    const usingSaved = accountMode === 'SAVED' && Boolean(wallet?.defaultDestinationAccount);
    if (!usingSaved && !destinationAccount.trim()) {
      setFeedback({
        type: 'err',
        text: lang === 'ar' ? 'أدخل عنوان InstaPay أو رقم المحفظة' : 'Please enter your InstaPay or E-Wallet account',
      });
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/api/v1/blogger/payouts', {
        amount: parsedAmount,
        paymentMethod: usingSaved ? wallet!.defaultPaymentMethod : paymentMethod,
        destinationAccount: usingSaved ? wallet!.defaultDestinationAccount : destinationAccount.trim(),
        saveAsDefault: usingSaved ? false : saveAsDefault,
      });
      setAmount('');
      if (!usingSaved) setDestinationAccount('');
      setFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم إرسال طلب السحب بنجاح وتم حجز المبلغ لحين تأكيد التحويل من الإدارة.'
            : 'Withdrawal request submitted! Amount is locked pending admin transfer.',
      });
      await load();
    } catch (err) {
      setFeedback({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const hasSavedAccount = Boolean(wallet?.defaultPaymentMethod && wallet?.defaultDestinationAccount);
  const minPayout = wallet?.minPayoutAmount ?? 100;
  const maxPayout = wallet?.maxPayoutAmount ?? 10000;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'المحفظة وطلبات السحب' : 'Wallet & Withdrawals'}
        </h1>
        <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-slate-100 text-slate-600">
          {lang === 'ar'
            ? `الحد الأدنى: ${minPayout} ج.م • الحد الأقصى: ${maxPayout} ج.م`
            : `Min: ${minPayout} EGP • Max: ${maxPayout} EGP`}
        </span>
      </div>

      {/* 4 Accurate KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={lang === 'ar' ? 'الرصيد المتاح للسحب' : 'Available Balance'}
          value={wallet ? `${formatMoney(wallet.availableBalance)} EGP` : '—'}
          icon={<WalletIcon className="w-5 h-5" />}
          accent="emerald"
        />
        <StatCard
          label={lang === 'ar' ? 'رصيد معلق (تحصيل العيادة)' : 'Pending (Clinic Settlement)'}
          value={wallet ? `${formatMoney(wallet.pendingBalance)} EGP` : '—'}
          icon={<Clock className="w-5 h-5" />}
          accent="gold"
        />
        <StatCard
          label={lang === 'ar' ? 'محجوز لطلبات سحب جارية' : 'Locked (Pending Payouts)'}
          value={wallet ? `${formatMoney(wallet.lockedBalance)} EGP` : '—'}
          icon={<Lock className="w-5 h-5" />}
          accent="teal"
        />
        <StatCard
          label={lang === 'ar' ? 'إجمالي المسحوب فعلياً' : 'Total Withdrawn'}
          value={wallet ? `${formatMoney(wallet.totalWithdrawn)} EGP` : '—'}
          sub={
            wallet
              ? `${lang === 'ar' ? 'إجمالي الأرباح:' : 'Total Earned:'} ${formatMoney(wallet.totalEarned)} EGP`
              : undefined
          }
          icon={<TrendingUp className="w-5 h-5" />}
          accent="teal"
        />
      </div>

      {/* Saved Payout Wallet Card */}
      <form
        onSubmit={handleSaveDefaultAccount}
        className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="w-5 h-5 text-[#0F4C5C]" />
            <h2 className="font-extrabold text-[#0F4C5C]">
              {lang === 'ar' ? 'محفظة السحب الافتراضية' : 'My Saved Payout Wallet'}
            </h2>
          </div>
          {hasSavedAccount && (
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
              {wallet?.defaultPaymentMethod}: {wallet?.defaultDestinationAccount}
            </span>
          )}
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <select
            value={savedMethod}
            onChange={(e) => setSavedMethod(e.target.value as 'INSTAPAY' | 'E_WALLET')}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white"
          >
            <option value="INSTAPAY">InstaPay</option>
            <option value="E_WALLET">{lang === 'ar' ? 'محفظة إلكترونية (فودافون/اتصالات/أورنج)' : 'E-Wallet (Vodafone/Etisalat/Orange)'}</option>
          </select>
          <input
            required
            dir="ltr"
            value={savedAccount}
            onChange={(e) => setSavedAccount(e.target.value)}
            placeholder={
              savedMethod === 'E_WALLET'
                ? '01012345678'
                : lang === 'ar'
                  ? 'username@instapay أو رقم الموبايل'
                  : 'username@instapay or phone'
            }
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-start"
          />
          <button
            type="submit"
            disabled={savingAccount}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] disabled:opacity-60 text-white font-bold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{lang === 'ar' ? 'حفظ المحفظة' : 'Save Wallet'}</span>
          </button>
        </div>
        {accountFeedback && (
          <div
            className={`flex items-center gap-2 text-xs font-bold px-3.5 py-2.5 rounded-xl ${
              accountFeedback.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {accountFeedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{accountFeedback.text}</span>
          </div>
        )}
      </form>

      {/* Withdrawal Request Form */}
      <form onSubmit={requestPayout} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-extrabold text-[#0F4C5C]">
            {lang === 'ar' ? 'طلب سحب رصيد (كلي أو جزئي)' : 'Request Partial or Full Withdrawal'}
          </h2>
          {wallet && wallet.availableBalance >= minPayout && (
            <button
              type="button"
              onClick={() => setAmount(String(wallet.availableBalance))}
              className="text-xs font-extrabold text-[#0F4C5C] bg-[#EAF4F6] hover:bg-[#d8ecef] px-3 py-1.5 rounded-lg cursor-pointer"
            >
              {lang === 'ar'
                ? `سحب كامل الرصيد (${formatMoney(wallet.availableBalance)} ج.م)`
                : `Withdraw Full (${formatMoney(wallet.availableBalance)} EGP)`}
            </button>
          )}
        </div>

        {/* Prominent Minimum Payout & Available Balance Info Banner */}
        <div
          className={`flex items-center gap-2 text-xs font-bold px-3.5 py-2.5 rounded-xl border ${
            wallet && wallet.availableBalance < minPayout
              ? 'bg-amber-50 text-amber-900 border-amber-200'
              : 'bg-[#EAF4F6]/70 text-[#0F4C5C] border-[#0F4C5C]/15'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            {wallet && wallet.availableBalance < minPayout
              ? lang === 'ar'
                ? `الحد الأدنى للسحب هو ${minPayout} ج.م — رصيدك المتاح حالياً (${formatMoney(wallet.availableBalance)} ج.م) أقل من الحد الأدنى.`
                : `Minimum payout is ${minPayout} EGP — your current available balance (${formatMoney(wallet.availableBalance)} EGP) is below the minimum.`
              : lang === 'ar'
                ? `حدود السحب: من ${minPayout} ج.م حتى ${maxPayout} ج.م للعملية الواحدة • يمكنك السحب على محفظتك المحفوظة أو إدخال أي محفظة أخرى يدوياً.`
                : `Withdrawal limits: ${minPayout} EGP – ${maxPayout} EGP per request • Withdraw to your saved wallet or enter any account manually.`}
          </span>
        </div>

        {/* Toggle between Saved Wallet vs Manual Input */}
        {hasSavedAccount && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAccountMode('SAVED')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                accountMode === 'SAVED'
                  ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {lang === 'ar'
                ? `استخدام المحفظة المحفوظة (${wallet?.defaultDestinationAccount})`
                : `Use Saved Wallet (${wallet?.defaultDestinationAccount})`}
            </button>
            <button
              type="button"
              onClick={() => setAccountMode('MANUAL')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                accountMode === 'MANUAL'
                  ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {lang === 'ar' ? 'إدخال محفظة أخرى يدوياً' : 'Enter Another Account Manually'}
            </button>
          </div>
        )}

        <div className="grid sm:grid-cols-3 gap-3">
          <input
            type="number"
            required
            min={minPayout}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={
              lang === 'ar' ? `المبلغ المطلوب (الحد الأدنى ${minPayout} ج.م)` : `Amount (min ${minPayout} EGP)`
            }
            className="px-3.5 py-2.5 rounded-xl border border-slate-300"
          />

          {accountMode === 'SAVED' && hasSavedAccount ? (
            <div className="sm:col-span-2 flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm">
              <span className="font-bold text-slate-700">
                {wallet?.defaultPaymentMethod === 'E_WALLET'
                  ? lang === 'ar'
                    ? 'محفظة إلكترونية'
                    : 'E-Wallet'
                  : 'InstaPay'}
              </span>
              <span className="font-mono font-extrabold text-[#0F4C5C]" dir="ltr">
                {wallet?.defaultDestinationAccount}
              </span>
            </div>
          ) : (
            <>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as 'INSTAPAY' | 'E_WALLET')}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white"
              >
                <option value="INSTAPAY">InstaPay</option>
                <option value="E_WALLET">{lang === 'ar' ? 'محفظة إلكترونية' : 'E-Wallet'}</option>
              </select>
              <input
                required
                dir="ltr"
                value={destinationAccount}
                onChange={(e) => setDestinationAccount(e.target.value)}
                placeholder={
                  paymentMethod === 'E_WALLET'
                    ? '01012345678'
                    : lang === 'ar'
                      ? 'عنوان InstaPay أو رقم المحفظة'
                      : 'InstaPay IPA or Wallet Number'
                }
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-start"
              />
            </>
          )}
        </div>

        {(accountMode === 'MANUAL' || !hasSavedAccount) && (
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={saveAsDefault}
              onChange={(e) => setSaveAsDefault(e.target.checked)}
              className="w-4 h-4 accent-[#0F4C5C]"
            />
            <span>
              {lang === 'ar'
                ? 'حفظ هذا الحساب كمحفظتي الافتراضية للسحوبات القادمة'
                : 'Save this account as my default payout wallet'}
            </span>
          </label>
        )}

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
          className="px-6 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-60 text-slate-950 hover:text-white font-extrabold transition-colors cursor-pointer"
        >
          {submitting
            ? lang === 'ar'
              ? 'جاري إرسال الطلب...'
              : 'Submitting...'
            : lang === 'ar'
              ? 'تأكيد طلب السحب'
              : 'Submit Withdrawal Request'}
        </button>
      </form>

      {/* Tabs: Payout History vs Full Wallet Ledger */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('payouts')}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold cursor-pointer ${
              activeTab === 'payouts'
                ? 'bg-[#0F4C5C] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {lang === 'ar' ? `طلبات السحب (${payouts.length})` : `Withdrawal Requests (${payouts.length})`}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ledger')}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold cursor-pointer ${
              activeTab === 'ledger'
                ? 'bg-[#0F4C5C] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {lang === 'ar' ? `كشف حركات المحفظة (${ledger.length})` : `Wallet Ledger (${ledger.length})`}
          </button>
        </div>

        {activeTab === 'payouts' ? (
          <div className="grid gap-3">
            {payouts.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="font-extrabold text-slate-900">
                    {formatMoney(p.amount)} EGP{' '}
                    <span className="text-xs font-bold text-slate-500">({p.paymentMethod})</span>
                  </p>
                  <p className="text-xs text-slate-600 font-mono" dir="ltr">
                    {p.destinationAccount}
                    {p.transferReference ? ` • Ref: ${p.transferReference}` : ''}
                  </p>
                  {(p.adminNote || p.status === 'REJECTED') && (
                    <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg inline-block">
                      {p.status === 'REJECTED'
                        ? lang === 'ar'
                          ? 'سبب الرفض: '
                          : 'Rejection reason: '
                        : lang === 'ar'
                          ? 'ملاحظة الإدارة: '
                          : 'Admin Note: '}
                      {p.adminNote ||
                        (lang === 'ar'
                          ? 'تم رفض الطلب وإرجاع المبلغ بالكامل لرصيدك المتاح.'
                          : 'Request was rejected and the full amount was refunded to your available balance.')}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400">
                    {formatDate(p.createdAt, lang)}
                    {p.reviewedAt ? ` • ${lang === 'ar' ? 'المراجعة:' : 'Reviewed:'} ${formatDate(p.reviewedAt, lang)}` : ''}
                  </p>
                </div>
                <StatusBadge status={p.status} />
              </div>
            ))}
            {payouts.length === 0 && (
              <p className="text-sm text-slate-500 bg-white rounded-2xl border border-slate-200 p-6 text-center">
                {lang === 'ar' ? 'لا توجد طلبات سحب حتى الآن' : 'No withdrawal requests yet'}
              </p>
            )}
          </div>
        ) : (
          <div className="grid gap-2.5">
            {ledger.map((tx) => (
              <div
                key={tx.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      tx.direction === 'CREDIT'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {tx.direction === 'CREDIT' ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{tx.description}</p>
                    <p className="text-[11px] text-slate-400">
                      {tx.txType} • {formatDate(tx.createdAt, lang)}
                    </p>
                  </div>
                </div>
                <span
                  className={`font-black text-sm ${
                    tx.direction === 'CREDIT' ? 'text-emerald-700' : 'text-slate-900'
                  }`}
                  dir="ltr"
                >
                  {tx.direction === 'CREDIT' ? '+' : '-'}
                  {formatMoney(tx.amount)} EGP
                </span>
              </div>
            ))}
            {ledger.length === 0 && (
              <p className="text-sm text-slate-500 bg-white rounded-2xl border border-slate-200 p-6 text-center">
                {lang === 'ar' ? 'لا توجد حركات مالية بعد' : 'No ledger transactions yet'}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
