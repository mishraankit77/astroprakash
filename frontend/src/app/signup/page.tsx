"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { GoogleAuthButton } from "@/components/GoogleAuthButton";
import {
  Sparkles,
  Phone,
  User,
  Mail,
  Lock,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { getApiBaseUrl } from "@/config/siteConfig";
import {
  type AuthUser,
  type BirthProfileFields,
  EMPTY_BIRTH_PROFILE,
  type FieldErrors,
  extractApiError,
  persistAuthSession,
  validateSignupFields,
} from "@/lib/authHelpers";

export default function SignupPage() {
  const router = useRouter();
  const [formData, setFormData] = useState<BirthProfileFields>(EMPTY_BIRTH_PROFILE);
  const [fieldErrors, setFieldErrors] = useState<
    FieldErrors<keyof BirthProfileFields>
  >({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState(false);

  const updateField = (field: keyof BirthProfileFields, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: field === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value,
    }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");

    const errors = validateSignupFields(formData, {
      requireEmailAndPassword: true,
    });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setLoading(true);

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/auth/email/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          name: formData.name.trim(),
          email: formData.email.trim(),
          place: formData.place.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.user) {
        persistAuthSession(data.user as AuthUser, data.token);
        setSuccess(true);
        setTimeout(() => {
          router.push("/");
        }, 1200);
      } else {
        setServerError(
          extractApiError(data, "Unable to register. Please try again.")
        );
      }
    } catch {
      setServerError("Network error while creating account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] flex flex-col text-neutral-800">
      <Navbar />

      <main className="flex-1 max-w-xl mx-auto px-4 py-12 w-full">
        <div className="bg-white rounded-3xl border border-orange-100 p-6 sm:p-8 shadow-xl">
          <div className="text-center mb-6">
            <div className="inline-block mb-3">
              <Logo size="md" />
            </div>
            <h1 className="text-2xl font-black text-neutral-900">
              Create Your AstroPrakash Account
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              Enter your birth specifics to unlock customized Kundli, Panchang, and claim{" "}
              <strong>₹100 Free Consultation Bonus</strong>.
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium"
            >
              {serverError}
            </div>
          )}

          {success ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto animate-bounce" />
              <h3 className="text-xl font-bold text-neutral-900">
                Welcome to AstroPrakash!
              </h3>
              <p className="text-xs text-neutral-600">
                Your Vedic birth chart has been synthesized and ₹100 Welcome Credit is
                available in your wallet.
              </p>
            </div>
          ) : (
            <>
              <form onSubmit={handleSubmit} noValidate className="space-y-4 text-xs">
                <div>
                  <label className="font-bold text-neutral-700 mb-1 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-orange-500" /> Full Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Ananya Sharma"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
                  />
                  {fieldErrors.name && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-neutral-700 mb-1 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-orange-500" /> Email Address *
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      placeholder="e.g. ananya@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
                    />
                    {fieldErrors.email && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="font-bold text-neutral-700 mb-1 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-orange-500" /> Password *
                    </label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => updateField("password", e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
                    />
                    {fieldErrors.password && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">
                        {fieldErrors.password}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-neutral-700 mb-1 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-orange-500" /> Mobile Number *
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={formData.phone}
                      onChange={(e) => updateField("phone", e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
                    />
                    {fieldErrors.phone && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">
                        {fieldErrors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="font-bold text-neutral-700 mb-1 block">
                      Gender *
                    </label>
                    <select
                      value={formData.gender}
                      onChange={(e) => updateField("gender", e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500 bg-white"
                    >
                      <option value="">Select gender (e.g. Male)</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                    {fieldErrors.gender && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">
                        {fieldErrors.gender}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-neutral-700 mb-1 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-orange-500" /> Date of Birth *
                    </label>
                    <input
                      type="date"
                      value={formData.dob}
                      onChange={(e) => updateField("dob", e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
                    />
                    {fieldErrors.dob && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">
                        {fieldErrors.dob}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="font-bold text-neutral-700 mb-1 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-orange-500" /> Time of Birth *
                    </label>
                    <input
                      type="time"
                      value={formData.tob}
                      onChange={(e) => updateField("tob", e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
                    />
                    {fieldErrors.tob && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">
                        {fieldErrors.tob}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="font-bold text-neutral-700 mb-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-orange-500" /> Place of Birth (City, State) *
                  </label>
                  <input
                    type="text"
                    value={formData.place}
                    onChange={(e) => updateField("place", e.target.value)}
                    placeholder="e.g. New Delhi, India"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
                  />
                  {fieldErrors.place && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">
                      {fieldErrors.place}
                    </p>
                  )}
                </div>

                <div className="p-3 bg-orange-50/70 border border-orange-200/60 rounded-xl text-[11px] text-orange-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-orange-600 shrink-0" />
                  <span>
                    <strong>Welcome Benefit:</strong> Get ₹100 instant wallet credit + 1
                    Free live astrologer chat!
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:bg-neutral-300 text-white font-bold text-sm uppercase tracking-wider shadow-lg shadow-orange-500/25 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                  ) : (
                    <>
                      <span>Create Profile &amp; Claim ₹100</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-neutral-200" />
                <span className="text-[11px] font-semibold text-neutral-400 uppercase">
                  or
                </span>
                <div className="h-px flex-1 bg-neutral-200" />
              </div>

              <GoogleAuthButton
                onSuccess={() => {
                  setSuccess(true);
                  setTimeout(() => {
                    router.push("/");
                  }, 800);
                }}
              />

              <div className="text-center pt-4 text-xs">
                <span className="text-neutral-500">Already registered? </span>
                <Link href="/login" className="font-bold text-orange-600 hover:underline">
                  Log in here (OTP / Email)
                </Link>
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
