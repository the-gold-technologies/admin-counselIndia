// The website's eligibility / personality test form falls back to a fixed list of
// countries, states and cities (src/components/eligibility-test/EligibilityForm.tsx in the
// website repo) when its location API is unavailable, and older versions of it saved the
// option ids instead of the names. These maps turn those ids back into names.
const STATE_ID_MAP: Record<string, string> = {
  "1": "Delhi",
  "2": "Maharashtra",
  "3": "Karnataka",
  "4": "Uttar Pradesh",
  "5": "Tamil Nadu",
  "6": "Haryana",
  "7": "West Bengal",
  "8": "Gujarat",
  "9": "Telangana",
  "10": "Kerala",
  other: "Other",
};

const CITY_ID_MAP: Record<string, string> = {
  "1": "New Delhi",
  "2": "Mumbai",
  "3": "Bengaluru",
  "4": "Noida",
  "5": "Gurugram",
  "6": "Pune",
  "7": "Hyderabad",
  "8": "Chennai",
  "9": "Kolkata",
  "10": "Ahmedabad",
  other: "Other",
};

const COUNTRY_ID_MAP: Record<string, string> = {
  "101": "+91",
  "231": "+1",
  "230": "+44",
  "13": "+61",
  "38": "+1",
  "229": "+971",
  "196": "+65",
};

export function normalizeLeadState(rawState?: string | null): string {
  if (!rawState) return "";
  const trimmed = String(rawState).trim();
  return STATE_ID_MAP[trimmed] || STATE_ID_MAP[trimmed.toLowerCase()] || trimmed;
}

export function normalizeLeadCity(rawCity?: string | null): string {
  if (!rawCity) return "";
  const trimmed = String(rawCity).trim();
  return CITY_ID_MAP[trimmed] || CITY_ID_MAP[trimmed.toLowerCase()] || trimmed;
}

export function normalizeLeadCountryCode(rawCountryCode?: string | null): string {
  if (!rawCountryCode) return "";
  const cc = String(rawCountryCode).trim();
  if (COUNTRY_ID_MAP[cc]) return COUNTRY_ID_MAP[cc];
  const parenMatch = cc.match(/\(\+?(\d+)\)/);
  if (parenMatch) return `+${parenMatch[1]}`;
  if (/^\+?\d+$/.test(cc)) return cc.startsWith("+") ? cc : `+${cc}`;
  return cc;
}

export function formatLeadMobile(
  rawMobile?: string | null,
  rawCountryCode?: string | null
): {
  display: string;
  cleanNumber: string;
  dialCode: string;
  tel: string;
} {
  const rawVal = rawMobile ? String(rawMobile).trim() : "";
  const embeddedPrefixMatch = rawVal.match(/^\(([^)]*\(\+(\d+)\))\)\s*(.+)$/);
  const cleanNumber = embeddedPrefixMatch ? embeddedPrefixMatch[3].trim() : rawVal;

  let dialCode = normalizeLeadCountryCode(rawCountryCode);
  if (!dialCode && embeddedPrefixMatch) {
    dialCode = `+${embeddedPrefixMatch[2]}`;
  }

  let display = cleanNumber;
  if (
    display &&
    dialCode &&
    !cleanNumber.startsWith("+") &&
    !cleanNumber.startsWith(dialCode)
  ) {
    display = `${dialCode} ${cleanNumber}`;
  }

  return {
    display,
    cleanNumber,
    dialCode,
    tel: display.replace(/[^\d+]/g, ""),
  };
}
