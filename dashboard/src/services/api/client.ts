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

export const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true, // Send HttpOnly refresh cookie automatically
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  config.headers['Accept-Language'] = currentLang;
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

let refreshingPromise: Promise<string | null> | null = null;

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError<ApiResponse<unknown>>) => {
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
