import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { ApiResponse, AuthResponse } from './types';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

let accessToken: string | null = null;
let currentLang: 'ar' | 'en' = 'ar';
let onAuthExpired: (() => void) | null = null;

export function setApiAccessToken(token: string | null) {
  accessToken = token;
}

export function setApiLanguage(lang: 'ar' | 'en') {
  currentLang = lang;
}

export function setOnAuthExpired(cb: () => void) {
  onAuthExpired = cb;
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
  withCredentials: true, // Send HttpOnly refresh cookie automatically
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  trackStart();
  config.headers['Accept-Language'] = currentLang;
  if (config.data instanceof FormData) {
    // Let the browser set multipart/form-data with the exact boundary (overrides default application/json)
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
    trackEnd();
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
            .post<ApiResponse<AuthResponse>>(`${BASE_URL}/api/v1/auth/refresh`, {}, { withCredentials: true })
            .then((r) => {
              const newToken = r.data.data?.accessToken ?? null;
              accessToken = newToken;
              return newToken;
            })
            .catch(() => {
              accessToken = null;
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
