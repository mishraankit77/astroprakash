"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { GoogleAuthButton } from "@/components/GoogleAuthButton";
import { Phone, Mail } from "lucide-react";
import { getApiBaseUrl } from "@/config/siteConfig";
import {
  type AuthUser,
  type FieldErrors,
  extractApiError,
  persistAuthSession,
  validateEmail,
  validatePassword,
} from "@/lib/authHelpers";
import { useOtpFlow } from "@/lib/useOtpFlow";

export default function LoginPage() {
  const router = useRouter();
  const [authMethod, setAuthMethod] = useState<"otp" | "email">("otp");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailErrors, setEmailErrors] = useState<FieldErrors<"email" | "password">>({});
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailServerError, setEmailServerError] = useState("");

  const handleSuccess = () => {
    router.push("/");
  };

  const otpFlow = useOtpFlow(handleSuccess);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailServerError("");
    const errors: FieldErrors<"email" | "password"> = {};
    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;
    const passErr = validatePassword(password);
    if (passErr) errors.password = passErr;

    if (Object.keys(errors).length > 0) {
      setEmailErrors(errors);
      return;
    }
    setEmailErrors({});
    setEmailLoading(true);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/auth/email/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.user) {
        persistAuthSession(data.user as AuthUser, data.token);
        handleSuccess();
      } else {
        setEmailServerError(
          extractApiError(data, "Invalid email or password. Please try again.")
        );
      }
    } catch {
      setEmailServerError("Network error while signing in. Please try again.");
    } finally {
      setEmailLoading(false);
    }
  };

  const activeError =
    authMethod === "otp" ? otpFlow.serverError : emailServerError;

  return (
    <div className="min-h-screen bg-[#FFFDF9] flex flex-col text-neutral-800">
      <Navbar />

      <main className="flex-1 max-w-md mx-auto px-4 py-14 w-full">
        <div className="bg-white rounded-3xl border border-orange-100 p-6 sm:p-8 shadow-xl">
          <div className="text-center mb-6">
            <div className="inline-block mb-3">
              <Logo size="md" />
            </div>
            <h1 className="text-2xl font-black text-neutral-900">
              {authMethod === "otp" && otpFlow.step === "verify"
                ? "Enter Verification Code"
                : "Sign In to AstroPrakash"}
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              {authMethod === "otp"
                ? otpFlow.step === "phone"
                  ? "Connect with your verified mobile number"
                  : otpFlow.infoMessage || `We sent a 6-digit code to +91 ${otpFlow.phone}`
                : "Sign in with your registered email and password"}
            </p>
          </div>

          {/* Method Tabs */}
          <div className="flex border-b border-orange-100 mb-5 pb-2">
            <button
              type="button"
              onClick={() => {
                setAuthMethod("otp");
                otpFlow.setServerError("");
                setEmailServerError("");
              }}
              className={`flex-1 py-2 text-xs font-bold text-center border-b-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                authMethod === "otp"
                  ? "border-orange-500 text-orange-600 font-black"
                  : "border-transparent text-neutral-400 hover:text-neutral-600"
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Mobile OTP</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMethod("email");
                otpFlow.setServerError("");
                setEmailServerError("");
              }}
              className={`flex-1 py-2 text-xs font-bold text-center border-b-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                authMethod === "email"
                  ? "border-orange-500 text-orange-600 font-black"
                  : "border-transparent text-neutral-400 hover:text-neutral-600"
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email &amp; Password</span>
            </button>
          </div>

          {activeError && (
            <div
              role="alert"
              className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium"
            >
              {activeError}
            </div>
          )}

          {authMethod === "otp" ? (
            otpFlow.step === "phone" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void otpFlow.requestOtp();
                }}
                noValidate
                className="space-y-4"
              >
                <div>
                  <label className="text-xs font-bold text-neutral-700 block mb-1">
                    Mobile Number
                  </label>
                  <div className="flex rounded-xl border border-neutral-300 overflow-hidden focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-orange-500">
                    <span className="bg-neutral-50 px-3 py-2.5 text-xs font-bold text-neutral-500 border-r border-neutral-200 flex items-center">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={otpFlow.phone}
                      onChange={(e) => otpFlow.setPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full px-3 py-2.5 text-sm focus:outline-none"
                    />
                  </div>
                  {otpFlow.phoneError && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">
                      {otpFlow.phoneError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={otpFlow.loading}
                  className="w-full py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:bg-neutral-300 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-orange-500/20 cursor-pointer transition-all"
                >
                  {otpFlow.loading ? "Sending OTP..." : "Get OTP & Continue"}
                </button>
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void otpFlow.verifyOtp();
                }}
                noValidate
                className="space-y-4"
              >
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-bold text-neutral-700">6-Digit OTP</label>
                    <button
                      type="button"
                      onClick={otpFlow.resetToPhone}
                      className="text-[11px] text-orange-600 font-bold hover:underline cursor-pointer"
                    >
                      Change Number
                    </button>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpFlow.otp}
                    onChange={(e) => otpFlow.setOtp(e.target.value)}
                    placeholder="e.g. 123456"
                    className="w-full px-3 py-2.5 text-center text-lg tracking-widest font-black rounded-xl border border-neutral-300 focus:outline-none focus:border-orange-500"
                  />
                  {otpFlow.otpError && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium text-center">
                      {otpFlow.otpError}
                    </p>
                  )}
                  <div className="mt-2 text-center">
                    <button
                      type="button"
                      disabled={otpFlow.resendCooldown > 0 || otpFlow.loading}
                      onClick={() => void otpFlow.requestOtp()}
                      className="text-[11px] font-bold text-orange-600 disabled:text-neutral-400 hover:underline cursor-pointer disabled:cursor-not-allowed"
                    >
                      {otpFlow.resendCooldown > 0
                        ? `Resend OTP in ${otpFlow.resendCooldown}s`
                        : "Resend OTP"}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={otpFlow.loading}
                  className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-neutral-300 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-emerald-600/20 cursor-pointer transition-all"
                >
                  {otpFlow.loading ? "Verifying..." : "Verify & Access Wallet"}
                </button>
              </form>
            )
          ) : (
            <form onSubmit={handleEmailLogin} noValidate className="space-y-4">
              <div>
                <label className="text-xs font-bold text-neutral-700 block mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailErrors.email) {
                      setEmailErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  placeholder="e.g. seeker@example.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-300 focus:outline-none focus:border-orange-500"
                />
                {emailErrors.email && (
                  <p className="text-[11px] text-rose-600 mt-1 font-medium">
                    {emailErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-700 block mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (emailErrors.password) {
                      setEmailErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-300 focus:outline-none focus:border-orange-500"
                />
                {emailErrors.password && (
                  <p className="text-[11px] text-rose-600 mt-1 font-medium">
                    {emailErrors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={emailLoading}
                className="w-full py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:bg-neutral-300 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-orange-500/20 cursor-pointer transition-all"
              >
                {emailLoading ? "Signing In..." : "Sign In with Email"}
              </button>
            </form>
          )}

          {/* Divider + Continue with Google */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-neutral-200" />
            <span className="text-[11px] font-semibold text-neutral-400 uppercase">or</span>
            <div className="h-px flex-1 bg-neutral-200" />
          </div>

          <GoogleAuthButton onSuccess={handleSuccess} />

          <div className="text-center pt-5 text-xs">
            <span className="text-neutral-500">New seeker on AstroPrakash? </span>
            <Link href="/signup" className="font-bold text-orange-600 hover:underline">
              Create Account
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
