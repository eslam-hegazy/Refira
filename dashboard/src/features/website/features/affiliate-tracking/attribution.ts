const KEY_PREFIX = 'refira_attr_o_';
const CLINIC_KEY_PREFIX = 'refira_attr_c_';

interface StoredAttribution {
  refCode: string;
  expiresAt: number;
}

/** Last-Click Attribution stored per encrypted offerToken for `windowDays` (default 14 days). */
export function saveAttribution(offerToken: string, refCode: string, windowDays = 14) {
  const payload: StoredAttribution = {
    refCode: refCode.trim(),
    expiresAt: Date.now() + windowDays * 24 * 60 * 60 * 1000,
  };
  try {
    localStorage.setItem(KEY_PREFIX + offerToken, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function getAttribution(offerToken: string): string | null {
  try {
    const raw = localStorage.getItem(KEY_PREFIX + offerToken);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAttribution;
    if (Date.now() > parsed.expiresAt) {
      localStorage.removeItem(KEY_PREFIX + offerToken);
      return null;
    }
    return parsed.refCode;
  } catch {
    return null;
  }
}

/** Clinic-level Last-Click Attribution stored per encrypted clinicToken. */
export function saveClinicAttribution(clinicToken: string, refCode: string, windowDays = 14) {
  const payload: StoredAttribution = {
    refCode: refCode.trim(),
    expiresAt: Date.now() + windowDays * 24 * 60 * 60 * 1000,
  };
  try {
    localStorage.setItem(CLINIC_KEY_PREFIX + clinicToken, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function getClinicAttribution(clinicToken: string): string | null {
  try {
    const raw = localStorage.getItem(CLINIC_KEY_PREFIX + clinicToken);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAttribution;
    if (Date.now() > parsed.expiresAt) {
      localStorage.removeItem(CLINIC_KEY_PREFIX + clinicToken);
      return null;
    }
    return parsed.refCode;
  } catch {
    return null;
  }
}
