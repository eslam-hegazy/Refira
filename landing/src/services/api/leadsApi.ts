import type { Language } from '../../context/LanguageContext';

export type LeadType = 'DOCTOR' | 'BLOGGER';

export interface SocialAccountPayload {
  platform: 'INSTAGRAM' | 'TIKTOK' | 'YOUTUBE' | 'FACEBOOK';
  profileUrl: string;
  followersCount: number;
}

export interface LeadPayload {
  leadType: LeadType;
  fullName: string;
  entityName?: string;
  specialtyOrNiche: string;
  city?: string;
  whatsappPhone: string;
  socialUrl?: string;
  socialAccounts?: SocialAccountPayload[];
  termsAccepted: boolean;
  website?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string>;
}

export class LeadApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'LeadApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export async function submitLead(
  payload: LeadPayload,
  lang: Language
): Promise<{ id: number; message: string }> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/v1/public/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'Accept-Language': lang,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new LeadApiError(
      lang === 'ar'
        ? 'تعذر الاتصال بالسيرفر، تأكد من اتصالك بالإنترنت وحاول مرة أخرى.'
        : 'Could not reach the server. Please check your connection and try again.',
      0
    );
  }

  let body: ApiResponse<{ id: number }> | null = null;
  try {
    body = (await response.json()) as ApiResponse<{ id: number }>;
  } catch {
    // Non-JSON server error fallback
  }

  if (!response.ok || !body?.success) {
    const message =
      body?.message ??
      (response.status === 429
        ? lang === 'ar'
          ? 'عدد محاولات كبير، من فضلك انتظر دقيقة وحاول مرة أخرى.'
          : 'Too many attempts. Please wait a minute and try again.'
        : lang === 'ar'
          ? 'حدث خطأ أثناء التسجيل، حاول مرة أخرى.'
          : 'An error occurred during registration. Please try again.');
    throw new LeadApiError(message, response.status, body?.errors);
  }

  return {
    id: body.data?.id ?? 0,
    message: body.message,
  };
}
