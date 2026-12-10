import { useState } from 'react';
import { Check, Copy, MessageCircle, Send, Share2 } from 'lucide-react';
import { useLanguage } from '../../app/providers/LanguageContext';

interface SocialShareBarProps {
  url: string;
  shareText: string;
  compact?: boolean;
}

/**
 * Reusable 1-click social sharing strip (WhatsApp, Facebook, Telegram, X, Instagram/TikTok copy, Mobile Share).
 */
export function SocialShareBar({ url, shareText, compact = false }: SocialShareBarProps) {
  const { lang } = useLanguage();
  const ar = lang === 'ar';
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);

  const fullText = `${shareText}\n${url}`;
  const encodedFull = encodeURIComponent(fullText);
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(shareText);

  const copyForPlatform = (platform: string, openUrl?: string) => {
    navigator.clipboard.writeText(fullText);
    setCopiedTarget(platform);
    setTimeout(() => setCopiedTarget(null), 1800);
    if (openUrl) {
      window.open(openUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Refira', text: shareText, url });
        return;
      } catch {
        // user cancelled
      }
    }
    copyForPlatform('link');
  };

  const btnBase = compact
    ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition-colors'
    : 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-colors';

  return (
    <div className="space-y-2">
      <p className="text-[11px] font-extrabold text-slate-500">
        {ar ? 'مشاركة سريعة على السوشيال ميديا:' : 'Quick share on social media:'}
      </p>
      <div className="flex flex-wrap gap-2">
        <a
          href={`https://wa.me/?text=${encodedFull}`}
          target="_blank"
          rel="noreferrer"
          className={`${btnBase} bg-emerald-600 hover:bg-emerald-700 text-white`}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>{ar ? 'واتساب' : 'WhatsApp'}</span>
        </a>

        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`}
          target="_blank"
          rel="noreferrer"
          className={`${btnBase} bg-blue-600 hover:bg-blue-700 text-white`}
        >
          <span className="font-black">f</span>
          <span>{ar ? 'فيسبوك' : 'Facebook'}</span>
        </a>

        <button
          type="button"
          onClick={() => copyForPlatform('ig', 'https://www.instagram.com/')}
          className={`${btnBase} bg-gradient-to-r from-pink-600 to-amber-500 hover:opacity-90 text-white`}
        >
          {copiedTarget === 'ig' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedTarget === 'ig' ? (ar ? 'نُسخ لإنستجرام ✓' : 'Copied for IG ✓') : ar ? 'إنستجرام' : 'Instagram'}</span>
        </button>

        <button
          type="button"
          onClick={() => copyForPlatform('tt', 'https://www.tiktok.com/')}
          className={`${btnBase} bg-slate-900 hover:bg-slate-800 text-white`}
        >
          {copiedTarget === 'tt' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedTarget === 'tt' ? (ar ? 'نُسخ لتيك توك ✓' : 'Copied for TikTok ✓') : ar ? 'تيك توك' : 'TikTok'}</span>
        </button>

        <a
          href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`}
          target="_blank"
          rel="noreferrer"
          className={`${btnBase} bg-sky-500 hover:bg-sky-600 text-white`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>{ar ? 'تليجرام' : 'Telegram'}</span>
        </a>

        <a
          href={`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`}
          target="_blank"
          rel="noreferrer"
          className={`${btnBase} bg-slate-800 hover:bg-slate-950 text-white`}
        >
          <span className="font-black">𝕏</span>
          <span>X</span>
        </a>

        <button
          type="button"
          onClick={() => void nativeShare()}
          className={`${btnBase} bg-[#EAF4F6] hover:bg-[#0F4C5C] text-[#0F4C5C] hover:text-white`}
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{copiedTarget === 'link' ? (ar ? 'تم النسخ ✓' : 'Copied ✓') : ar ? 'مشاركة' : 'Share'}</span>
        </button>
      </div>
    </div>
  );
}
