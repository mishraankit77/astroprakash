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

  // [OWNER-CONFIRM — placeholder] Counts, Ratings & Trust Claims
  // NOTE (UI-05): `trustHeadingAudience` ("Millions") conflicts with `seekers` ("500k+").
  // Reconcile both metrics with the business owner before launch.
  counts: {
    verifiedAstrologers: "1,420",
    consultationsToday: "18,940+",
    rating: "4.96/5",
    footerSatisfactionRating: "4.9/5",
    seekers: "500k+",
    acceptanceRate: "1 in 50",
    verificationSteps: "50-step",
    trustHeadingAudience: "Millions",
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
