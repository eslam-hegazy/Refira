import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Copy,
  Gift,
  Link2,
  MousePointerClick,
  Store,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../../app/providers/AuthContext';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { SkeletonList, SkeletonTileGrid } from '../../../components/ui/Skeleton';
import { tCurrency } from '../../../lib/i18n/labels';
import { api } from '../../../services/api/client';
import type { AffiliateLinkSummary, ApiResponse, Wallet as WalletType } from '../../../services/api/types';

export function BloggerOverviewPage() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const ar = lang === 'ar';
  const cur = tCurrency(lang);
  const ArrowIcon = ar ? ArrowLeft : ArrowRight;

  const [wallet, setWallet] = useState<WalletType | null>(null);
  const [links, setLinks] = useState<AffiliateLinkSummary[]>([]);
  const [referralEarned, setReferralEarned] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.get<ApiResponse<{ wallet: WalletType }>>('/api/v1/blogger/wallet').catch(() => null),
      api.get<ApiResponse<AffiliateLinkSummary[]>>('/api/v1/blogger/links').catch(() => null),
      api.get<ApiResponse<{ totalReferralEarned: number }>>('/api/v1/partner-referrals/summary').catch(() => null),
    ])
      .then(([wRes, lRes, rRes]) => {
        if (!active) return;
        if (wRes?.data?.data?.wallet) setWallet(wRes.data.data.wallet);
        if (lRes?.data?.data) setLinks(lRes.data.data);
        if (rRes?.data?.data?.totalReferralEarned != null) setReferralEarned(Number(rRes.data.data.totalReferralEarned));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalClicks = links.reduce((sum, l) => sum + (l.clicksCount || 0), 0);
  const totalBookings = links.reduce((sum, l) => sum + (l.totalBookings || 0), 0);
  const completedBookings = links.reduce((sum, l) => sum + (l.completedBookings || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-[#0F4C5C]">
            {ar ? `أهلاً ${user?.fullName || ''}` : `Welcome, ${user?.fullName || ''}`}
          </h1>
          <p className="text-sm text-slate-500">
            {ar
              ? 'ملخص أرباحك، محفظتك، وأداء روابط العيادات والخدمات الخاصة بك'
              : 'Your earnings, wallet balance, and clinic/service referral link performance'}
          </p>
        </div>
        <Link
          to="/blogger/marketplace"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-xs shadow-sm"
        >
          <Store className="w-4 h-4" />
          <span>{ar ? 'تصفح العيادات والعروض' : 'Browse Clinics & Offers'}</span>
          <ArrowIcon className="w-4 h-4" />
        </Link>
      </div>

      {loading ? (
        <SkeletonTileGrid count={4} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 rf-fade-in">
          <div className="bg-white rounded-2xl border border-emerald-200 p-5 space-y-1">
            <div className="flex items-center justify-between text-emerald-700">
              <span className="text-xs font-extrabold">{ar ? 'الرصيد المتاح للسحب' : 'Available Balance'}</span>
              <Wallet className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-emerald-800">
              {(wallet?.availableBalance ?? 0).toLocaleString()} {cur}
            </p>
            <Link to="/blogger/wallet" className="text-[11px] font-bold text-emerald-700 hover:underline inline-flex items-center gap-1">
              <span>{ar ? 'اسحب الآن بدون حد أدنى' : 'Withdraw anytime'}</span>
              <ArrowIcon className="w-3 h-3" />
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-amber-200 p-5 space-y-1">
            <div className="flex items-center justify-between text-amber-700">
              <span className="text-xs font-extrabold">{ar ? 'رصيد قيد التسوية' : 'Pending Balance'}</span>
              <TrendingUp className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-amber-800">
              {(wallet?.pendingBalance ?? 0).toLocaleString()} {cur}
            </p>
            <p className="text-[11px] text-slate-500">
              {ar ? 'يتحول للمتاح فور تسوية العيادة' : 'Releases once clinic settles'}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
            <div className="flex items-center justify-between text-[#0F4C5C]">
              <span className="text-xs font-extrabold">{ar ? 'إجمالي الأرباح' : 'Total Earned'}</span>
              <Gift className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-slate-900">
              {(wallet?.totalEarned ?? 0).toLocaleString()} {cur}
            </p>
            <p className="text-[11px] text-slate-500">
              {ar
                ? `منها ${referralEarned.toLocaleString()} ${cur} من دعوة الشركاء`
                : `Includes ${referralEarned.toLocaleString()} ${cur} from referrals`}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
            <div className="flex items-center justify-between text-[#0F4C5C]">
              <span className="text-xs font-extrabold">{ar ? 'النقرات والحجوزات' : 'Clicks & Bookings'}</span>
              <MousePointerClick className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-slate-900">
              {totalClicks.toLocaleString()} <span className="text-sm font-bold text-slate-400">/ {completedBookings} ✓</span>
            </p>
            <p className="text-[11px] text-slate-500">
              {ar
                ? `${totalBookings} حجز إجمالي عبر ${links.length} رابط نشط`
                : `${totalBookings} total bookings across ${links.length} active links`}
            </p>
          </div>
        </div>
      )}

      {/* Quick Shortcuts */}
      <div className="grid sm:grid-cols-3 gap-4">
        <Link
          to="/blogger/marketplace"
          className="bg-white rounded-2xl border border-slate-200 hover:border-[#0F4C5C] p-5 flex items-center justify-between gap-3 transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-black text-slate-900">{ar ? 'سوق العيادات والعروض' : 'Clinics & Offers'}</p>
              <p className="text-xs text-slate-500">{ar ? 'خد لينك لعيادة كاملة أو خدمة' : 'Get clinic or service links'}</p>
            </div>
          </div>
          <ArrowIcon className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          to="/blogger/wallet"
          className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-500 p-5 flex items-center justify-between gap-3 transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-black text-slate-900">{ar ? 'المحفظة والسحب' : 'Wallet & Payouts'}</p>
              <p className="text-xs text-slate-500">{ar ? 'سحب على إنستا باي أو فودافون كاش' : 'Withdraw via InstaPay or E-Wallet'}</p>
            </div>
          </div>
          <ArrowIcon className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          to="/blogger/partner-referrals"
          className="bg-white rounded-2xl border border-slate-200 hover:border-amber-500 p-5 flex items-center justify-between gap-3 transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-black text-slate-900">{ar ? 'دعوة بلوجرز ودكاترة' : 'Invite Partners'}</p>
              <p className="text-xs text-slate-500">{ar ? 'اكسب 1.5% على صحابك و 0.5% للعيادات' : 'Earn 1.5% on bloggers & 0.5% on clinics'}</p>
            </div>
          </div>
          <ArrowIcon className="w-4 h-4 text-slate-400" />
        </Link>
      </div>

      {/* Recent Referral Links */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black text-[#0F4C5C] flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#F59E0B]" />
            <span>{ar ? 'أحدث روابطك النشطة' : 'Your Recent Active Links'}</span>
          </h2>
          <Link to="/blogger/links" className="text-xs font-extrabold text-[#0F4C5C] hover:underline">
            {ar ? 'عرض الكل' : 'View All'}
          </Link>
        </div>

        {loading ? (
          <SkeletonList rows={3} />
        ) : links.length === 0 ? (
          <div className="text-center py-8 space-y-2">
            <p className="text-sm font-bold text-slate-600">
              {ar ? 'لم تنشئ أي رابط إحالة بعد!' : 'You have not created any referral links yet!'}
            </p>
            <Link
              to="/blogger/marketplace"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-extrabold"
            >
              <Store className="w-4 h-4" />
              <span>{ar ? 'ابدأ من سوق العروض الآن' : 'Explore Marketplace Now'}</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-2.5">
            {links.slice(0, 5).map((l) => (
              <div
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-slate-900">{l.serviceTitle}</span>
                    {l.linkType === 'CLINIC' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-extrabold">
                        <Building2 className="w-3 h-3" />
                        {ar ? 'رابط العيادة بالكامل' : 'Full Clinic Link'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {l.clinicName} • {l.clicksCount} {ar ? 'نقرة' : 'clicks'} • {l.completedBookings}{' '}
                    {ar ? 'زيارة مكتملة' : 'completed'} •{' '}
                    <strong className="text-emerald-700">
                      {l.totalCommissionEarned} {cur}
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(l.shareUrl);
                    setCopiedId(l.id);
                    setTimeout(() => setCopiedId(null), 1500);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F4C5C] text-white text-xs font-extrabold shrink-0"
                >
                  {copiedId === l.id ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === l.id ? (ar ? 'تم النسخ' : 'Copied') : ar ? 'نسخ الرابط' : 'Copy Link'}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
