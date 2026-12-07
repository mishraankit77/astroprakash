/**
 * Central site configuration for AstroPrakash.
 *
 * All values marked [OWNER-CONFIRM — placeholder] are temporary placeholders
 * awaiting confirmation from the business owner prior to production launch.
 */
export const siteConfig = {
  brand: {
    name: "AstroPrakash",
    tagline: "DIVINE VEDIC WISDOM",
    taglineHi: "दिव्य वैदिक ज्ञान",
    locations: "Varanasi & New Delhi, India",
    locationsHi: "वाराणसी एवं नई दिल्ली, भारत",
  },

  // [OWNER-CONFIRM — placeholder] Pricing & Introductory Offer
  prices: {
    chatPerMin: "₹18",
    callPerMin: "₹24",
    freeChatMinutes: 5,
    sampleWalletBalance: 100,
  },

  // Honest non-numeric copy defaults; counts only display dynamically in 100-chunks
  // when GET /api/stats/public returns >= 100.
  counts: {
    verifiedAstrologers: "Verified Vedic Astrologers Live",
    verifiedAstrologersHi: "प्रमाणित वैदिक ज्योतिषी ऑनलाइन",
    consultationsToday: "24x7 Vedic Consultations",
    consultationsTodayHi: "24x7 वैदिक परामर्श",
    seekers: "Trusted by Seekers",
    seekersHi: "साधकों द्वारा विश्वसनीय",
    acceptanceRate: "Strict Selection Process",
    acceptanceRateHi: "सख्त चयन प्रक्रिया",
    verificationSteps: "Multi-step Verification",
    verificationStepsHi: "बहु-स्तरीय सत्यापन",
    trustHeading: "Why Seekers Trust AstroPrakash",
    trustHeadingHi: "साधक एस्ट्रोप्रकाश पर क्यों विश्वास करते हैं",
    footerSatisfactionStat: "Trusted",
    footerSatisfactionStatHi: "विश्वसनीय",
  },

  // [OWNER-CONFIRM — placeholder] Contact & Legal Entity Details
  contact: {
    tollFree: "1800-ASTRO-PRAKASH",
    supportEmail: "support@astroprakash.com",
    copyrightYear: "2026",
    companyName: "AstroPrakash Technologies Pvt. Ltd.",
  },
} as const;

/**
 * Formats live platform counts into 100-unit chunks (e.g. 142 -> "100+")
 * once count reaches >= 100; returns null otherwise so UI keeps honest non-numeric copy.
 */
export function formatHundredChunk(count?: number | null): string | null {
  if (typeof count !== "number" || !Number.isFinite(count) || count < 100) {
    return null;
  }
  return `${Math.floor(count / 100) * 100}+`;
}

export interface PublicStats {
  verifiedAstrologers: number | null;
  consultations: number | null;
  seekers: number | null;
}

function pickNumericStat(
  source: Record<string, unknown>,
  keys: readonly string[]
): number | null {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
    if (typeof value === "string" && /^\d+(\.\d+)?$/.test(value.trim())) {
      return Number(value.trim());
    }
  }
  return null;
}

export async function fetchPublicStats(
  signal?: AbortSignal
): Promise<PublicStats | null> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/stats/public`, { signal });
    if (!res.ok) return null;
    const raw = (await res.json()) as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") return null;
    const payload =
      typeof raw.stats === "object" && raw.stats !== null
        ? (raw.stats as Record<string, unknown>)
        : typeof raw.data === "object" && raw.data !== null
        ? (raw.data as Record<string, unknown>)
        : raw;

    return {
      verifiedAstrologers: pickNumericStat(payload, [
        "verifiedAstrologers",
        "verified_astrologers",
        "liveAstrologers",
        "live_astrologers",
        "astrologers",
        "astrologersCount",
        "astrologers_count",
        "totalAstrologers",
        "total_astrologers",
      ]),
      consultations: pickNumericStat(payload, [
        "consultations",
        "consultationsToday",
        "consultations_today",
        "totalConsultations",
        "total_consultations",
        "consultationsCount",
        "consultations_count",
      ]),
      seekers: pickNumericStat(payload, [
        "seekers",
        "seekersCount",
        "seekers_count",
        "users",
        "usersCount",
        "users_count",
        "totalUsers",
        "total_users",
      ]),
    };
  } catch {
    return null;
  }
}

/**
 * Resolves the backend API base URL safely across local dev and Render/Vercel prod.
 * Normalizes host-only Render NEXT_PUBLIC_API_URL values with https://.
 */
export function getApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (raw) {
    const clean = raw.replace(/\/+$/, "");
    if (/^https?:\/\//i.test(clean)) {
      if (
        process.env.NODE_ENV === "production" &&
        /^http:\/\//i.test(clean) &&
        !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(clean)
      ) {
        return clean.replace(/^http:\/\//i, "https://");
      }
      return clean;
    }
    if (/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(clean)) {
      return `http://${clean}`;
    }
    return `https://${clean}`;
  }

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "http://127.0.0.1:8000";
    }
  }

  return process.env.NODE_ENV === "development"
    ? "http://127.0.0.1:8000"
    : "https://astroprakash-backend.onrender.com";
}
