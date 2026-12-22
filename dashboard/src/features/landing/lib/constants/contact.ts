export const PLATFORM_WHATSAPP_LOCAL = '01557888572';
export const PLATFORM_WHATSAPP_WA = '201557888572';
export const OFFICIAL_BUSINESS_EMAIL = 'businessrefira@gmail.com';
export const OFFICIAL_BUSINESS_NAME = 'Refira Business';

export function buildPlatformWhatsAppUrl(message: string): string {
  return `https://wa.me/${PLATFORM_WHATSAPP_WA}?text=${encodeURIComponent(message)}`;
}

export function buildBusinessMailtoUrl(subject: string, body: string): string {
  return `mailto:${OFFICIAL_BUSINESS_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
