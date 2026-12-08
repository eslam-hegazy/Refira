import { Headphones, MessageCircle, Phone } from 'lucide-react';
import { useLanguage } from '../../app/providers/LanguageContext';
import { buildSupportWhatsappUrl, usePublicPlatformConfig } from '../../lib/utils/supportWhatsapp';

interface SupportBannerProps {
  titleAr?: string;
  titleEn?: string;
  subtitleAr?: string;
  subtitleEn?: string;
  whatsappMessage: string;
  compact?: boolean;
}

export function SupportBanner({
  titleAr = 'هل تحتاج مساعدة؟ فريق دعم ريفيرا معاك',
  titleEn = 'Need help? Refira Support is here for you',
  subtitleAr = 'لو عندك أي استفسار بخصوص التسويات، السحوبات، أو الخدمات تواصل معنا مباشرة على واتساب أو هاتفياً.',
  subtitleEn = 'Have a question about settlements, payouts, or services? Reach us directly via WhatsApp or phone.',
  whatsappMessage,
  compact = false,
}: SupportBannerProps) {
  const { lang } = useLanguage();
  const { supportWhatsappPhone } = usePublicPlatformConfig();
  const waUrl = buildSupportWhatsappUrl(supportWhatsappPhone, whatsappMessage);

  return (
    <div
      className={`rounded-2xl border border-[#0F4C5C]/20 bg-gradient-to-br from-[#EAF4F6] via-white to-[#FEF3C7]/40 ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      } flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs`}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#0F4C5C] text-white flex items-center justify-center shrink-0">
          <Headphones className="w-5 h-5" />
        </div>
        <div>
          <p className="font-extrabold text-sm text-[#0F4C5C]">{lang === 'ar' ? titleAr : titleEn}</p>
          <p className="text-xs text-slate-600 mt-0.5">{lang === 'ar' ? subtitleAr : subtitleEn}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <a
          href={waUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-xs min-h-[40px]"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{lang === 'ar' ? 'تواصل عبر واتساب' : 'WhatsApp Support'}</span>
        </a>
        <a
          href={`tel:${supportWhatsappPhone}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[#0F4C5C] text-xs font-bold font-mono min-h-[40px]"
          dir="ltr"
        >
          <Phone className="w-3.5 h-3.5" />
          <span>{supportWhatsappPhone}</span>
        </a>
      </div>
    </div>
  );
}
