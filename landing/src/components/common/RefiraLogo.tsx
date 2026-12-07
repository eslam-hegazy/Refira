import { useLanguage } from '../../context/LanguageContext';
import { getTranslations } from '../../content/i18n';

interface RefiraLogoProps {
  variant?: 'color' | 'white';
  size?: 'sm' | 'md' | 'lg';
  showSub?: boolean;
}

export function RefiraLogo({
  variant = 'color',
  size = 'md',
  showSub = false,
}: RefiraLogoProps) {
  const { lang } = useLanguage();
  const t = getTranslations(lang);

  const iconSize = size === 'sm' ? 32 : size === 'lg' ? 44 : 38;
  const primaryStroke = variant === 'white' ? '#FFFFFF' : '#0F4C5C';
  const accentStroke = '#F59E0B';
  const textColor = variant === 'white' ? 'text-white' : 'text-[#0F4C5C]';
  const subColor = variant === 'white' ? 'text-white/75' : 'text-slate-500';
  const textSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M32 10C36.418 10 40 13.582 40 18V28H24V18C24 13.582 27.582 10 32 10Z"
          stroke={primaryStroke}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10 32C10 27.582 13.582 24 18 24H28V40H18C13.582 40 10 36.418 10 32Z"
          stroke={primaryStroke}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M54 32C54 36.418 50.418 40 46 40H36V24H46C50.418 24 54 27.582 54 32Z"
          stroke={accentStroke}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M32 54C27.582 54 24 50.418 24 46V36H40V46C40 50.418 36.418 54 32 54Z"
          stroke={accentStroke}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M24 24H40"
          stroke={primaryStroke}
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path
          d="M40 24V40"
          stroke={accentStroke}
          strokeWidth="5.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span className={`font-extrabold tracking-tight ${textSize} ${textColor}`}>
          {t.brand.name}
        </span>
        {showSub && (
          <span
            className={`text-[11px] font-semibold tracking-wider uppercase mt-0.5 ${subColor}`}
          >
            {t.brand.sub}
          </span>
        )}
      </span>
    </span>
  );
}
