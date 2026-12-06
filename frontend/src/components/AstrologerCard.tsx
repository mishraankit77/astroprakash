"use client";

import React, { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { Star, MessageCircle, Phone } from "lucide-react";

export interface AstrologerData {
  id: string;
  name: string;
  avatar: string;
  skills: string[];
  languages: string[];
  experienceYears: number;
  rating: number;
  totalOrders: number;
  pricePerMinute: number;
  discountedPrice: number;
  isOnline: boolean;
  isBusy: boolean;
  bio: string;
  category: string;
  badge?: string;
}

interface AstrologerCardProps {
  astrologer: AstrologerData;
  onSelect?: (astro: AstrologerData, type: "chat" | "call") => void;
}

function getInitials(name: string): string {
  const parts = name
    .replace(/^(Acharya|Pandit|Pt\.|Dr\.|Sri|Shri)\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "AP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function isSafeAvatarSrc(src?: string): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const AstrologerCard: React.FC<AstrologerCardProps> = ({
  astrologer,
  onSelect,
}) => {
  const { language } = useLanguage();
  const [imgFailed, setImgFailed] = useState(false);
  const showPhoto = isSafeAvatarSrc(astrologer.avatar) && !imgFailed;

  const statusText = astrologer.isBusy
    ? language === "hi"
      ? "व्यस्त"
      : "Busy"
    : astrologer.isOnline
    ? language === "hi"
      ? "ऑनलाइन"
      : "Online"
    : language === "hi"
    ? "ऑफलाइन"
    : "Offline";

  const statusDotColor = astrologer.isBusy
    ? "bg-amber-500"
    : astrologer.isOnline
    ? "bg-[#16A34A]"
    : "bg-neutral-400";

  const statusTextColor = astrologer.isBusy
    ? "text-amber-600"
    : astrologer.isOnline
    ? "text-[#16A34A]"
    : "text-neutral-500";

  return (
    <div className="bg-white rounded-[18px] sm:rounded-[20px] border border-[#F1E8DE] hover:border-[#F86600]/60 shadow-[0_4px_8px_rgba(26,13,0,0.08)] hover:shadow-[0_8px_20px_rgba(26,13,0,0.1)] transition-all duration-300 p-4 sm:p-[18px] lg:p-5 flex flex-col justify-between gap-2.5 sm:gap-3 group">
      {/* Top Section */}
      <div className="flex items-center gap-3 sm:gap-3.5">
        <div className="relative shrink-0 w-14 h-14 sm:w-[60px] sm:h-[60px] lg:w-[72px] lg:h-[72px] rounded-full bg-gradient-to-r from-[#FFB25E] to-[#F86600] flex items-center justify-center overflow-hidden shadow-2xs">
          {showPhoto ? (
            <img
              src={astrologer.avatar}
              alt={astrologer.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[17px] sm:text-[18px] lg:text-[22px] font-extrabold text-white select-none">
              {getInitials(astrologer.name)}
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-[14px] sm:text-[15px] lg:text-[17px] font-bold text-[#171717] truncate group-hover:text-[#F86600] transition-colors">
              {astrologer.name}
            </h3>
            <span className={`hidden lg:inline-flex items-center gap-1 shrink-0 text-[11px] font-semibold ${statusTextColor}`}>
              <span className={`w-[9px] h-[9px] rounded-full ${statusDotColor}`} />
              <span>{statusText}</span>
            </span>
          </div>

          <p className="text-[11px] sm:text-[12px] lg:text-[13px] font-semibold text-[#F86600] truncate">
            {astrologer.skills.slice(0, 2).join(" • ")}
          </p>

          <p className="text-[10px] sm:text-[11px] lg:text-[12px] text-[#57534E] truncate">
            {astrologer.languages.join(", ")} •{" "}
            {language === "hi"
              ? `${astrologer.experienceYears} वर्ष अनुभव`
              : `${astrologer.experienceYears} yrs exp`}
          </p>

          <div className="flex items-center gap-1.5 pt-0.5">
            <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B] shrink-0" />
            <span className="text-[10px] sm:text-[11px] lg:text-[12px] font-semibold text-[#171717] lg:inline hidden">
              {astrologer.rating.toFixed(1)} {language === "hi" ? "रेटिंग" : "rating"}
            </span>
            <span className={`text-[10px] sm:text-[11px] font-semibold lg:hidden ${statusTextColor}`}>
              {astrologer.rating.toFixed(1)} • {astrologer.isOnline && !astrologer.isBusy ? (language === "hi" ? "ऑनलाइन" : "Online now") : statusText}
            </span>
          </div>
        </div>
      </div>

      {/* Pricing Row */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-baseline gap-2">
          <span className="text-[14px] sm:text-[15px] lg:text-[16px] font-extrabold text-[#171717]">
            ₹{astrologer.discountedPrice}/{language === "hi" ? "मिनट" : "min"}
          </span>
          {astrologer.pricePerMinute > astrologer.discountedPrice && (
            <span className="text-xs text-[#78716C] line-through">
              ₹{astrologer.pricePerMinute}
            </span>
          )}
          <span className="text-[11px] lg:text-[12px] font-bold text-[#16A34A]">
            {language === "hi" ? "पहली चैट FREE" : "First chat FREE"}
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2.5 pt-0.5">
        <button
          type="button"
          onClick={() => onSelect?.(astrologer, "chat")}
          className="inline-flex items-center justify-center gap-2 py-[12px] px-[22px] rounded-full bg-[#F86600] hover:bg-[#EF5900] text-white text-[12px] sm:text-[13px] font-bold transition-colors cursor-pointer"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>{language === "hi" ? "चैट करें" : "Chat"}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelect?.(astrologer, "call")}
          className="inline-flex items-center justify-center gap-2 py-[12px] px-[22px] rounded-full bg-white hover:bg-[#FFF8F0] border-[1.5px] border-[#F86600] text-[#F86600] text-[12px] sm:text-[13px] font-bold transition-colors cursor-pointer"
        >
          <Phone className="w-4 h-4 shrink-0" />
          <span>{language === "hi" ? "कॉल करें" : "Call"}</span>
        </button>
      </div>
    </div>
  );
};
