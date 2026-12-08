import { useEffect, useState } from 'react';
import { ExternalLink, ImageOff } from 'lucide-react';
import { api } from '../../services/api/client';
import { useLanguage } from '../../app/providers/LanguageContext';
import { Skeleton, SkeletonGroup } from '../ui/Skeleton';

interface AuthImageProps {
  src: string;
  alt: string;
  className?: string;
}

/**
 * Loads a JWT-protected image (such as a settlement/payout receipt) via Axios blob
 * and renders it inline with a button to open full-size in a new tab.
 */
export function AuthImage({ src, alt, className = 'w-full max-h-80 object-contain rounded-xl border border-slate-200 bg-slate-50' }: AuthImageProps) {
  const { lang } = useLanguage();
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    setFailed(false);
    setBlobUrl(null);

    api
      .get<Blob>(src, { responseType: 'blob' })
      .then((res) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(res.data);
        setBlobUrl(createdUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [src]);

  if (failed) {
    return (
      <div className="p-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center gap-2 text-xs text-slate-500 text-center">
        <ImageOff className="w-6 h-6 text-slate-400" />
        <span>{lang === 'ar' ? 'تعذر تحميل الصورة أو الوثيقة المرفقة' : 'Unable to load attached image or document'}</span>
      </div>
    );
  }

  if (!blobUrl) {
    return (
      <SkeletonGroup label={lang === 'ar' ? 'جاري تحميل الإيصال...' : 'Loading receipt...'}>
        <Skeleton className={`min-h-40 ${className}`} />
      </SkeletonGroup>
    );
  }

  return (
    <div className="space-y-2 rf-fade-in">
      <a href={blobUrl} target="_blank" rel="noreferrer" className="block group">
        <img src={blobUrl} alt={alt} className={className} />
      </a>
      <a
        href={blobUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F4C5C] hover:underline"
      >
        <ExternalLink className="w-3.5 h-3.5" />
        <span>{lang === 'ar' ? 'فتح الصورة بالحجم الكامل' : 'Open full-size image'}</span>
      </a>
    </div>
  );
}
