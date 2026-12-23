import { Navigate, Outlet } from 'react-router-dom';
import { getHomeRouteForRole, useAuth } from '../providers/AuthContext';
import type { Role } from '../../services/api/types';
import { RefiraLogoLoader } from '../../components/ui/RefiraLogoLoader';

interface ProtectedRouteProps {
  allowedRoles?: Role[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return <RefiraLogoLoader />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }

  return <Outlet />;
}
