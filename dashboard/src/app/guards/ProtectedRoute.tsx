import { Navigate, Outlet } from 'react-router-dom';
import { getHomeRouteForRole, useAuth } from '../providers/AuthContext';
import type { Role } from '../../services/api/types';
import { Skeleton, SkeletonPage } from '../../components/ui/Skeleton';

interface ProtectedRouteProps {
  allowedRoles?: Role[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex">
        <aside className="hidden lg:flex flex-col gap-3 w-64 shrink-0 bg-[#0F4C5C] p-5">
          <div className="h-9 w-32 rounded-lg bg-white/15 mb-4" />
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-10 rounded-xl bg-white/10 animate-pulse" />
          ))}
        </aside>
        <main className="flex-1 min-w-0">
          <div className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-5">
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-9 w-9 rounded-full" />
          </div>
          <div className="p-4 sm:p-6 lg:p-8">
            <SkeletonPage />
          </div>
        </main>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }

  return <Outlet />;
}
