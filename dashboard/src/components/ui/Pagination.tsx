import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../app/providers/LanguageContext';

interface PaginationProps {
  /** 0-based current page index */
  page: number;
  totalPages: number;
  totalElements?: number;
  onPageChange: (nextPage: number) => void;
  loading?: boolean;
}

export function Pagination({ page, totalPages, totalElements, onPageChange, loading = false }: PaginationProps) {
  const { lang } = useLanguage();
  const safeTotalPages = Math.max(totalPages, 1);

  if (safeTotalPages <= 1 && (totalElements === undefined || totalElements === 0)) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
      <p className="text-xs font-bold text-slate-500">
        {lang === 'ar'
          ? `صفحة ${page + 1} من ${safeTotalPages}${totalElements !== undefined ? ` • إجمالي ${totalElements.toLocaleString()}` : ''}`
          : `Page ${page + 1} of ${safeTotalPages}${totalElements !== undefined ? ` • ${totalElements.toLocaleString()} total` : ''}`}
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={loading || page <= 0}
          onClick={() => onPageChange(Math.max(0, page - 1))}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed"
        >
          {lang === 'ar' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          <span>{lang === 'ar' ? 'السابق' : 'Previous'}</span>
        </button>

        <span className="px-3 py-1.5 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] text-xs font-extrabold">
          {page + 1}
        </span>

        <button
          type="button"
          disabled={loading || page >= safeTotalPages - 1}
          onClick={() => onPageChange(Math.min(safeTotalPages - 1, page + 1))}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <span>{lang === 'ar' ? 'التالي' : 'Next'}</span>
          {lang === 'ar' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

/** Simple client-side pagination helper for non-paginated list responses */
export function paginateSlice<T>(items: T[], page: number, pageSize: number) {
  const totalElements = items.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / pageSize));
  const safePage = Math.min(Math.max(page, 0), totalPages - 1);
  const start = safePage * pageSize;
  return {
    slice: items.slice(start, start + pageSize),
    page: safePage,
    totalPages,
    totalElements,
  };
}
