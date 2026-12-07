"use client";

import React, { useState } from "react";
import { X, Phone, Mail, Sparkles } from "lucide-react";
import { getApiBaseUrl } from "@/config/siteConfig";
import {
  type AuthUser,
  type BirthProfileFields,
  EMPTY_BIRTH_PROFILE,
  type FieldErrors,
  extractApiError,
  persistAuthSession,
  validateEmail,
  validatePassword,
  validateSignupFields,
} from "@/lib/authHelpers";
import { useOtpFlow } from "@/lib/useOtpFlow";
import { GoogleAuthButton } from "./GoogleAuthButton";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: AuthUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [authMethod, setAuthMethod] = useState<"otp" | "email">("otp");
  const [emailAction, setEmailAction] = useState<"signin" | "signup">("signin");

  // Email Sign-In state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginErrors, setLoginErrors] = useState<FieldErrors<"email" | "password">>({});

  // Email Sign-Up + Birth Profile state (all empty by default, no pre-filled birth defaults)
  const [signupData, setSignupData] = useState<BirthProfileFields>(EMPTY_BIRTH_PROFILE);
  const [signupErrors, setSignupErrors] = useState<
    FieldErrors<keyof BirthProfileFields>
  >({});

  const [emailLoading, setEmailLoading] = useState(false);
  const [emailServerError, setEmailServerError] = useState("");

  const handleAuthComplete = (user: AuthUser) => {
    onSuccess(user);
    onClose();
  };

  const otpFlow = useOtpFlow(handleAuthComplete);

  if (!isOpen) return null;

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailServerError("");

    const errors: FieldErrors<"email" | "password"> = {};
    const emailErr = validateEmail(loginEmail);
    if (emailErr) errors.email = emailErr;
    const passErr = validatePassword(loginPassword);
    if (passErr) errors.password = passErr;

    if (Object.keys(errors).length > 0) {
      setLoginErrors(errors);
      return;
    }
    setLoginErrors({});
    setEmailLoading(true);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/auth/email/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.user) {
        persistAuthSession(data.user as AuthUser, data.token);
        handleAuthComplete(data.user as AuthUser);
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

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailServerError("");

    const errors = validateSignupFields(signupData, {
      requireEmailAndPassword: true,
    });
    if (Object.keys(errors).length > 0) {
      setSignupErrors(errors);
      return;
    }
    setSignupErrors({});
    setEmailLoading(true);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/auth/email/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...signupData,
          name: signupData.name.trim(),
          email: signupData.email.trim(),
          place: signupData.place.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.user) {
        persistAuthSession(data.user as AuthUser, data.token);
        handleAuthComplete(data.user as AuthUser);
      } else {
        setEmailServerError(
          extractApiError(data, "Unable to create account. Please try again.")
        );
      }
    } catch {
      setEmailServerError("Network error while creating account. Please try again.");
    } finally {
      setEmailLoading(false);
    }
  };

  const updateSignupField = (field: keyof BirthProfileFields, value: string) => {
    setSignupData((prev) => ({
      ...prev,
      [field]: field === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value,
    }));
    if (signupErrors[field]) {
      setSignupErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const activeServerError =
    authMethod === "otp" ? otpFlow.serverError : emailServerError;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-orange-100 relative my-auto max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Auth Method Switcher */}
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

        {activeServerError && (
          <div
            role="alert"
            className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium"
          >
            {activeServerError}
          </div>
        )}

        {authMethod === "otp" ? (
          <div>
            <div className="text-center mb-5">
              <div className="w-11 h-11 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mx-auto mb-2">
                <Phone className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-black text-neutral-900">
                {otpFlow.step === "phone" ? "Enter Mobile Number" : "Verify 6-Digit OTP"}
              </h3>
              <p className="text-xs text-neutral-500 mt-1">
                {otpFlow.step === "phone"
                  ? "We'll send a one-time verification code"
                  : otpFlow.infoMessage || `OTP sent to +91 ${otpFlow.phone}`}
              </p>
            </div>

            {otpFlow.step === "phone" ? (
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

                <div className="p-3 bg-orange-50 rounded-xl text-[11px] text-orange-800 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-orange-500 shrink-0" />
                  <span>
                    New seekers get <strong>₹100 FREE Welcome Credit</strong> on sign-in!
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={otpFlow.loading}
                  className="w-full py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:bg-neutral-300 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-orange-500/20 cursor-pointer transition-all"
                >
                  {otpFlow.loading ? "Sending..." : "Send OTP"}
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
                    <label className="text-xs font-bold text-neutral-700">6-Digit Code</label>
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
                  {otpFlow.loading ? "Verifying..." : "Verify & Sign In"}
                </button>
              </form>
            )}
          </div>
        ) : (
          <div>
            {/* Sign In / Sign Up Sub-toggle */}
            <div className="flex gap-2 p-1 bg-neutral-100 rounded-xl mb-4">
              <button
                type="button"
                onClick={() => {
                  setEmailAction("signin");
                  setEmailServerError("");
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  emailAction === "signin"
                    ? "bg-white text-neutral-900 shadow-xs"
                    : "text-neutral-500 hover:text-neutral-700"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmailAction("signup");
                  setEmailServerError("");
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  emailAction === "signup"
                    ? "bg-white text-neutral-900 shadow-xs"
                    : "text-neutral-500 hover:text-neutral-700"
                }`}
              >
                Sign Up &amp; Kundli Profile
              </button>
            </div>

            {emailAction === "signin" ? (
              <form onSubmit={handleEmailSignIn} noValidate className="space-y-3.5">
                <div>
                  <label className="text-[11px] font-bold text-neutral-700 block mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginEmail(e.target.value);
                      if (loginErrors.email) {
                        setLoginErrors((prev) => ({ ...prev, email: undefined }));
                      }
                    }}
                    placeholder="e.g. seeker@example.com"
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-neutral-300 focus:outline-none focus:border-orange-500"
                  />
                  {loginErrors.email && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">
                      {loginErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-700 block mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      if (loginErrors.password) {
                        setLoginErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    placeholder="Minimum 8 characters"
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-neutral-300 focus:outline-none focus:border-orange-500"
                  />
                  {loginErrors.password && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">
                      {loginErrors.password}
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
            ) : (
              <form onSubmit={handleEmailSignUp} noValidate className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-neutral-700 block mb-0.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={signupData.name}
                    onChange={(e) => updateSignupField("name", e.target.value)}
                    placeholder="e.g. Ananya Sharma"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 focus:outline-none focus:border-orange-500"
                  />
                  {signupErrors.name && (
                    <p className="text-[11px] text-rose-600 mt-0.5 font-medium">
                      {signupErrors.name}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 block mb-0.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={signupData.email}
                      onChange={(e) => updateSignupField("email", e.target.value)}
                      placeholder="e.g. ananya@example.com"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 focus:outline-none focus:border-orange-500"
                    />
                    {signupErrors.email && (
                      <p className="text-[11px] text-rose-600 mt-0.5 font-medium">
                        {signupErrors.email}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 block mb-0.5">
                      Password
                    </label>
                    <input
                      type="password"
                      value={signupData.password}
                      onChange={(e) => updateSignupField("password", e.target.value)}
                      placeholder="Min 8 characters"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 focus:outline-none focus:border-orange-500"
                    />
                    {signupErrors.password && (
                      <p className="text-[11px] text-rose-600 mt-0.5 font-medium">
                        {signupErrors.password}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 block mb-0.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={signupData.phone}
                      onChange={(e) => updateSignupField("phone", e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 focus:outline-none focus:border-orange-500"
                    />
                    {signupErrors.phone && (
                      <p className="text-[11px] text-rose-600 mt-0.5 font-medium">
                        {signupErrors.phone}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 block mb-0.5">
                      Gender
                    </label>
                    <select
                      value={signupData.gender}
                      onChange={(e) => updateSignupField("gender", e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 focus:outline-none focus:border-orange-500 bg-white"
                    >
                      <option value="">Select (e.g. Male)</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                    {signupErrors.gender && (
                      <p className="text-[11px] text-rose-600 mt-0.5 font-medium">
                        {signupErrors.gender}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 block mb-0.5">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={signupData.dob}
                      onChange={(e) => updateSignupField("dob", e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 focus:outline-none focus:border-orange-500"
                    />
                    {signupErrors.dob && (
                      <p className="text-[11px] text-rose-600 mt-0.5 font-medium">
                        {signupErrors.dob}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 block mb-0.5">
                      Time of Birth
                    </label>
                    <input
                      type="time"
                      value={signupData.tob}
                      onChange={(e) => updateSignupField("tob", e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 focus:outline-none focus:border-orange-500"
                    />
                    {signupErrors.tob && (
                      <p className="text-[11px] text-rose-600 mt-0.5 font-medium">
                        {signupErrors.tob}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-700 block mb-0.5">
                    Place of Birth (City)
                  </label>
                  <input
                    type="text"
                    value={signupData.place}
                    onChange={(e) => updateSignupField("place", e.target.value)}
                    placeholder="e.g. New Delhi, India"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 focus:outline-none focus:border-orange-500"
                  />
                  {signupErrors.place && (
                    <p className="text-[11px] text-rose-600 mt-0.5 font-medium">
                      {signupErrors.place}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={emailLoading}
                  className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:bg-neutral-300 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-orange-500/20 cursor-pointer transition-all mt-1"
                >
                  {emailLoading
                    ? "Generating Kundli & Account..."
                    : "Create Profile & Claim ₹100"}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Divider + Continue with Google */}
        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-neutral-200" />
          <span className="text-[11px] font-semibold text-neutral-400 uppercase">or</span>
          <div className="h-px flex-1 bg-neutral-200" />
        </div>

        <GoogleAuthButton onSuccess={handleAuthComplete} />
      </div>
    </div>
  );
};
