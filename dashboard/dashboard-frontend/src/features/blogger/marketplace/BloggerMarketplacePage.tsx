import { useEffect, useState } from 'react';
import { Check, Copy, Link2, Sparkles } from 'lucide-react';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { AffiliateLinkSummary, ApiResponse, MarketplaceOffer, PageResponse } from '../../../services/api/types';

export function BloggerMarketplacePage() {
  const { lang } = useLanguage();
  const [offers, setOffers] = useState<MarketplaceOffer[]>([]);
  const [generated, setGenerated] = useState<AffiliateLinkSummary | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<ApiResponse<PageResponse<MarketplaceOffer>>>('/api/v1/blogger/marketplace')
      .then((r) => setOffers(r.data.data.content));
  }, []);

  const generateLink = async (serviceId: number) => {
    setError('');
    try {
      const res = await api.post<ApiResponse<AffiliateLinkSummary>>('/api/v1/blogger/links', { serviceId });
      setGenerated(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'سوق العروض المعتمدة' : 'Approved Offers Marketplace'}
        </h1>
        <p className="text-sm text-slate-500">
          {lang === 'ar' ? 'اختر أي سيرفس وولّد لينك حجز مباشر لها تشاركه مع متابعينك' : 'Pick any approved service to generate a direct shareable booking link'}
        </p>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold">{error}</div>}

      {generated && (
        <div className="p-5 rounded-2xl bg-[#EAF4F6] border border-[#0F4C5C]/20 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#0F4C5C]">
              {lang === 'ar' ? `لينك الحجز المباشر لـ "${generated.serviceTitle}" جاهز:` : `Direct booking link for "${generated.serviceTitle}":`}
            </p>
            <p className="font-mono text-sm font-extrabold text-slate-900 mt-1 break-all">{generated.shareUrl}</p>
            <p className="text-xs text-slate-600 mt-0.5">Promo Code: <strong className="font-mono">{generated.promoCode}</strong></p>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(generated.shareUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : (lang === 'ar' ? 'نسخ اللينك' : 'Copy Link')}</span>
          </button>
        </div>
      )}

      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {offers.map((o) => (
          <div key={o.serviceId} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#EAF4F6] text-[#0F4C5C]">{o.specialty}</span>
                <span className="text-[11px] font-bold text-slate-500">{o.city}</span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900">{o.title}</h3>
              <p className="text-xs text-slate-500">{o.clinicName}</p>
              {o.description && <p className="text-xs text-slate-600 line-clamp-2">{o.description}</p>}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-extrabold text-slate-900">{o.offerPrice} EGP</span>
                <span className="inline-flex items-center gap-1 font-extrabold text-[#D97706] bg-[#FEF3C7] px-2.5 py-0.5 rounded-full text-xs">
                  <Sparkles className="w-3.5 h-3.5" />
                  {o.bloggerCommissionPercent}% ({o.estimatedBloggerProfit} EGP)
                </span>
              </div>
              <button
                type="button"
                onClick={() => generateLink(o.serviceId)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-xs"
              >
                <Link2 className="w-4 h-4" />
                <span>{lang === 'ar' ? 'توليد لينك الحجز' : 'Get Referral Link'}</span>
              </button>
            </div>
          </div>
        ))}
        {offers.length === 0 && (
          <div className="sm:col-span-2 xl:col-span-3 bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            {lang === 'ar' ? 'لا توجد عروض معتمدة متاحة حالياً' : 'No approved offers available yet'}
          </div>
        )}
      </div>
    </div>
  );
}
