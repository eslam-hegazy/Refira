import axios, { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import type { ApiResponse } from './types';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  return BASE_URL ? `${BASE_URL}${url.startsWith('/') ? '' : '/'}${url}` : url;
}
const PUBLIC_GET_CACHE_TTL_MS = 60_000; // 60s client-side cache for snappy clinic & offer browsing

let currentLang: 'ar' | 'en' = 'ar';
const getCache = new Map<string, { response: AxiosResponse; expiresAt: number }>();

export function setApiLang(lang: 'ar' | 'en') {
  currentLang = lang;
  getCache.clear();
}

function buildKey(config: InternalAxiosRequestConfig): string {
  const params = config.params ? JSON.stringify(config.params) : '';
  return `${currentLang}|${config.url ?? ''}|${params}`;
}

function isCacheable(config: InternalAxiosRequestConfig): boolean {
  if ((config.method || 'get').toLowerCase() !== 'get') return false;
  const url = config.url ?? '';
  // Never cache referral click tracking (/r/:refCode)
  if (url.includes('/api/v1/public/r/')) return false;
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
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (isCacheable(config)) {
    const cached = getCache.get(buildKey(config));
    if (cached && cached.expiresAt > Date.now()) {
      config.adapter = async () => ({ ...cached.response, config });
      return config;
    }
  }
  trackStart();
  config.headers['Accept-Language'] = currentLang;
  return config;
});

api.interceptors.response.use(
  (res) => {
    if (!res.config.adapter || typeof res.config.adapter !== 'function') {
      trackEnd();
    }
    if (isCacheable(res.config) && res.status === 200) {
      if (getCache.size > 100) getCache.clear();
      getCache.set(buildKey(res.config), {
        response: res,
        expiresAt: Date.now() + PUBLIC_GET_CACHE_TTL_MS,
      });
    }
    return res;
  },
  (error) => {
    trackEnd();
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
