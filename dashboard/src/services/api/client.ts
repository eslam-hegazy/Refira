import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import type { ApiResponse, AuthResponse } from './types';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  return BASE_URL ? `${BASE_URL}${url.startsWith('/') ? '' : '/'}${url}` : url;
}

const ACCESS_TOKEN_KEY = 'refira_access_token';
const REFRESH_TOKEN_KEY = 'refira_refresh_token';
const GET_CACHE_TTL_MS = 60_000; // 60s in-memory GET cache (auto-invalidated on any write)

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStorage(key: string, val: string | null) {
  try {
    if (val) localStorage.setItem(key, val);
    else localStorage.removeItem(key);
  } catch {
    // ignore storage quota errors
  }
}

let accessToken: string | null = readStorage(ACCESS_TOKEN_KEY);
let refreshToken: string | null = readStorage(REFRESH_TOKEN_KEY);
let currentLang: 'ar' | 'en' = 'ar';
let onAuthExpired: (() => void) | null = null;

export function setApiAccessToken(token: string | null) {
  accessToken = token;
  writeStorage(ACCESS_TOKEN_KEY, token);
}

export function getStoredAccessToken(): string | null {
  return accessToken;
}

export function setApiRefreshToken(token: string | null) {
  refreshToken = token;
  writeStorage(REFRESH_TOKEN_KEY, token);
}

export function getStoredRefreshToken(): string | null {
  return refreshToken;
}

export function setApiLanguage(lang: 'ar' | 'en') {
  currentLang = lang;
  clearApiCache();
}

export function setOnAuthExpired(cb: () => void) {
  onAuthExpired = cb;
}

// ---- Lightweight 30s in-memory GET cache for snappy tab navigation ----
interface CacheEntry {
  response: AxiosResponse;
  expiresAt: number;
}
const getCache = new Map<string, CacheEntry>();

export function clearApiCache() {
  getCache.clear();
}

function buildCacheKey(config: InternalAxiosRequestConfig): string {
  const params = config.params ? JSON.stringify(config.params) : '';
  return `${currentLang}|${config.url ?? ''}|${params}`;
}

function isCacheableGet(config: InternalAxiosRequestConfig): boolean {
  const method = (config.method || 'get').toLowerCase();
  if (method !== 'get') return false;
  if (config.responseType === 'blob' || config.responseType === 'arraybuffer') return false;
  const url = config.url ?? '';
  if (url.includes('/api/v1/auth/') || url.includes('/backup/export')) return false;
  return true;
}

// ---- Global network activity (drives <TopProgressBar />) ----
let inFlight = 0;
const activityListeners = new Set<(count: number) => void>();
function emitActivity() {
  activityListeners.forEach((l) => l(inFlight));
}
function trackStart() {
  inFlight += 1;
  emitActivity();
}
function trackEnd() {
  inFlight = Math.max(0, inFlight - 1);
  emitActivity();
}
export function subscribeToNetworkActivity(listener: (count: number) => void): () => void {
  activityListeners.add(listener);
  listener(inFlight);
  return () => {
    activityListeners.delete(listener);
  };
}

export const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true, // Send HttpOnly refresh cookie automatically when same-site
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const method = (config.method || 'get').toLowerCase();
  if (method !== 'get') {
    // Any mutation immediately invalidates cached GET responses so fresh data is loaded
    clearApiCache();
  } else if (isCacheableGet(config)) {
    const key = buildCacheKey(config);
    const cached = getCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      config.adapter = async () => ({
        ...cached.response,
        config,
      });
      return config;
    }
  }

  trackStart();
  config.headers['Accept-Language'] = currentLang;
  if (config.data instanceof FormData) {
    if (typeof config.headers.delete === 'function') {
      config.headers.delete('Content-Type');
    } else {
      delete (config.headers as Record<string, unknown>)['Content-Type'];
    }
  }
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

let refreshingPromise: Promise<string | null> | null = null;

api.interceptors.response.use(
  (res) => {
    // Only decrement inFlight if this wasn't served from our local adapter cache
    if (!res.config.adapter || typeof res.config.adapter !== 'function') {
      trackEnd();
    }
    if (isCacheableGet(res.config) && res.status === 200) {
      if (getCache.size > 120) getCache.clear();
      getCache.set(buildCacheKey(res.config), {
        response: res,
        expiresAt: Date.now() + GET_CACHE_TTL_MS,
      });
    }
    return res;
  },
  async (error: AxiosError<ApiResponse<unknown>>) => {
    trackEnd();
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !original.url?.includes('/api/v1/auth/login') &&
      !original.url?.includes('/api/v1/auth/refresh')
    ) {
      original._retry = true;
      try {
        if (!refreshingPromise) {
          refreshingPromise = axios
            .post<ApiResponse<AuthResponse>>(
              `${BASE_URL}/api/v1/auth/refresh`,
              refreshToken ? { refreshToken } : {},
              { withCredentials: true }
            )
            .then((r) => {
              const data = r.data.data;
              const newToken = data?.accessToken ?? null;
              setApiAccessToken(newToken);
              if (data?.refreshToken) {
                setApiRefreshToken(data.refreshToken);
              }
              return newToken;
            })
            .catch(() => {
              setApiAccessToken(null);
              setApiRefreshToken(null);
              onAuthExpired?.();
              return null;
            })
            .finally(() => {
              refreshingPromise = null;
            });
        }
        const nextToken = await refreshingPromise;
        if (nextToken) {
          original.headers.Authorization = `Bearer ${nextToken}`;
          return api(original);
        }
      } catch {
        // fall through
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err: unknown, fallback = 'حدث خطأ غير متوقع'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as ApiResponse<unknown> | undefined;
    if (data?.message) return data.message;
  }
  return fallback;
}
