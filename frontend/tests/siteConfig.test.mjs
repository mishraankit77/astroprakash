import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  siteConfig,
  getApiBaseUrl,
  formatHundredChunk,
} from "../src/config/siteConfig.ts";
import {
  EMPTY_BIRTH_PROFILE,
  validateEmail,
  validatePassword,
  validateSignupFields,
} from "../src/lib/authHelpers.ts";

const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;
const originalNodeEnv = process.env.NODE_ENV;
const hadWindow = Object.prototype.hasOwnProperty.call(globalThis, "window");
const originalWindow = globalThis.window;

function restoreEnv() {
  if (originalApiUrl === undefined) {
    delete process.env.NEXT_PUBLIC_API_URL;
  } else {
    process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
  }

  if (originalNodeEnv === undefined) {
    delete process.env.NODE_ENV;
  } else {
    process.env.NODE_ENV = originalNodeEnv;
  }

  if (!hadWindow) {
    delete globalThis.window;
  } else {
    globalThis.window = originalWindow;
  }
}

describe("siteConfig placeholder structure", () => {
  it("contains expected brand, prices, counts, and contact placeholders", () => {
    assert.deepEqual(Object.keys(siteConfig).sort(), [
      "brand",
      "contact",
      "counts",
      "prices",
    ]);

    assert.deepEqual(siteConfig.brand, {
      name: "AstroPrakash",
      tagline: "DIVINE VEDIC WISDOM",
      taglineHi: "दिव्य वैदिक ज्ञान",
      locations: "Varanasi & New Delhi, India",
      locationsHi: "वाराणसी एवं नई दिल्ली, भारत",
    });

    assert.deepEqual(siteConfig.prices, {
      chatPerMin: "₹18",
      callPerMin: "₹24",
      freeChatMinutes: 5,
      sampleWalletBalance: 100,
    });

    assert.deepEqual(siteConfig.counts, {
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
    });

    assert.deepEqual(siteConfig.contact, {
      tollFree: "1800-ASTRO-PRAKASH",
      supportEmail: "support@astroprakash.com",
      copyrightYear: "2026",
      companyName: "AstroPrakash Technologies Pvt. Ltd.",
    });
  });
});

describe("getApiBaseUrl", () => {
  afterEach(() => {
    restoreEnv();
  });

  it("returns normal https and http URLs unchanged", () => {
    process.env.NEXT_PUBLIC_API_URL = "https://api.astroprakash.com";
    assert.equal(getApiBaseUrl(), "https://api.astroprakash.com");

    process.env.NEXT_PUBLIC_API_URL = "http://127.0.0.1:8000";
    assert.equal(getApiBaseUrl(), "http://127.0.0.1:8000");
  });

  it("normalizes host-only Render URLs with https://", () => {
    process.env.NEXT_PUBLIC_API_URL = "astroprakash-backend.onrender.com";
    assert.equal(getApiBaseUrl(), "https://astroprakash-backend.onrender.com");
  });

  it("normalizes host-only localhost and 127.0.0.1 with http://", () => {
    process.env.NEXT_PUBLIC_API_URL = "localhost:8000";
    assert.equal(getApiBaseUrl(), "http://localhost:8000");

    process.env.NEXT_PUBLIC_API_URL = "127.0.0.1:8000";
    assert.equal(getApiBaseUrl(), "http://127.0.0.1:8000");
  });

  it("strips trailing slashes and surrounding whitespace", () => {
    process.env.NEXT_PUBLIC_API_URL =
      "  https://astroprakash-backend.onrender.com///  ";
    assert.equal(getApiBaseUrl(), "https://astroprakash-backend.onrender.com");

    process.env.NEXT_PUBLIC_API_URL = "astroprakash-backend.onrender.com/";
    assert.equal(getApiBaseUrl(), "https://astroprakash-backend.onrender.com");
  });

  it("falls back to local dev URL when NODE_ENV is development or window host is local", () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    process.env.NODE_ENV = "development";
    delete globalThis.window;
    assert.equal(getApiBaseUrl(), "http://127.0.0.1:8000");

    process.env.NEXT_PUBLIC_API_URL = "   ";
    process.env.NODE_ENV = "production";
    globalThis.window = { location: { hostname: "localhost" } };
    assert.equal(getApiBaseUrl(), "http://127.0.0.1:8000");

    globalThis.window = { location: { hostname: "127.0.0.1" } };
    assert.equal(getApiBaseUrl(), "http://127.0.0.1:8000");
  });

  it("falls back to production Render URL when env var is missing in production", () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    process.env.NODE_ENV = "production";
    delete globalThis.window;
    assert.equal(getApiBaseUrl(), "https://astroprakash-backend.onrender.com");

    globalThis.window = {
      location: { hostname: "astroprakash-frontend.onrender.com" },
    };
    assert.equal(getApiBaseUrl(), "https://astroprakash-backend.onrender.com");
  });

  it("upgrades http:// to https:// in production for non-localhost URLs only", () => {
    process.env.NODE_ENV = "production";

    process.env.NEXT_PUBLIC_API_URL = "http://astroprakash-backend.onrender.com";
    assert.equal(getApiBaseUrl(), "https://astroprakash-backend.onrender.com");

    process.env.NEXT_PUBLIC_API_URL = "HTTP://api.astroprakash.com:8080/";
    assert.equal(getApiBaseUrl(), "https://api.astroprakash.com:8080");

    process.env.NEXT_PUBLIC_API_URL = "http://localhost:8000";
    assert.equal(getApiBaseUrl(), "http://localhost:8000");

    process.env.NEXT_PUBLIC_API_URL = "http://127.0.0.1:8000";
    assert.equal(getApiBaseUrl(), "http://127.0.0.1:8000");

    process.env.NODE_ENV = "development";
    process.env.NEXT_PUBLIC_API_URL = "http://api.astroprakash.com";
    assert.equal(getApiBaseUrl(), "http://api.astroprakash.com");
  });
});

