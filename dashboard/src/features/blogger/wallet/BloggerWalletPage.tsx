import { useEffect, useState } from 'react';
import { AlertCircle, ArrowDownLeft, ArrowUpRight, Clock, Lock, MessageCircle, Wallet as WalletIcon } from 'lucide-react';
import { StatCard } from '../../../components/ui/StatCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { SkeletonList, SkeletonStatGrid } from '../../../components/ui/Skeleton';
import { LoadingButton } from '../../../components/ui/Spinner';
import { Pagination, paginateSlice } from '../../../components/ui/Pagination';
import { SupportBanner } from '../../../components/common/SupportBanner';
import { SavedWalletDropdown, SavedWalletsManager, useSavedWallets } from '../../../components/common/SavedWalletsSection';
import { TelegramConnectCard } from '../../../components/common/TelegramConnectCard';
import { useAuth } from '../../../app/providers/AuthContext';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { tCurrency, tPaymentMethod, tTxType } from '../../../lib/i18n/labels';
import { buildSupportWhatsappUrl, usePublicPlatformConfig } from '../../../lib/utils/supportWhatsapp';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, LedgerTransaction, PageResponse, PayoutRequest, Wallet } from '../../../services/api/types';

export function BloggerWalletPage() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const { supportWhatsappPhone } = usePublicPlatformConfig();
  const { wallets: savedWallets, persist: saveWallets } = useSavedWallets();
  const cur = tCurrency(lang);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [loadingWallet, setLoadingWallet] = useState(true);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [payoutsPage, setPayoutsPage] = useState(0);
  const [loadingPayouts, setLoadingPayouts] = useState(true);
  const [ledger, setLedger] = useState<LedgerTransaction[]>([]);
  const [ledgerPage, setLedgerPage] = useState(0);
  const [ledgerTotalPages, setLedgerTotalPages] = useState(1);
  const [ledgerTotalElements, setLedgerTotalElements] = useState(0);
  const [loadingLedger, setLoadingLedger] = useState(true);
  const [ledgerDir, setLedgerDir] = useState<'' | 'CREDIT' | 'DEBIT'>('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'INSTAPAY' | 'E_WALLET'>('INSTAPAY');
  const [destinationAccount, setDestinationAccount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [waUrl, setWaUrl] = useState('');

  const loadWalletAndPayouts = () => {
    api
      .get<ApiResponse<Wallet>>('/api/v1/blogger/wallet')
      .then((r) => setWallet(r.data.data))
      .catch(() => {})
      .finally(() => setLoadingWallet(false));
    api
      .get<ApiResponse<PayoutRequest[]>>('/api/v1/blogger/payouts')
      .then((r) => setPayouts(r.data.data))
      .catch(() => {})
      .finally(() => setLoadingPayouts(false));
  };

  const loadLedger = (pageToLoad: number) => {
    setLoadingLedger(true);
    api
      .get<ApiResponse<PageResponse<LedgerTransaction>>>('/api/v1/blogger/wallet/ledger', {
        params: { page: pageToLoad, size: 10 },
      })
      .then((r) => {
        setLedger(r.data.data.content);
        setLedgerTotalPages(r.data.data.totalPages);
        setLedgerTotalElements(r.data.data.totalElements);
      })
      .catch(() => {})
      .finally(() => setLoadingLedger(false));
  };

  useEffect(loadWalletAndPayouts, []);

  useEffect(() => {
    loadLedger(ledgerPage);
  }, [ledgerPage]);

  const requestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setMsg(null);
    setWaUrl('');
    const numAmt = Number(amount);
    const minPayout = Number(wallet?.minPayoutAmount ?? 0);
    const maxPayout = Number(wallet?.maxPayoutAmount ?? 0);
    const avail = Number(wallet?.availableBalance ?? 0);
    if (!Number.isFinite(numAmt) || numAmt <= 0) {
      setMsg({ type: 'err', text: lang === 'ar' ? 'يرجى إدخال مبلغ صحيح أكبر من 0' : 'Please enter a valid amount greater than 0' });
      return;
    }
    if (minPayout > 0 && numAmt < minPayout) {
      setMsg({
        type: 'err',
        text: lang === 'ar'
          ? `الحد الأدنى للسحب هو ${minPayout} ${cur}. لا يمكن سحب أقل من هذا المبلغ.`
          : `Minimum withdrawal is ${minPayout} ${cur}.`,
      });
      return;
    }
    if (maxPayout > 0 && numAmt > maxPayout) {
      setMsg({
        type: 'err',
        text: lang === 'ar'
          ? `الحد الأقصى للسحب في الطلب الواحد هو ${maxPayout} ${cur}.`
          : `Maximum withdrawal per request is ${maxPayout} ${cur}.`,
      });
      return;
    }
    if (wallet && numAmt > avail) {
      setMsg({
        type: 'err',
        text: lang === 'ar'
          ? `الرصيد المتاح للسحب (${avail} ${cur}) غير كافٍ لهذا المبلغ.`
          : `Insufficient available balance (${avail} ${cur}).`,
      });
      return;
    }
    setSubmitting(true);
    try {
      const sentAmt = amount;
      const sentDest = destinationAccount;
      const sentMethod = paymentMethod === 'INSTAPAY' ? 'إنستاباي' : 'محفظة إلكترونية';
      await api.post('/api/v1/blogger/payouts', {
        amount: numAmt,
        paymentMethod,
        destinationAccount,
      });
      setAmount('');
      setDestinationAccount('');
      setMsg({
        type: 'ok',
        text: lang === 'ar' ? 'تم إرسال طلب السحب وسيتم التحويل خلال 1-2 يوم ✓' : 'Payout requested! Transfer within 1-2 days.',
      });
      setWaUrl(
        buildSupportWhatsappUrl(
          supportWhatsappPhone,
          `مرحباً دعم ريفيرا، أنا البلوجر ${user?.fullName || ''}، قدمت طلب سحب أرباح بمبلغ ${sentAmt} ج.م عبر ${sentMethod} إلى الحساب ${sentDest}، ومنتظر التحويل والمراجعة.`
        )
      );
      setPayoutsPage(0);
      loadWalletAndPayouts();
      if (ledgerPage === 0) {
        loadLedger(0);
      } else {
        setLedgerPage(0);
      }
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const pagedPayouts = paginateSlice(payouts, payoutsPage, 10);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-[#0F4C5C]">
        {lang === 'ar' ? 'المحفظة وطلبات السحب' : 'Wallet & Withdrawals'}
      </h1>

      {loadingWallet && !wallet ? (
        <SkeletonStatGrid count={5} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4" />
      ) : (
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 rf-fade-in">
        <StatCard
          label={lang === 'ar' ? 'إجمالي الفلوس الداخلة (الأرباح)' : 'Total Money In (Earned)'}
          value={wallet ? `${wallet.totalEarned} ${cur}` : '—'}
          icon={<ArrowDownLeft className="w-5 h-5" />}
          accent="emerald"
        />
        <StatCard
          label={lang === 'ar' ? 'إجمالي الفلوس الخارجة (المسحوبة)' : 'Total Money Out (Withdrawn)'}
          value={wallet ? `${wallet.totalWithdrawn} ${cur}` : '—'}
          icon={<ArrowUpRight className="w-5 h-5" />}
          accent="rose"
        />
        <StatCard
          label={lang === 'ar' ? 'الرصيد المتاح للسحب الآن' : 'Available Balance'}
          value={wallet ? `${wallet.availableBalance} ${cur}` : '—'}
          icon={<WalletIcon className="w-5 h-5" />}
          accent="emerald"
        />
        <StatCard
          label={lang === 'ar' ? 'رصيد معلق (تحصيل العيادة)' : 'Pending (Clinic Settlement)'}
          value={wallet ? `${wallet.pendingBalance} ${cur}` : '—'}
          icon={<Clock className="w-5 h-5" />}
          accent="gold"
        />
        <StatCard
          label={lang === 'ar' ? 'محجوز لطلبات سحب جارية' : 'Locked for Pending Payouts'}
          value={wallet ? `${wallet.lockedBalance} ${cur}` : '—'}
          icon={<Lock className="w-5 h-5" />}
          accent="teal"
        />
      </div>
      )}

      {wallet && Number(wallet.pendingBalance) > 0 && Number(wallet.availableBalance) <= 0 && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-xs font-bold text-amber-950">
          <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            {lang === 'ar'
              ? `لديك ${wallet.pendingBalance} ${cur} رصيد معلّق بانتظار سداد تسوية العيادة واعتمادها من الإدارة — بمجرد اعتماد التسوية سيتحول المبلغ تلقائياً إلى الرصيد المتاح للسحب.`
              : `You have ${wallet.pendingBalance} ${cur} pending clinic settlement & admin approval — once approved, it automatically moves to your available balance.`}
          </span>
        </div>
      )}

      <form onSubmit={requestPayout} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-extrabold text-[#0F4C5C]">
            {lang === 'ar' ? 'طلب سحب رصيد (كلي أو جزئي)' : 'Request Partial or Full Withdrawal'}
          </h2>
          {wallet && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-[#EAF4F6] text-[#0F4C5C] font-bold">
                {lang === 'ar'
                  ? `الحد الأدنى للسحب: ${Number(wallet.minPayoutAmount ?? 0) > 0 ? `${wallet.minPayoutAmount} ${cur}` : 'بدون حد أدنى'}`
                  : `Min: ${Number(wallet.minPayoutAmount ?? 0) > 0 ? `${wallet.minPayoutAmount} ${cur}` : 'No min'}`}
              </span>
              {Number(wallet.maxPayoutAmount ?? 0) > 0 && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                  {lang === 'ar'
                    ? `الحد الأقصى للطلب: ${wallet.maxPayoutAmount} ${cur}`
                    : `Max per request: ${wallet.maxPayoutAmount} ${cur}`}
                </span>
              )}
            </div>
          )}
        </div>
        <SavedWalletDropdown
          wallets={savedWallets}
          onSelect={(w) => {
            setPaymentMethod(w.method);
            setDestinationAccount(w.account);
          }}
        />
        <div className="grid sm:grid-cols-3 gap-3">
          <input
            type="number"
            step="0.01"
            required
            min={Number(wallet?.minPayoutAmount ?? 0) > 0 ? wallet?.minPayoutAmount : 1}
            max={Number(wallet?.maxPayoutAmount ?? 0) > 0 ? wallet?.maxPayoutAmount : undefined}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={lang === 'ar' ? 'المبلغ المطلوب سحبه (جنيه)' : 'Amount (EGP)'}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300"
          />
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as 'INSTAPAY' | 'E_WALLET')} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white">
            <option value="INSTAPAY">{lang === 'ar' ? 'إنستاباي (InstaPay)' : 'InstaPay'}</option>
            <option value="E_WALLET">{lang === 'ar' ? 'فودافون كاش / محفظة إلكترونية' : 'Vodafone Cash / E-Wallet'}</option>
          </select>
          <input required value={destinationAccount} onChange={(e) => setDestinationAccount(e.target.value)} placeholder={lang === 'ar' ? 'عنوان InstaPay أو رقم المحفظة' : 'InstaPay IPA or Wallet Number'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
        </div>
        {msg && (
          <div className={`rounded-xl p-3 text-xs font-bold flex items-start gap-2 ${msg.type === 'ok' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
            {msg.type === 'err' && <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
            <span>{msg.text}</span>
          </div>
        )}
        <LoadingButton
          type="submit"
          loading={submitting}
          loadingText={lang === 'ar' ? 'جاري الإرسال...' : 'Submitting...'}
          className="px-6 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold"
        >
          {lang === 'ar' ? 'تأكيد طلب السحب' : 'Submit Withdrawal Request'}
        </LoadingButton>
      </form>

      <TelegramConnectCard
        subtitleAr="اربط تليجرام لتصلك إشعارات فورية ومجانية عند اعتماد وتحويل أرباحك."
        subtitleEn="Link Telegram to receive instant free notifications when your payouts are approved."
      />

      <SavedWalletsManager wallets={savedWallets} onSave={saveWallets} />

      <section className="space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">
          {lang === 'ar' ? 'طلبات السحب' : 'Withdrawal Requests'}
        </h2>
        {loadingPayouts ? (
          <SkeletonList rows={2} withAction={false} />
        ) : (
        <div className="grid gap-3 rf-fade-in">
          {pagedPayouts.slice.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-extrabold text-slate-900">{p.amount} {cur} ({tPaymentMethod(p.paymentMethod, lang)})</p>
                <p className="text-xs text-slate-500 font-mono">
                  {p.destinationAccount} {p.transferReference ? `• ${lang === 'ar' ? 'مرجع:' : 'Ref:'} ${p.transferReference}` : ''}
                </p>
                {p.status === 'REJECTED' ? (
                  <div className="mt-2 inline-flex items-start gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      {lang === 'ar' ? 'سبب الرفض: ' : 'Rejection reason: '}
                      {p.adminNote || (lang === 'ar' ? 'تم رفض الطلب وإعادة المبلغ إلى الرصيد المتاح.' : 'Request rejected and amount returned to available balance.')}
                    </span>
                  </div>
                ) : p.adminNote ? (
                  <p className="text-xs text-slate-600 mt-0.5">{p.adminNote}</p>
                ) : null}
              </div>
              <StatusBadge status={p.status} />
            </div>
          ))}
        </div>
        )}
        {!loadingPayouts && (
          <Pagination
            page={pagedPayouts.page}
            totalPages={pagedPayouts.totalPages}
            totalElements={pagedPayouts.totalElements}
            onPageChange={setPayoutsPage}
          />
        )}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-slate-900">
            {lang === 'ar' ? 'تفاصيل الفلوس الداخلة والخارجة (سجل المحفظة)' : 'Money In & Out Details (Wallet Ledger)'}
          </h2>
          <div className="flex gap-1 bg-white p-1 rounded-xl border border-slate-200 text-xs">
            {(
              [
                ['', 'الكل', 'All'],
                ['CREDIT', 'داخل (+)', 'In (+)'],
                ['DEBIT', 'خارج (−)', 'Out (−)'],
              ] as const
            ).map(([val, ar, en]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setLedgerDir(val);
                  setLedgerPage(0);
                }}
                className={`px-3 py-1 rounded-lg font-bold ${
                  ledgerDir === val ? 'bg-[#0F4C5C] text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {lang === 'ar' ? ar : en}
              </button>
            ))}
          </div>
        </div>
        {loadingLedger ? (
          <SkeletonList rows={4} withAction={false} className="grid gap-2" />
        ) : (
        <div className="grid gap-2 rf-fade-in">
          {ledger
            .filter((tx) => !ledgerDir || tx.direction === ledgerDir)
            .map((tx) => (
            <div key={tx.id} className="bg-white rounded-xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-slate-900">{tTxType(tx.txType, lang)}</p>
                <p className="text-xs text-slate-500">{tx.description} • {new Date(tx.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}</p>
              </div>
              <span className={`font-mono text-sm font-black ${tx.direction === 'CREDIT' ? 'text-emerald-700' : 'text-rose-700'}`}>
                {tx.direction === 'CREDIT' ? '+' : '-'}{tx.amount} {cur}
              </span>
            </div>
          ))}
          {ledger.length === 0 && (
            <p className="text-sm text-slate-500 bg-white rounded-xl border border-slate-200 p-6 text-center">
              {lang === 'ar' ? 'لا توجد حركات مسجلة بعد' : 'No ledger transactions yet'}
            </p>
          )}
        </div>
        )}
        <Pagination
          page={ledgerPage}
          totalPages={ledgerTotalPages}
          totalElements={ledgerTotalElements}
          onPageChange={setLedgerPage}
          loading={loadingLedger}
        />
      </section>

      {waUrl && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-extrabold text-emerald-800">{msg?.text}</span>
          <a href={waUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold">
            <MessageCircle className="w-4 h-4" />
            <span>{lang === 'ar' ? 'إبلاغ الدعم بطلب السحب (واتساب)' : 'Notify Support on WhatsApp'}</span>
          </a>
        </div>
      )}

      <SupportBanner
        titleAr="مشكلة في المحفظة أو طلب السحب؟ تواصل مع الدعم"
        titleEn="Wallet or payout question? Contact Support"
        subtitleAr="لو عندك استفسار عن أرباحك المعلّقة أو موعد التحويل، كلمنا مباشرة على واتساب أو التليفون."
        subtitleEn="Questions about pending earnings or payout timing? Reach Refira Support directly."
        whatsappMessage={`مرحباً دعم ريفيرا، أنا البلوجر ${user?.fullName || ''}، لدي استفسار بخصوص المحفظة وطلبات السحب.`}
      />
    </div>
  );
}
