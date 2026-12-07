import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, setApiAccessToken, setOnAuthExpired } from '../../services/api/client';
import type { ApiResponse, AuthResponse, Role, UserProfile } from '../../services/api/types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getHomeRouteForRole(role: Role): string {
  switch (role) {
    case 'SUPER_ADMIN':
    case 'FINANCE_ADMIN':
    case 'SUPPORT_AGENT':
      return '/admin';
    case 'DOCTOR':
      return '/doctor';
    case 'RECEPTIONIST':
      return '/receptionist';
    case 'BLOGGER':
      return '/blogger';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setOnAuthExpired(() => {
      setUser(null);
      setApiAccessToken(null);
    });

    // Try silent session restore via HttpOnly refresh cookie
    api
      .post<ApiResponse<AuthResponse>>('/api/v1/auth/refresh')
      .then((res) => {
        if (res.data.success && res.data.data) {
          setApiAccessToken(res.data.data.accessToken);
          setUser(res.data.data.user);
        }
      })
      .catch(() => {
        setApiAccessToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string): Promise<UserProfile> => {
    const res = await api.post<ApiResponse<AuthResponse>>('/api/v1/auth/login', { email, password });
    setApiAccessToken(res.data.data.accessToken);
    setUser(res.data.data.user);
    return res.data.data.user;
  };

  const logout = async () => {
    try {
      await api.post('/api/v1/auth/logout');
    } finally {
      setApiAccessToken(null);
      setUser(null);
    }
  };

  const refreshProfile = async () => {
    const res = await api.get<ApiResponse<UserProfile>>('/api/v1/auth/me');
    setUser(res.data.data);
  };

  const hasPermission = (perm: string) => !!user?.permissions?.includes(perm);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshProfile, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
