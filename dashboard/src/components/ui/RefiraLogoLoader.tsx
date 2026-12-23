import { useLanguage } from '../../app/providers/LanguageContext';

interface RefiraLogoLoaderProps {
  fullScreen?: boolean;
  labelAr?: string;
  labelEn?: string;
}

/**
 * Branded Refira animated logo loader with teal/gold halo ring.
 */
export function RefiraLogoLoader({
  fullScreen = true,
  labelAr = 'جاري التحميل...',
  labelEn = 'Loading...',
}: RefiraLogoLoaderProps) {
  const { lang } = useLanguage();
  const ar = lang === 'ar';

  return (
    <div
      className={
        fullScreen
          ? 'min-h-screen w-full bg-[#F8FAFC] flex flex-col items-center justify-center p-6 select-none'
          : 'w-full py-16 flex flex-col items-center justify-center p-6 select-none'
      }
      role="status"
      aria-live="polite"
    >
      <div className="relative flex items-center justify-center w-24 h-24">
        {/* Outer smooth spinning ring */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-[3px] border-[#0F4C5C]/15 border-t-[#0F4C5C] border-e-[#F59E0B] animate-spin"
          style={{ animationDuration: '1.15s' }}
        />
        {/* Inner soft glow card with Refira official emblem */}
        <div className="w-16 h-16 rounded-2xl bg-white shadow-md shadow-[#0F4C5C]/10 border border-slate-100 flex items-center justify-center animate-pulse">
          <svg width="40" height="40" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M32 10C36.418 10 40 13.582 40 18V28H24V18C24 13.582 27.582 10 32 10Z" stroke="#0F4C5C" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M10 32C10 27.582 13.582 24 18 24H28V40H18C13.582 40 10 36.418 10 32Z" stroke="#0F4C5C" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M54 32C54 36.418 50.418 40 46 40H36V24H46C50.418 24 54 27.582 54 32Z" stroke="#F59E0B" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M32 54C27.582 54 24 50.418 24 46V36H40V46C40 50.418 36.418 54 32 54Z" stroke="#F59E0B" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M24 24H40" stroke="#0F4C5C" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M40 24V40" stroke="#F59E0B" strokeWidth="5.5" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      <p className="mt-4 text-lg font-black text-[#0F4C5C] tracking-tight">
        {ar ? 'ريفيرا' : 'Refira'}
      </p>
      <p className="mt-1 text-xs font-semibold text-slate-500">
        {ar ? labelAr : labelEn}
      </p>
    </div>
  );
}
