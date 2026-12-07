import { MessageCircle } from 'lucide-react';
import { RefiraLogo } from '../../components/common/RefiraLogo';
import { useLanguage } from '../../context/LanguageContext';
import { getTranslations } from '../../content/i18n';
import type { LegalDocType } from '../../content/legalContent';
import { buildPlatformWhatsAppUrl, PLATFORM_WHATSAPP_LOCAL } from '../../lib/constants/contact';

interface FooterSectionProps {
  onOpenLegal: (doc: LegalDocType) => void;
}

export function FooterSection({ onOpenLegal }: FooterSectionProps) {
  const { lang } = useLanguage();
  const t = getTranslations(lang);
  const f = t.footer;
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#0F4C5C] text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 items-start">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-4">
            <RefiraLogo variant="white" size="lg" showSub />
            <p className="mt-4 text-sm text-white/80 leading-relaxed max-w-sm">{f.desc}</p>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-extrabold text-[#F59E0B] mb-3.5">{f.quickLinks}</h3>
            <ul className="space-y-2.5 text-sm">
              {t.nav.links.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-white/80 hover:text-white transition-colors inline-block py-0.5"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal & Policies */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-extrabold text-[#F59E0B] mb-3.5">{f.legalTitle}</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="text-white/80 hover:text-white transition-colors py-0.5 text-start cursor-pointer"
                >
                  {f.terms}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="text-white/80 hover:text-white transition-colors py-0.5 text-start cursor-pointer"
                >
                  {f.privacy}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('medical')}
                  className="text-white/80 hover:text-white transition-colors py-0.5 text-start cursor-pointer"
                >
                  {f.medicalPolicy}
                </button>
              </li>
            </ul>
          </div>

          {/* Launch Info */}
          <div className="sm:col-span-2 lg:col-span-3">
            <h3 className="text-sm font-extrabold text-[#F59E0B] mb-3.5">{f.launchTitle}</h3>
            <p className="text-sm text-white/80 leading-relaxed">{f.launchDesc}</p>
            <a
              href="#early-access"
              className="mt-4 inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 hover:text-white text-sm font-extrabold transition-colors"
            >
              {f.launchCta}
            </a>
            <div className="mt-3">
              <a
                href={buildPlatformWhatsAppUrl(
                  lang === 'ar'
                    ? 'مرحباً فريق ريفيرا، عندي استفسار بخصوص الانضمام للمنصة'
                    : 'Hello Refira team, I have a question about joining the platform'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-300 hover:text-emerald-200 transition-colors py-1"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span dir="ltr">{PLATFORM_WHATSAPP_LOCAL}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/70">
          <p>
            © {year} {f.copyright}
          </p>
          <p>{f.responsiveNote}</p>
        </div>
      </div>
    </footer>
  );
}
