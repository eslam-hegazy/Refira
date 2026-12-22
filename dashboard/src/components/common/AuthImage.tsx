import { useEffect, useState } from 'react';
import { Download, ExternalLink, Eye, FileText, ImageOff, Maximize2, X } from 'lucide-react';
import { api } from '../../services/api/client';
import { useLanguage } from '../../app/providers/LanguageContext';
import { Skeleton, SkeletonGroup } from '../ui/Skeleton';

interface AuthImageProps {
  src: string;
  alt: string;
  className?: string;
}

/**
 * Loads a JWT-protected image or PDF via Axios blob and previews it INLINE
 * inside the page + provides a full-screen in-app preview modal (no forced download).
 */
export function AuthImage({
  src,
  alt,
  className = 'w-full max-h-80 object-contain rounded-xl border border-slate-200 bg-slate-50',
}: AuthImageProps) {
  const { lang } = useLanguage();
  const ar = lang === 'ar';
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isPdf, setIsPdf] = useState(false);
  const [failed, setFailed] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    setFailed(false);
    setBlobUrl(null);

    api
      .get<Blob>(src, { responseType: 'blob' })
      .then((res) => {
        if (!active) return;
        const headerType = String(res.headers?.['content-type'] || '').toLowerCase();
        const blobType = String(res.data.type || '').toLowerCase();
        const looksPdf =
          headerType.includes('application/pdf') ||
          blobType.includes('application/pdf') ||
          src.toLowerCase().split('?')[0].endsWith('.pdf');

        const typedBlob = looksPdf
          ? new Blob([res.data], { type: 'application/pdf' })
          : res.data;

        createdUrl = URL.createObjectURL(typedBlob);
        setIsPdf(looksPdf);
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
        <span>{ar ? 'تعذر تحميل الصورة أو الوثيقة المرفقة' : 'Unable to load attached image or document'}</span>
      </div>
    );
  }

  if (!blobUrl) {
    return (
      <SkeletonGroup label={ar ? 'جاري تحميل الملف...' : 'Loading document...'}>
        <Skeleton className={`min-h-40 ${className}`} />
      </SkeletonGroup>
    );
  }

  return (
    <div className="space-y-2 rf-fade-in">
      {isPdf ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#EAF4F6] border-b border-slate-200">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F4C5C] truncate">
              <FileText className="w-4 h-4 shrink-0" />
              <span className="truncate">{alt || (ar ? 'ملف PDF مرفق' : 'Attached PDF')}</span>
            </span>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-[11px] font-bold shrink-0 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>{ar ? 'تكبير ومعاينة' : 'Fullscreen'}</span>
            </button>
          </div>
          <iframe
            src={`${blobUrl}#toolbar=1&view=FitH`}
            title={alt}
            className="w-full h-72 bg-white"
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="relative block w-full group cursor-zoom-in text-start"
          title={ar ? 'اضغط للمعاينة بالحجم الكامل' : 'Click to preview full-size'}
        >
          <img src={blobUrl} alt={alt} className={className} />
          <span className="absolute bottom-2 end-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/75 text-white text-[11px] font-bold opacity-90 group-hover:opacity-100 transition">
            <Eye className="w-3.5 h-3.5" />
            <span>{ar ? 'معاينة' : 'Preview'}</span>
          </span>
        </button>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F4C5C] hover:underline cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>{ar ? 'فتح المعاينة بالحجم الكامل' : 'Open full-screen preview'}</span>
        </button>
        <a
          href={blobUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#0F4C5C]"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>{ar ? 'نافذة جديدة' : 'New tab'}</span>
        </a>
        <a
          href={blobUrl}
          download={alt || (isPdf ? 'document.pdf' : 'image')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{ar ? 'تحميل' : 'Download'}</span>
        </a>
      </div>

      {/* Fullscreen In-App Preview Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-[#0F4C5C] shrink-0" />
                <span className="text-sm font-black text-[#0F4C5C] truncate">
                  {alt || (ar ? 'معاينة المستند' : 'Document Preview')}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={blobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{ar ? 'نافذة جديدة' : 'New Tab'}</span>
                </a>
                <a
                  href={blobUrl}
                  download={alt || (isPdf ? 'document.pdf' : 'image')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{ar ? 'تحميل' : 'Download'}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-200/70 hover:bg-slate-300 text-slate-800 cursor-pointer"
                  aria-label={ar ? 'إغلاق' : 'Close'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-slate-900/5 p-3 sm:p-4 flex items-center justify-center min-h-[60vh]">
              {isPdf ? (
                <iframe
                  src={`${blobUrl}#toolbar=1&view=FitH`}
                  title={alt}
                  className="w-full h-[78vh] rounded-xl bg-white border border-slate-200"
                />
              ) : (
                <img
                  src={blobUrl}
                  alt={alt}
                  className="max-w-full max-h-[78vh] object-contain rounded-xl shadow-md bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
