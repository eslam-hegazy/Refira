import { useLanguage } from '../../app/providers/LanguageContext';
import { tStatus } from '../../lib/i18n/labels';

export function StatusBadge({ status }: { status: string }) {
  const { lang } = useLanguage();
  const styles: Record<string, string> = {
    ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    FORCE_COMPLETED: 'bg-teal-50 text-[#0F4C5C] border-teal-200',
    CONFIRMED: 'bg-sky-50 text-sky-700 border-sky-200',
    CONTACTED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    NEW: 'bg-[#FEF3C7] text-[#B45309] border-amber-200',
    PENDING: 'bg-[#FEF3C7] text-[#B45309] border-amber-200',
    PENDING_APPROVAL: 'bg-[#FEF3C7] text-[#B45309] border-amber-200',
    PENDING_REVIEW: 'bg-[#FEF3C7] text-[#B45309] border-amber-200',
    RESTRICTED: 'bg-orange-50 text-orange-700 border-orange-200',
    PAUSED: 'bg-slate-100 text-slate-600 border-slate-200',
    INACTIVE: 'bg-slate-100 text-slate-600 border-slate-200',
    ARCHIVED: 'bg-slate-100 text-slate-500 border-slate-200',
    SUSPENDED: 'bg-rose-50 text-rose-700 border-rose-200',
    REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
    NO_SHOW: 'bg-rose-50 text-rose-700 border-rose-200',
    CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
    EXPIRED: 'bg-slate-100 text-slate-500 border-slate-200',
  };

  const cls = styles[status] ?? 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${cls}`}>
      {tStatus(status, lang)}
    </span>
  );
}
