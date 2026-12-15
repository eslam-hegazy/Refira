import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, Clock, MapPin, Stethoscope } from 'lucide-react';
import { useLanguage } from '../../app/providers/LanguageContext';
import { discountPercent, parseDoctors, tCity, tCurrency, tSpecialty } from '../../lib/utils/labels';
import { resolveMediaUrl } from '../../services/api/client';
import type { PublicOffer } from '../../services/api/types';

function extractServiceCover(portfolioJson?: string | null): string | null {
  if (!portfolioJson) return null;
  try {
    const arr = JSON.parse(portfolioJson);
    if (Array.isArray(arr) && arr.length > 0 && typeof arr[0]?.imageUrl === 'string' && arr[0].imageUrl.trim()) {
      return arr[0].imageUrl.trim();
    }
  } catch { /* ignore */ }
  return null;
}

export function OfferCard({ offer }: { offer: PublicOffer }) {
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const disc = discountPercent(offer.originalPrice, offer.offerPrice);
  const docs = parseDoctors(offer.performingDoctors);
  const coverUrl = extractServiceCover(offer.portfolioJson) || offer.clinicImageUrl;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between hover:shadow-lg transition-shadow">
      <div>
        <div className="relative h-44 bg-gradient-to-br from-[#0F4C5C] to-[#0A3743] flex items-center justify-center overflow-hidden">
          {coverUrl ? (
            <img src={resolveMediaUrl(coverUrl)} alt={offer.title} className="w-full h-full object-cover" />
          ) : (
            <Building2 className="w-12 h-12 text-white/30" />
          )}
          <div className="absolute top-3 start-3 flex items-center gap-1.5">
            <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#0F4C5C] text-[11px] font-extrabold shadow-xs">
              {tSpecialty(offer.specialty, lang)}
            </span>
            {disc && (
              <span className="px-2.5 py-1 rounded-full bg-[#F59E0B] text-slate-950 text-[11px] font-black shadow-xs">
                -{disc}%
              </span>
            )}
          </div>
        </div>

        <div className="p-5 space-y-2.5">
          <h3 className="font-extrabold text-base text-slate-900 line-clamp-2">{offer.title}</h3>

          <Link
            to={`/clinics/${offer.clinicToken}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F4C5C] hover:underline"
          >
            <span>{offer.clinicName}</span>
            {offer.clinicVerified && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
          </Link>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {tCity(offer.city, lang)}
            </span>
            {offer.waitingTimeMinutes != null && (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {lang === 'ar' ? `انتظار ${offer.waitingTimeMinutes} د` : `${offer.waitingTimeMinutes} min wait`}
              </span>
            )}
          </div>

          {docs.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {docs.slice(0, 2).map((d, i) => (
                <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EAF4F6] text-[#0F4C5C] text-[11px] font-bold">
                  <Stethoscope className="w-3 h-3" />
                  {d.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
        <div>
          {offer.originalPrice && offer.originalPrice > offer.offerPrice && (
            <span className="text-xs text-slate-400 line-through block">
              {offer.originalPrice} {cur}
            </span>
          )}
          <span className="text-lg font-black text-[#0F4C5C]">
            {offer.offerPrice} {cur}
          </span>
        </div>

        <Link
          to={`/offers/${offer.offerToken}`}
          className="px-4 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-xs shadow-xs min-h-[44px] inline-flex items-center"
        >
          {lang === 'ar' ? 'احجز الآن' : 'Book Now'}
        </Link>
      </div>
    </div>
  );
}
