"use client";

import { useEffect, useState, useCallback } from "react";
import { getApiBaseUrl } from "@/config/siteConfig";
import {
  type AuthUser,
  OTP_RESEND_COOLDOWN_SECONDS,
  extractApiError,
  formatOtpError,
  persistAuthSession,
  validatePhone,
} from "./authHelpers";

export function useOtpFlow(onSuccess: (user: AuthUser) => void) {
  const [step, setStep] = useState<"phone" | "verify">("phone");
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const requestOtp = useCallback(async (): Promise<boolean> => {
    setServerError("");
    setInfoMessage("");
    const err = validatePhone(phone);
    if (err) {
      setPhoneError(err);
      return false;
    }
    setPhoneError("");
    setLoading(true);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStep("verify");
        setOtp("");
        setOtpError("");
        setResendCooldown(OTP_RESEND_COOLDOWN_SECONDS);
        setInfoMessage(`OTP sent to +91 ${phone}.`);
        return true;
      }
      setServerError(extractApiError(data, "Failed to send OTP. Please try again."));
      return false;
    } catch {
      setServerError("Network error while sending OTP. Please try again.");
      return false;
    } finally {
      setLoading(false);
    }
  }, [phone]);

  const verifyOtp = useCallback(async (): Promise<boolean> => {
    setServerError("");
    const cleanOtp = otp.trim();
    if (!/^\d{4,6}$/.test(cleanOtp)) {
      setOtpError("Enter the 6-digit OTP sent to your phone.");
      return false;
    }
    setOtpError("");
    setLoading(true);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp: cleanOtp }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.user) {
        persistAuthSession(data.user as AuthUser, data.token);
        onSuccess(data.user as AuthUser);
        return true;
      }
      const rawMsg = extractApiError(data, "Invalid OTP.");
      setServerError(formatOtpError(rawMsg));
      return false;
    } catch {
      setServerError("Network error while verifying OTP. Please try again.");
      return false;
    } finally {
      setLoading(false);
    }
  }, [phone, otp, onSuccess]);

  const resetToPhone = useCallback(() => {
    setStep("phone");
    setOtp("");
    setOtpError("");
    setServerError("");
    setInfoMessage("");
  }, []);

  return {
    step,
    phone,
    setPhone: (val: string) => {
      setPhone(val.replace(/\D/g, "").slice(0, 10));
      if (phoneError) setPhoneError("");
    },
    phoneError,
    otp,
    setOtp: (val: string) => {
      setOtp(val.replace(/\D/g, "").slice(0, 6));
      if (otpError) setOtpError("");
    },
    otpError,
    resendCooldown,
    loading,
    serverError,
    setServerError,
    infoMessage,
    requestOtp,
    verifyOtp,
    resetToPhone,
  };
}
