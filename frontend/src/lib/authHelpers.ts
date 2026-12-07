export interface AuthUser {
  id?: string;
  name?: string;
  phone?: string;
  email?: string;
  gender?: string;
  dob?: string;
  tob?: string;
  place?: string;
  walletBalance?: number;
  rashi?: string;
  lagna?: string;
  [key: string]: unknown;
}

export interface BirthProfileFields {
  name: string;
  phone: string;
  email: string;
  password: string;
  gender: string;
  dob: string;
  tob: string;
  place: string;
}

export type FieldErrors<K extends string = string> = Partial<Record<K, string>>;

export const EMPTY_BIRTH_PROFILE: BirthProfileFields = {
  name: "",
  phone: "",
  email: "",
  password: "",
  gender: "",
  dob: "",
  tob: "",
  place: "",
};

export const OTP_RESEND_COOLDOWN_SECONDS = 30;
export const GOOGLE_MISSING_ENV_NOTICE =
  "Google Sign-In requires NEXT_PUBLIC_GOOGLE_CLIENT_ID in environment";

export function getGoogleClientId(): string {
  return (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "").trim();
}

export function validateName(name: string): string | undefined {
  const trimmed = name.trim();
  if (!trimmed) return "Full name is required.";
  if (trimmed.length < 2) return "Full name must be at least 2 characters.";
  return undefined;
}

export function validatePhone(phone: string): string | undefined {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "Mobile number is required.";
  if (!/^\d{10}$/.test(digits)) return "Enter a valid 10-digit mobile number.";
  return undefined;
}

export function validateEmail(email: string): string | undefined {
  const trimmed = email.trim();
  if (!trimmed) return "Email address is required.";
  if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(trimmed)) {
    return "Enter a valid email address (e.g. name@example.com).";
  }
  return undefined;
}

export function validatePassword(password: string): string | undefined {
  if (!password) return "Password is required.";
  if (password.length < 8) return "Password must be at least 8 characters.";
  return undefined;
}

export function validateGender(gender: string): string | undefined {
  if (!gender) return "Please select your gender.";
  if (!["male", "female", "other"].includes(gender)) {
    return "Please select a valid gender option.";
  }
  return undefined;
}

export function validateDob(dob: string): string | undefined {
  if (!dob) return "Date of birth is required.";
  const parsed = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return "Enter a valid date of birth.";
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (parsed > today) return "Date of birth cannot be in the future.";
  return undefined;
}

export function validateTob(tob: string): string | undefined {
  if (!tob) return "Time of birth is required.";
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(tob)) return "Enter a valid time of birth.";
  return undefined;
}

export function validatePob(place: string): string | undefined {
  const trimmed = place.trim();
  if (!trimmed) return "Place of birth is required.";
  if (trimmed.length < 2) return "Enter a valid city or place of birth.";
  return undefined;
}

export function validateSignupFields(
  fields: BirthProfileFields,
  options: { requireEmailAndPassword?: boolean } = {}
): FieldErrors<keyof BirthProfileFields> {
  const errors: FieldErrors<keyof BirthProfileFields> = {};
  const nameErr = validateName(fields.name);
  if (nameErr) errors.name = nameErr;

  const phoneErr = validatePhone(fields.phone);
  if (phoneErr) errors.phone = phoneErr;

  if (options.requireEmailAndPassword || fields.email.trim()) {
    const emailErr = validateEmail(fields.email);
    if (emailErr) errors.email = emailErr;
  }

  if (options.requireEmailAndPassword || fields.password) {
    const passErr = validatePassword(fields.password);
    if (passErr) errors.password = passErr;
  }

  const genderErr = validateGender(fields.gender);
  if (genderErr) errors.gender = genderErr;

  const dobErr = validateDob(fields.dob);
  if (dobErr) errors.dob = dobErr;

  const tobErr = validateTob(fields.tob);
  if (tobErr) errors.tob = tobErr;

  const pobErr = validatePob(fields.place);
  if (pobErr) errors.place = pobErr;

  return errors;
}

export function extractApiError(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const record = data as Record<string, unknown>;
  if (typeof record.detail === "string" && record.detail.trim()) {
    return record.detail;
  }
  if (Array.isArray(record.detail) && record.detail.length > 0) {
    const first = record.detail[0] as Record<string, unknown> | undefined;
    if (first && typeof first.msg === "string") return first.msg;
  }
  if (typeof record.message === "string" && record.message.trim()) {
    return record.message;
  }
  if (typeof record.error === "string" && record.error.trim()) {
    return record.error;
  }
  return fallback;
}

export function formatOtpError(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (lower.includes("expired")) {
    return "Your OTP has expired. Please click Resend OTP to get a new code.";
  }
  if (lower.includes("invalid") || lower.includes("wrong") || lower.includes("incorrect")) {
    return "Incorrect OTP. Please check the 6-digit code and try again.";
  }
  return rawMessage;
}

export function persistAuthSession(user: AuthUser, token?: string | null): void {
  localStorage.setItem("astroprakash_user", JSON.stringify(user));
  if (token) {
    localStorage.setItem("astroprakash_token", token);
  }
  window.dispatchEvent(new Event("astroprakash-user-change"));
}

export function clearAuthSession(): void {
  localStorage.removeItem("astroprakash_user");
  localStorage.removeItem("astroprakash_token");
  window.dispatchEvent(new Event("astroprakash-user-change"));
}

export interface GoogleCredentialResponse {
  credential?: string;
}

export interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  prompt: (
    listener?: (notification: {
      isNotDisplayed?: () => boolean;
      isSkippedMoment?: () => boolean;
      getNotDisplayedReason?: () => string;
    }) => void
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

export function loadGoogleIdentityScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.google?.accounts?.id) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.google?.accounts?.id)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(Boolean(window.google?.accounts?.id));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}
