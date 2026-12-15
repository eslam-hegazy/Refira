import { useEffect, useState } from 'react';
import { Check, Copy, Gift, MessageCircle, Share2, Users, Wallet as WalletIcon } from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { StatCard } from '../../components/ui/StatCard';
import { Skeleton, SkeletonForm, SkeletonGroup, SkeletonList, SkeletonStatGrid } from '../../components/ui/Skeleton';
import { LoadingButton } from '../../components/ui/Spinner';
import { Pagination, paginateSlice } from '../../components/ui/Pagination';
import { SupportBanner } from '../../components/common/SupportBanner';
import { SavedWalletDropdown, useSavedWallets } from '../../components/common/SavedWalletsSection';
import { SocialShareBar } from '../../components/common/SocialShareBar';
import { useAuth } from '../../app/providers/AuthContext';
import { useLanguage } from '../../app/providers/LanguageContext';
import { tCurrency, tPaymentMethod, tRole } from '../../lib/i18n/labels';
import { buildSupportWhatsappUrl } from '../../lib/utils/supportWhatsapp';
import { api, extractErrorMessage } from '../../services/api/client';
import type { ApiResponse, PayoutRequest, Wallet } from '../../services/api/types';

interface InvitedPartnerItem {
  id: number;
  fullName: string;
  role: string;
  status: string;
  createdAt: string;
  totalEarnedFromPartner: number;
}

interface PartnerReferralSummary {
  inviteCode: string;
  inviteUrl: string;
  partnerReferralPercent: number;
  supportWhatsappPhone: string;
  totalInvited: number;
  activeInvited: number;
  totalReferralEarned: number;
  wallet: Wallet;
  invitedPartners: InvitedPartnerItem[];
  payouts: PayoutRequest[];
}