describe("formatHundredChunk", () => {
  it("returns null for counts below 100 or non-finite/missing values", () => {
    assert.equal(formatHundredChunk(0), null);
    assert.equal(formatHundredChunk(99), null);
    assert.equal(formatHundredChunk(-10), null);
    assert.equal(formatHundredChunk(null), null);
    assert.equal(formatHundredChunk(undefined), null);
    assert.equal(formatHundredChunk(Number.NaN), null);
    assert.equal(formatHundredChunk(Number.POSITIVE_INFINITY), null);
  });

  it("formats counts >= 100 into 100-unit chunks", () => {
    assert.equal(formatHundredChunk(100), "100+");
    assert.equal(formatHundredChunk(199), "100+");
    assert.equal(formatHundredChunk(456), "400+");
  });
});

describe("authHelpers", () => {
  it("provides empty defaults in EMPTY_BIRTH_PROFILE", () => {
    assert.deepEqual(EMPTY_BIRTH_PROFILE, {
      name: "",
      phone: "",
      email: "",
      password: "",
      gender: "",
      dob: "",
      tob: "",
      place: "",
    });
  });

  it("validates birth profile fields via validateSignupFields", () => {
    const emptyErrors = validateSignupFields(EMPTY_BIRTH_PROFILE);
    assert.ok(emptyErrors.name);
    assert.ok(emptyErrors.phone);
    assert.ok(emptyErrors.gender);
    assert.ok(emptyErrors.dob);
    assert.ok(emptyErrors.tob);
    assert.ok(emptyErrors.place);
    assert.equal(emptyErrors.email, undefined);
    assert.equal(emptyErrors.password, undefined);

    const validProfile = {
      name: "Asha Verma",
      phone: "9876543210",
      email: "",
      password: "",
      gender: "female",
      dob: "1996-05-10",
      tob: "08:30",
      place: "Varanasi, India",
    };
    assert.deepEqual(validateSignupFields(validProfile), {});

    const invalidProfile = {
      ...validProfile,
      phone: "12345",
      gender: "invalid",
      dob: "2999-01-01",
      tob: "bad-time",
      place: "A",
    };
    const fieldErrors = validateSignupFields(invalidProfile);
    assert.ok(fieldErrors.phone);
    assert.ok(fieldErrors.gender);
    assert.ok(fieldErrors.dob);
    assert.ok(fieldErrors.tob);
    assert.ok(fieldErrors.place);
  });

  it("validates email and password via validateEmail, validatePassword, and validateSignupFields", () => {
    assert.ok(validateEmail(""));
    assert.ok(validateEmail("not-an-email"));
    assert.equal(validateEmail("asha@example.com"), undefined);

    assert.ok(validatePassword(""));
    assert.ok(validatePassword("short7"));
    assert.equal(validatePassword("StrongPass123"), undefined);

    const baseValidProfile = {
      name: "Asha Verma",
      phone: "9876543210",
      email: "",
      password: "",
      gender: "female",
      dob: "1996-05-10",
      tob: "08:30",
      place: "Varanasi, India",
    };

    const missingEmailPwErrors = validateSignupFields(baseValidProfile, {
      requireEmailAndPassword: true,
    });
    assert.ok(missingEmailPwErrors.email);
    assert.ok(missingEmailPwErrors.password);

    const invalidEmailPwErrors = validateSignupFields(
      { ...baseValidProfile, email: "bad-email", password: "123" },
      { requireEmailAndPassword: true }
    );
    assert.ok(invalidEmailPwErrors.email);
    assert.ok(invalidEmailPwErrors.password);

    assert.deepEqual(
      validateSignupFields(
        {
          ...baseValidProfile,
          email: "asha@example.com",
          password: "StrongPassword123",
        },
        { requireEmailAndPassword: true }
      ),
      {}
    );
  });
});
