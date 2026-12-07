export const PLATFORM_WHATSAPP_LOCAL = '01557888572';
export const PLATFORM_WHATSAPP_WA = '201557888572';

export function buildPlatformWhatsAppUrl(message: string): string {
  return `https://wa.me/${PLATFORM_WHATSAPP_WA}?text=${encodeURIComponent(message)}`;
}
