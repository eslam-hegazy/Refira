import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { WebsiteLayout } from '../../components/layout/WebsiteLayout';
import { SkeletonTileGrid } from '../../components/ui/Skeleton';
import { OfferCard } from '../../features/offers/OfferCard';
import { useLanguage } from '../../app/providers/LanguageContext';
import { SPECIALTIES } from '../../lib/utils/labels';
import { api } from '../../services/api/client';
import type { ApiResponse, PublicOffer } from '../../services/api/types';

export function OffersPage() {
  const { lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [offers, setOffers] = useState<PublicOffer[]>([]);
  const [loading, setLoading] = useState(true);

  const specialty = searchParams.get('specialty') ?? '';
  const city = searchParams.get('city') ?? '';
  const q = searchParams.get('q') ?? '';
  const sort = searchParams.get('sort') ?? '';

  useEffect(() => {
    setLoading(true);
    api
      .get<ApiResponse<PublicOffer[]>>('/api/v1/public/offers', {
        params: {
          ...(specialty ? { specialty } : {}),
          ...(city ? { city } : {}),
          ...(q ? { q } : {}),
          ...(sort ? { sort } : {}),
        },
      })
      .then((r) => setOffers(r.data.data))
      .catch(() => setOffers([]))
      .finally(() => setLoading(false));
  }, [specialty, city, q, sort]);

  const setParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    setSearchParams(next);
  };

  return (
    <WebsiteLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0F4C5C]">
            {lang === 'ar' ? 'جميع العروض والخدمات المعتمدة' : 'All Approved Medical & Aesthetic Offers'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {lang === 'ar' ? 'ابحث وفلتر حسب التخصص والمدينة والسعر' : 'Filter by specialty, city, keyword, and price'}
          </p>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              value={q}
              onChange={(e) => setParam('q', e.target.value)}
              placeholder={lang === 'ar' ? 'ابحث عن خدمة أو عيادة...' : 'Search offer or clinic...'}
              className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <select value={specialty} onChange={(e) => setParam('specialty', e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm">
            <option value="">{lang === 'ar' ? 'كل التخصصات' : 'All Specialties'}</option>
            {SPECIALTIES.map((sp) => (
              <option key={sp.key} value={sp.key}>{sp[lang]}</option>
            ))}
          </select>
          <input
            value={city}
            onChange={(e) => setParam('city', e.target.value)}
            placeholder={lang === 'ar' ? 'المدينة (مثلاً: Cairo)' : 'City (e.g. Cairo)'}
            className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <select value={sort} onChange={(e) => setParam('sort', e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm">
            <option value="">{lang === 'ar' ? 'الأحدث' : 'Newest'}</option>
            <option value="price_asc">{lang === 'ar' ? 'السعر: من الأقل للأعلى' : 'Price: Low to High'}</option>
            <option value="price_desc">{lang === 'ar' ? 'السعر: من الأعلى للأقل' : 'Price: High to Low'}</option>
          </select>
        </div>

        {loading ? (
          <SkeletonTileGrid
            count={6}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
            label={lang === 'ar' ? 'جاري تحميل العروض...' : 'Loading offers...'}
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 rf-fade-in">
            {offers.map((o) => (
              <OfferCard key={o.offerToken} offer={o} />
            ))}
            {offers.length === 0 && (
              <div className="sm:col-span-2 lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
                {lang === 'ar' ? 'لا توجد عروض مطابقة للبحث حالياً' : 'No matching offers found'}
              </div>
            )}
          </div>
        )}
      </div>
    </WebsiteLayout>
  );
}
