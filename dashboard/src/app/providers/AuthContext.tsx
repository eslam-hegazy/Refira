import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  api,
  clearApiCache,
  getStoredAccessToken,
  getStoredRefreshToken,
  setApiAccessToken,
  setApiRefreshToken,
  setOnAuthExpired,
} from '../../services/api/client';
import type { ApiResponse, AuthResponse, Role, UserProfile } from '../../services/api/types';

const USER_PROFILE_KEY = 'refira_user_profile';

function readCachedUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(USER_PROFILE_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(u: UserProfile | null) {
  try {
    if (u) localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(u));
    else localStorage.removeItem(USER_PROFILE_KEY);
  } catch {
    // ignore storage errors
  }
}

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
  const cachedUser = getStoredAccessToken() ? readCachedUser() : null;
  const [user, setUser] = useState<UserProfile | null>(cachedUser);
  // If we already have a cached token + user profile, render immediately without blocking!
  const [loading, setLoading] = useState<boolean>(!cachedUser);

  const clearSession = () => {
    setApiAccessToken(null);
    setApiRefreshToken(null);
    writeCachedUser(null);
    clearApiCache();
    setUser(null);
  };

  useEffect(() => {
    setOnAuthExpired(clearSession);

    const existingAccess = getStoredAccessToken();
    const existingRefresh = getStoredRefreshToken();

    if (existingAccess) {
      // Silently verify & update profile (Axios auto-refreshes if access token expired!)
      api
        .get<ApiResponse<UserProfile>>('/api/v1/auth/me')
        .then((res) => {
          if (res.data.success && res.data.data) {
            setUser(res.data.data);
            writeCachedUser(res.data.data);
          }
        })
        .catch(() => {
          clearSession();
        })
        .finally(() => setLoading(false));
      return;
    }

    // No cached access token — try silent refresh using stored refresh token or HttpOnly cookie
    api
      .post<ApiResponse<AuthResponse>>(
        '/api/v1/auth/refresh',
        existingRefresh ? { refreshToken: existingRefresh } : {}
      )
      .then((res) => {
        if (res.data.success && res.data.data) {
          setApiAccessToken(res.data.data.accessToken);
          if (res.data.data.refreshToken) {
            setApiRefreshToken(res.data.data.refreshToken);
          }
          setUser(res.data.data.user);
          writeCachedUser(res.data.data.user);
        }
      })
      .catch(() => {
        clearSession();
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string): Promise<UserProfile> => {
    const res = await api.post<ApiResponse<AuthResponse>>('/api/v1/auth/login', { email, password });
    clearApiCache();
    setApiAccessToken(res.data.data.accessToken);
    if (res.data.data.refreshToken) {
      setApiRefreshToken(res.data.data.refreshToken);
    }
    setUser(res.data.data.user);
    writeCachedUser(res.data.data.user);
    return res.data.data.user;
  };

  const logout = async () => {
    try {
      const rt = getStoredRefreshToken();
      await api.post('/api/v1/auth/logout', rt ? { refreshToken: rt } : {});
    } finally {
      clearSession();
    }
  };

  const refreshProfile = async () => {
    const res = await api.get<ApiResponse<UserProfile>>('/api/v1/auth/me');
    setUser(res.data.data);
    writeCachedUser(res.data.data);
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
