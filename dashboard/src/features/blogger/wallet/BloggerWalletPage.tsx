import { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Clock, Lock, MessageCircle, Wallet as WalletIcon } from 'lucide-react';
import { StatCard } from '../../../components/ui/StatCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { SkeletonList, SkeletonStatGrid } from '../../../components/ui/Skeleton';
import { LoadingButton } from '../../../components/ui/Spinner';
import { Pagination, paginateSlice } from '../../../components/ui/Pagination';
import { SupportBanner } from '../../../components/common/SupportBanner';
import { SavedWalletDropdown, SavedWalletsManager, useSavedWallets } from '../../../components/common/SavedWalletsSection';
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
  const [msg, setMsg] = useState('');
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
    setMsg('');
    setWaUrl('');
    setSubmitting(true);
    try {
      const sentAmt = amount;
      const sentDest = destinationAccount;
      const sentMethod = paymentMethod === 'INSTAPAY' ? 'إنستاباي' : 'محفظة إلكترونية';
      await api.post('/api/v1/blogger/payouts', {
        amount: Number(amount),
        paymentMethod,
        destinationAccount,
      });
      setAmount('');
      setDestinationAccount('');
      setMsg(lang === 'ar' ? 'تم إرسال طلب السحب وسيتم التحويل خلال 1-2 يوم ✓' : 'Payout requested! Transfer within 1-2 days.');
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
      setMsg(extractErrorMessage(err));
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

      <SavedWalletsManager wallets={savedWallets} onSave={saveWallets} />

      <form onSubmit={requestPayout} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="font-extrabold text-[#0F4C5C]">
          {lang === 'ar' ? 'طلب سحب رصيد (كلي أو جزئي)' : 'Request Partial or Full Withdrawal'}
        </h2>
        <SavedWalletDropdown
          wallets={savedWallets}
          onSelect={(w) => {
            setPaymentMethod(w.method);
            setDestinationAccount(w.account);
          }}
        />
        <div className="grid sm:grid-cols-3 gap-3">
          <input type="number" required min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={lang === 'ar' ? 'المبلغ المطلوب سحبه (جنيه)' : 'Amount (EGP)'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as 'INSTAPAY' | 'E_WALLET')} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white">
            <option value="INSTAPAY">{lang === 'ar' ? 'إنستاباي (InstaPay)' : 'InstaPay'}</option>
            <option value="E_WALLET">{lang === 'ar' ? 'فودافون كاش / محفظة إلكترونية' : 'Vodafone Cash / E-Wallet'}</option>
          </select>
          <input required value={destinationAccount} onChange={(e) => setDestinationAccount(e.target.value)} placeholder={lang === 'ar' ? 'عنوان InstaPay أو رقم المحفظة' : 'InstaPay IPA or Wallet Number'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
        </div>
        {msg && <p className="text-xs font-bold text-[#0F4C5C]">{msg}</p>}
        <LoadingButton
          type="submit"
          loading={submitting}
          loadingText={lang === 'ar' ? 'جاري الإرسال...' : 'Submitting...'}
          className="px-6 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold"
        >
          {lang === 'ar' ? 'تأكيد طلب السحب' : 'Submit Withdrawal Request'}
        </LoadingButton>
      </form>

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
                {p.adminNote && <p className="text-xs text-rose-600 mt-0.5">{p.adminNote}</p>}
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
          <span className="text-xs font-extrabold text-emerald-800">{msg}</span>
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