export function PartnerReferralsPage() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const { wallets: savedWallets } = useSavedWallets();
  const cur = tCurrency(lang);

  const [data, setData] = useState<PartnerReferralSummary | null>(null);
  const [partnersPage, setPartnersPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [copied, setCopied] = useState<'link' | 'code' | null>(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'INSTAPAY' | 'E_WALLET'>('INSTAPAY');
  const [destination, setDestination] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string; waUrl?: string } | null>(null);

  const load = () => {
    setLoadError('');
    api
      .get<ApiResponse<PartnerReferralSummary>>('/api/v1/partner-referrals/summary')
      .then((r) => setData(r.data.data))
      .catch((err) => setLoadError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const copyText = (text: string, kind: 'link' | 'code') => {
    navigator.clipboard?.writeText(text);
    setCopied(kind);
    setTimeout(() => setCopied(null), 1800);
  };

  const requestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || submitting) return;
    setSubmitting(true);
    setMsg(null);
    try {
      const amtNum = Number(amount);
      await api.post('/api/v1/partner-referrals/payouts', {
        amount: amtNum,
        paymentMethod: method,
        destinationAccount: destination.trim(),
      });
      const waMsg = `مرحباً دعم ريفيرا، أنا ${user?.fullName} (${tRole(user?.role || '', 'ar')})، قدمت طلب سحب من محفظة دعوات الشركاء بمبلغ ${amtNum} ج.م عبر ${method === 'INSTAPAY' ? 'إنستاباي' : 'محفظة إلكترونية'} إلى الحساب ${destination.trim()}، ومنتظر المراجعة.`;
      setAmount('');
      setDestination('');
      setMsg({
        type: 'ok',
        text: lang === 'ar' ? 'تم إرسال طلب السحب بنجاح! يمكنك إشعار الدعم على واتساب لتسريع المراجعة.' : 'Payout request submitted! Notify support on WhatsApp for faster review.',
        waUrl: buildSupportWhatsappUrl(data.supportWhatsappPhone, waMsg),
      });
      load();
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !data) {
    return (
      <SkeletonGroup className="space-y-6" label={lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}>
        <div className="space-y-2">
          <Skeleton className="h-7 w-72 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-2 flex-1 min-w-0">
              <Skeleton className="h-3 w-36" />
              <Skeleton className="h-5 w-72 max-w-full" />
            </div>
            <Skeleton className="h-7 w-28 rounded-full" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-10 w-36 rounded-xl" />
            <Skeleton className="h-10 w-32 rounded-xl" />
            <Skeleton className="h-10 w-40 rounded-xl" />
          </div>
        </div>
        <SkeletonStatGrid count={4} className="grid grid-cols-2 lg:grid-cols-4 gap-4" />
        <SkeletonForm fields={3} />
        <SkeletonList rows={3} withAction={false} />
      </SkeletonGroup>
    );
  }

  if (!data) {
    return (
      <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-center text-sm font-bold text-rose-700">
        {loadError || (lang === 'ar' ? 'تعذر تحميل بيانات برنامج الدعوات' : 'Failed to load referral summary')}
      </div>
    );
  }

  const pagedPartners = paginateSlice(data.invitedPartners, partnersPage, 10);

  const shareText = lang === 'ar'
    ? `انضم معايا لمنصة ريفيرا (Refira) للعيادات وصنّاع المحتوى عبر رابط الدعوة الخاص بي: ${data.inviteUrl}`
    : `Join me on Refira (clinics & creators CPA platform) using my invite link: ${data.inviteUrl}`;

  return (
    <div className="space-y-6 rf-fade-in">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C] flex items-center gap-2">
          <Gift className="w-6 h-6 text-[#F59E0B]" />
          <span>{lang === 'ar' ? `برنامج دعوة الشركاء (اكسب ${data.partnerReferralPercent}%)` : `Partner Referral Program (Earn ${data.partnerReferralPercent}%)`}</span>
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          {lang === 'ar'
            ? `ادعُ أي دكتور أو بلوجر للتسجيل في ريفيرا برابطك الخاص، واكسب ${data.partnerReferralPercent}% عمولة مستمرة على كل زيارة مكتملة يحققونها — وتقدر تسحب أرباحك عبر إنستاباي أو المحافظ الإلكترونية.`
            : `Invite any doctor or blogger to join Refira with your link and earn ${data.partnerReferralPercent}% on every completed visit they generate — withdrawable via InstaPay or E-Wallet.`}
        </p>
      </div>

      {/* Invite Link Hero Card */}
      <div className="bg-[#0F4C5C] text-white rounded-3xl p-5 sm:p-6 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs text-white/75 font-bold">{lang === 'ar' ? 'رابط الدعوة الخاص بك' : 'Your Personal Invite Link'}</p>
            <p className="text-sm sm:text-base font-mono text-[#FCD34D] break-all mt-1" dir="ltr">
              {data.inviteUrl}
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-extrabold">
            {lang === 'ar' ? `كود الدعوة: ${data.inviteCode}` : `Code: ${data.inviteCode}`}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => copyText(data.inviteUrl, 'link')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-xs min-h-[42px]"
          >
            {copied === 'link' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied === 'link' ? (lang === 'ar' ? 'تم نسخ الرابط!' : 'Link Copied!') : (lang === 'ar' ? 'نسخ رابط الدعوة' : 'Copy Invite Link')}</span>
          </button>
          <button
            type="button"
            onClick={() => copyText(data.inviteCode, 'code')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs min-h-[42px]"
          >
            {copied === 'code' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied === 'code' ? (lang === 'ar' ? 'تم نسخ الكود!' : 'Code Copied!') : (lang === 'ar' ? 'نسخ الكود فقط' : 'Copy Code')}</span>
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs min-h-[42px]"
          >
            <Share2 className="w-4 h-4" />
            <span>{lang === 'ar' ? 'مشاركة على واتساب' : 'Share on WhatsApp'}</span>
          </a>
        </div>

        <div className="bg-white rounded-2xl p-3.5 text-slate-900">
          <SocialShareBar
            compact
            url={data.inviteUrl}
            shareText={
              lang === 'ar'
                ? 'انضم معايا لمنصة ريفيرا (Refira) للعيادات وصنّاع المحتوى عبر رابط الدعوة الخاص بي:'
                : 'Join me on Refira (clinics & creators platform) using my invite link:'
            }
          />
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={lang === 'ar' ? 'إجمالي المدعوين' : 'Total Invited'} value={data.totalInvited} sub={`${data.activeInvited} ${lang === 'ar' ? 'مفعّل' : 'active'}`} icon={<Users className="w-5 h-5" />} />
        <StatCard label={lang === 'ar' ? 'أرباح الدعوات' : 'Referral Earnings'} value={`${data.totalReferralEarned} ${cur}`} accent="gold" icon={<Gift className="w-5 h-5" />} />
        <StatCard label={lang === 'ar' ? 'رصيد متاح للسحب' : 'Available Balance'} value={`${data.wallet.availableBalance} ${cur}`} accent="emerald" icon={<WalletIcon className="w-5 h-5" />} />
        <StatCard label={lang === 'ar' ? 'رصيد معلّق (تحت التسوية)' : 'Pending Balance'} value={`${data.wallet.pendingBalance} ${cur}`} sub={`${lang === 'ar' ? 'محجوز:' : 'Locked:'} ${data.wallet.lockedBalance} ${cur}`} icon={<WalletIcon className="w-5 h-5" />} />
      </div>

      {/* Payout Form (for both Doctor & Blogger) */}
      <form onSubmit={requestPayout} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="font-extrabold text-[#0F4C5C]">
          {lang === 'ar' ? 'سحب أرباح الدعوات (إنستاباي / محفظة إلكترونية)' : 'Withdraw Referral Earnings (InstaPay / E-Wallet)'}
        </h2>
        <SavedWalletDropdown
          wallets={savedWallets}
          onSelect={(w) => {
            setMethod(w.method);
            setDestination(w.account);
          }}
        />
        <div className="grid sm:grid-cols-3 gap-3">
          <input
            type="number"
            required
            min="1"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={lang === 'ar' ? `المبلغ (متاح ${data.wallet.availableBalance} ${cur})` : `Amount (max ${data.wallet.availableBalance} ${cur})`}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <select value={method} onChange={(e) => setMethod(e.target.value as 'INSTAPAY' | 'E_WALLET')} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm">
            <option value="INSTAPAY">{lang === 'ar' ? 'إنستاباي (InstaPay)' : 'InstaPay'}</option>
            <option value="E_WALLET">{lang === 'ar' ? 'فودافون كاش / محفظة إلكترونية' : 'Vodafone Cash / E-Wallet'}</option>
          </select>
          <input
            required
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder={lang === 'ar' ? 'حساب إنستاباي أو رقم المحفظة' : 'InstaPay address or wallet number'}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        {msg && (
          <div className={`rounded-xl p-3.5 text-sm font-bold flex flex-wrap items-center justify-between gap-2 ${msg.type === 'ok' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
            <span>{msg.text}</span>
            {msg.waUrl && (
              <a href={msg.waUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold">
                <MessageCircle className="w-4 h-4" />
                <span>{lang === 'ar' ? 'إبلاغ الدعم على واتساب' : 'Notify Support on WhatsApp'}</span>
              </a>
            )}
          </div>
        )}

        <LoadingButton
          type="submit"
          loading={submitting}
          loadingText={lang === 'ar' ? 'جاري الإرسال...' : 'Submitting...'}
          className="px-6 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-sm min-h-[44px]"
        >
          {lang === 'ar' ? 'إرسال طلب سحب الأرباح' : 'Request Withdrawal'}
        </LoadingButton>
      </form>

      {/* Invited Partners List */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 font-extrabold text-[#0F4C5C]">
          {lang === 'ar' ? 'الشركاء الذين سجّلوا عبر رابطك' : 'Partners Invited by You'}
        </div>
        {data.invitedPartners.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">
            {lang === 'ar' ? 'لم يسجل أي شريك عبر رابطك بعد — شارك رابط الدعوة مع زملائك الدكاترة أو البلوجرز الآن!' : 'No invited partners yet — share your invite link with fellow doctors or creators!'}
          </p>
        ) : (
          <>
            <div className="divide-y divide-slate-100">
              {pagedPartners.slice.map((p) => (
                <div key={p.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-extrabold text-slate-900 text-sm">{p.fullName}</p>
                    <p className="text-xs text-slate-500">
                      {tRole(p.role, lang)} • {new Date(p.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-black text-emerald-700">+{p.totalEarnedFromPartner} {cur}</span>
                    <StatusBadge status={p.status} />
                  </div>
                </div>
              ))}
            </div>
            <div className="px-4 pb-3">
              <Pagination
                page={pagedPartners.page}
                totalPages={pagedPartners.totalPages}
                totalElements={pagedPartners.totalElements}
                onPageChange={setPartnersPage}
              />
            </div>
          </>
        )}
      </div>

      {/* Payout History */}
      {data.payouts.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-100 font-extrabold text-[#0F4C5C]">
            {lang === 'ar' ? 'سجل طلبات السحب' : 'Withdrawal History'}
          </div>
          <div className="divide-y divide-slate-100">
            {data.payouts.map((po) => (
              <div key={po.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-sm text-slate-900">
                    {po.amount} {cur} • {tPaymentMethod(po.paymentMethod, lang)}
                  </p>
                  <p className="text-xs text-slate-500 font-mono" dir="ltr">{po.destinationAccount}</p>
                </div>
                <StatusBadge status={po.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      <SupportBanner
        whatsappMessage={`مرحباً دعم ريفيرا، أنا ${user?.fullName || ''} (${tRole(user?.role || '', 'ar')})، لدي استفسار بخصوص برنامج دعوة الشركاء (كود الدعوة: ${data.inviteCode}).`}
      />
    </div>
  );
}
