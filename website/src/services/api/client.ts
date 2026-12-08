import axios from 'axios';
import type { ApiResponse } from './types';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

let currentLang: 'ar' | 'en' = 'ar';
export function setApiLang(lang: 'ar' | 'en') {
  currentLang = lang;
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
  trackStart();
  config.headers['Accept-Language'] = currentLang;
  return config;
});

api.interceptors.response.use(
  (res) => {
    trackEnd();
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
    if (data?.errors) {
      const first = Object.values(data.errors)[0];
      if (first) return first;
    }
    if (data?.message) return data.message;
  }
  return fallback;
}
