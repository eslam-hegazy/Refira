import type { CSSProperties } from 'react';

/**
 * Refira skeleton kit — shimmer placeholders shown while data is loading.
 * All blocks are aria-hidden; wrap groups with <SkeletonGroup> to announce "loading" to screen readers.
 */

export function Skeleton({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return <div aria-hidden="true" className={`rf-skeleton rounded-lg ${className}`} style={style} />;
}

export function SkeletonGroup({ children, className = '', label = 'Loading…' }: { children: React.ReactNode; className?: string; label?: string }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Multi-line text placeholder (last line shorter). */
export function SkeletonText({ lines = 3, className = '' }: { lines?: number; className?: string }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={`h-3 ${i === lines - 1 && lines > 1 ? 'w-3/5' : 'w-full'}`} />
      ))}
    </div>
  );
}

/** Matches <StatCard /> layout. */
export function SkeletonStatCard() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 space-y-2.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-2.5 w-20" />
        </div>
        <Skeleton className="w-11 h-11 rounded-xl shrink-0" />
      </div>
    </div>
  );
}

/** Grid of stat-card skeletons. */
export function SkeletonStatGrid({ count = 4, className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4' }: { count?: number; className?: string }) {
  return (
    <SkeletonGroup className={className}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonStatCard key={i} />
      ))}
    </SkeletonGroup>
  );
}

/** Generic content card: avatar/badge + title + 2 lines + action button. */
export function SkeletonCard({ withAction = true, withAvatar = false }: { withAction?: boolean; withAvatar?: boolean }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3 flex-1 min-w-0">
        {withAvatar && <Skeleton className="w-12 h-12 rounded-xl shrink-0" />}
        <div className="flex-1 space-y-2.5 min-w-0">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-4 w-40" />
          </div>
          <Skeleton className="h-3 w-3/4 max-w-sm" />
          <div className="flex gap-2">
            <Skeleton className="h-6 w-24 rounded-lg" />
            <Skeleton className="h-6 w-20 rounded-lg" />
          </div>
        </div>
      </div>
      {withAction && (
        <div className="flex gap-2">
          <Skeleton className="h-10 w-28 rounded-xl" />
          <Skeleton className="h-10 w-32 rounded-xl" />
        </div>
      )}
    </div>
  );
}

/** Vertical list of card skeletons. */
export function SkeletonList({ rows = 4, withAction = true, withAvatar = false, className = 'grid gap-3' }: { rows?: number; withAction?: boolean; withAvatar?: boolean; className?: string }) {
  return (
    <SkeletonGroup className={className}>
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonCard key={i} withAction={withAction} withAvatar={withAvatar} />
      ))}
    </SkeletonGroup>
  );
}

/** Mirrors <OfferCard /> layout (image + badges, title, clinic, meta, doctor pills, footer price + CTA). */
export function SkeletonTile({ withImage = true }: { withImage?: boolean }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between">
      <div>
        {withImage && (
          <div className="relative h-40">
            <Skeleton className="h-40 w-full rounded-none" />
            <div className="absolute top-3 start-3 flex items-center gap-1.5">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-12 rounded-full" />
            </div>
          </div>
        )}
        <div className="p-5 space-y-2.5">
          <Skeleton className="h-5 w-4/5" />
          <Skeleton className="h-3.5 w-2/5" />
          <div className="flex items-center gap-3 pt-0.5">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-3.5 w-24" />
          </div>
          <div className="flex gap-1.5 pt-0.5">
            <Skeleton className="h-5 w-24 rounded-md" />
            <Skeleton className="h-5 w-20 rounded-md" />
          </div>
        </div>
      </div>
      <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-6 w-24" />
        </div>
        <Skeleton className="h-11 w-24 rounded-xl shrink-0" />
      </div>
    </div>
  );
}

export function SkeletonTileGrid({ count = 6, withImage = true, className = 'grid sm:grid-cols-2 lg:grid-cols-3 gap-5', label }: { count?: number; withImage?: boolean; className?: string; label?: string }) {
  return (
    <SkeletonGroup className={className} label={label}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonTile key={i} withImage={withImage} />
      ))}
    </SkeletonGroup>
  );
}

/** Table skeleton with header + rows. */
export function SkeletonTable({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <SkeletonGroup className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="grid gap-4 px-4 py-3 bg-slate-50 border-b border-slate-200" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-3 w-2/3" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-4 px-4 py-4 border-b border-slate-100 last:border-b-0" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className={`h-3.5 ${c === 0 ? 'w-4/5' : c % 2 ? 'w-1/2' : 'w-3/5'}`} />
          ))}
        </div>
      ))}
    </SkeletonGroup>
  );
}

/** Chart panel skeleton. */
export function SkeletonChart({ height = 280 }: { height?: number }) {
  const bars = [45, 70, 35, 85, 55, 65, 40, 75, 50, 60];
  return (
    <SkeletonGroup className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex items-center justify-between mb-5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-28 rounded-xl" />
      </div>
      <div className="flex items-end gap-3" style={{ height }}>
        {bars.map((h, i) => (
          <Skeleton key={i} className="flex-1 rounded-t-lg rounded-b-none" style={{ height: `${h}%` }} />
        ))}
      </div>
    </SkeletonGroup>
  );
}

/** Form / settings panel skeleton. */
export function SkeletonForm({ fields = 4 }: { fields?: number }) {
  return (
    <SkeletonGroup className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      ))}
      <Skeleton className="h-11 w-40 rounded-xl" />
    </SkeletonGroup>
  );
}

/** Full page skeleton: header + stats + list. */
export function SkeletonPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-3.5 w-80 max-w-full" />
      </div>
      <SkeletonStatGrid count={4} />
      <SkeletonList rows={3} />
    </div>
  );
}
