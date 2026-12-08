import { useEffect, useState } from 'react';
import { api } from '../../services/api/client';
import type { ApiResponse } from '../../services/api/types';

export const DEFAULT_SUPPORT_PHONE = '+201557888572';

export interface PublicPlatformConfig {
  supportWhatsappPhone: string;
  partnerReferralPercent: number;
}

let cachedConfig: PublicPlatformConfig | null = null;

export function normalizeWhatsappDigits(phone: string): string {
  const digits = (phone || DEFAULT_SUPPORT_PHONE).replace(/\D/g, '');
  if (digits.startsWith('01') && digits.length === 11) {
    return '2' + digits;
  }
  return digits || '201557888572';
}

export function buildSupportWhatsappUrl(phone: string, message: string): string {
  const wa = normalizeWhatsappDigits(phone);
  return `https://wa.me/${wa}?text=${encodeURIComponent(message)}`;
}

export function usePublicPlatformConfig(): PublicPlatformConfig {
  const [cfg, setCfg] = useState<PublicPlatformConfig>(
    cachedConfig || { supportWhatsappPhone: DEFAULT_SUPPORT_PHONE, partnerReferralPercent: 1.5 }
  );

  useEffect(() => {
    if (cachedConfig) return;
    api
      .get<ApiResponse<PublicPlatformConfig>>('/api/v1/public/config')
      .then((res) => {
        if (res.data?.data) {
          cachedConfig = res.data.data;
          setCfg(res.data.data);
        }
      })
      .catch(() => {
        // Fallback to defaults
      });
  }, []);

  return cfg;
}
