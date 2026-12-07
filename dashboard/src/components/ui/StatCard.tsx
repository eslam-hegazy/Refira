import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: ReactNode;
  accent?: 'teal' | 'gold' | 'emerald' | 'rose';
}

export function StatCard({ label, value, sub, icon, accent = 'teal' }: StatCardProps) {
  const accentBg = {
    teal: 'bg-[#EAF4F6] text-[#0F4C5C]',
    gold: 'bg-[#FEF3C7] text-[#D97706]',
    emerald: 'bg-emerald-50 text-emerald-700',
    rose: 'bg-rose-50 text-rose-700',
  }[accent];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-500">{label}</p>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900 tracking-tight">{value}</p>
          {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${accentBg}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
