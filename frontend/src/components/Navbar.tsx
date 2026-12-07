"use client";

import React, { useState, useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";
import { AuthModal } from "./AuthModal";
import { useLanguage } from "@/context/LanguageContext";
import {
  siteConfig,
  formatHundredChunk,
  fetchPublicStats,
  type PublicStats,
} from "@/config/siteConfig";
import {
  MessageCircle,
  Phone,
  Sparkles,
  ScrollText,
  HeartHandshake,
  Sun,
  Gem,
  CalendarDays,
  Wallet,
  Menu,
  X,
  User,
  LogOut,
  ChevronDown,
  Globe,
  Compass,
  type LucideIcon,
} from "lucide-react";

interface NavbarProps {
  onOpenWallet?: () => void;
  walletBalance?: number;
}

interface NavLinkItem {
  name: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  badgeColor?: string;
}

interface StoredUser {
  name?: string;
  phone?: string;
  walletBalance?: number;
}

let cachedUserRaw: string | null = null;
let cachedUserParsed: StoredUser | null = null;

function subscribeUserStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("astroprakash-user-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("astroprakash-user-change", callback);
  };
}

function getUserSnapshot(): StoredUser | null {
  try {
    const raw = localStorage.getItem("astroprakash_user");
    if (raw === cachedUserRaw) return cachedUserParsed;
    cachedUserRaw = raw;
    cachedUserParsed = raw ? (JSON.parse(raw) as StoredUser) : null;
    return cachedUserParsed;
  } catch {
    return null;
  }
}

function getServerUserSnapshot(): StoredUser | null {
  return null;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenWallet,
  walletBalance = siteConfig.prices.sampleWalletBalance,
}) => {
  const pathname = usePathname();
  const { language, toggleLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [moreDropdownOpen, setMoreDropdownOpen] = useState(false);
  const [sessionOverride, setSessionOverride] = useState<
    StoredUser | null | undefined
  >(undefined);
  const [publicStats, setPublicStats] = useState<PublicStats | null>(null);
  const storedUser = useSyncExternalStore(
    subscribeUserStorage,
    getUserSnapshot,
    getServerUserSnapshot
  );
  const currentUser =
    sessionOverride !== undefined ? sessionOverride : storedUser;
  const moreRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchPublicStats(controller.signal).then((stats) => {
      if (stats) setPublicStats(stats);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreDropdownOpen(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("astroprakash_user");
    setSessionOverride(null);
    window.dispatchEvent(new Event("astroprakash-user-change"));
    setUserDropdownOpen(false);
  };

  const navLinks: NavLinkItem[] = [
    {
      name: t("navChat"),
      href: "/chat-with-astrologer",
      icon: MessageCircle,
      badge: "FREE",
      badgeColor: "bg-[#16A34A]",
    },
    {
      name: t("navTalk"),
      href: "/talk-to-astrologer",
      icon: Phone,
      badge: "Live",
      badgeColor: "bg-[#DC2626]",
    },
    {
      name: t("navAI"),
      href: "/ai-astrologer",
      icon: Sparkles,
      badge: "AI",
      badgeColor: "bg-[#7C3AED]",
    },
    {
      name: t("navFreeKundli"),
      href: "/free-kundli",
      icon: ScrollText,
    },
    {
      name: t("navMatching"),
      href: "/kundli-matching",
      icon: HeartHandshake,
    },
    {
      name: t("navHoroscopes"),
      href: "/horoscopes",
      icon: Sun,
    },
    {
      name: t("navAstromall"),
      href: "/astromall",
      icon: Gem,
    },
    {
      name: t("navPanchang"),
      href: "/panchang",
      icon: CalendarDays,
    },
  ];

  // Below xl (1024px–1279px), fold the trailing 5 items into More so the bar has generous breathing room.
  const compactPrimaryLinks = navLinks.slice(0, 3);
  const compactOverflowLinks = navLinks.slice(3);

  const displayedBalance = currentUser?.walletBalance ?? walletBalance;

  const astroChunk = formatHundredChunk(publicStats?.verifiedAstrologers);
  const consultChunk = formatHundredChunk(publicStats?.consultations);
  const compactTickerText =
    language === "hi"
      ? `${astroChunk ? `${astroChunk} ` : ""}${siteConfig.counts.verifiedAstrologersHi}`
      : `${astroChunk ? `${astroChunk} ` : ""}${siteConfig.counts.verifiedAstrologers}`;
  const fullTickerText =
    astroChunk || consultChunk
      ? language === "hi"
        ? `${astroChunk ? `${astroChunk} ` : ""}${siteConfig.counts.verifiedAstrologersHi} | ${consultChunk ? `${consultChunk} परामर्श` : siteConfig.counts.consultationsTodayHi}`
        : `${astroChunk ? `${astroChunk} ` : ""}${siteConfig.counts.verifiedAstrologers} | ${consultChunk ? `${consultChunk} Consultations` : siteConfig.counts.consultationsToday}`
      : t("liveAstrologersTicker");

  // Announcement + Main Header updated to Figma 1440 / 768 / 375
  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white border-b border-orange-100 shadow-[0_2px_15px_-3px_rgba(248,102,0,0.08)]">
        {/* Full-bleed Announcement Bar */}
        <div className="hidden sm:block w-full bg-gradient-to-r from-[#F86600] to-[#FF8A00] text-white">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-[24px] lg:px-[80px] py-[7px] sm:py-[8px] flex items-center justify-between gap-3 text-[11px] font-semibold">
            {/* Tablet compact ticker */}
            <div className="flex lg:hidden items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse shrink-0" />
              <span className="truncate">{compactTickerText}</span>
            </div>

            {/* Desktop full ticker */}
            <div className="hidden lg:flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse shrink-0" />
              <span className="truncate">{fullTickerText}</span>
            </div>

            {/* Center Offer Pill */}
            <div className="bg-white text-[#DD5300] font-bold px-[14px] py-[7px] rounded-full text-[11px] leading-none shrink-0 whitespace-nowrap shadow-2xs">
              <span className="lg:hidden">
                {language === "hi" ? "पहली चैट 100% निःशुल्क" : "First Chat is 100% FREE"}
              </span>
              <span className="hidden lg:inline">{t("firstChatFree")}</span>
            </div>

            {/* Desktop Portal + Toll Free */}
            <div className="hidden lg:flex items-center gap-4 shrink-0 whitespace-nowrap">
              <Link
                href="/astrologer"
                className="inline-flex items-center gap-1.5 text-white hover:text-orange-100 font-semibold transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {t("astrologerPortalLink")} — {language === "hi" ? "जुड़ें" : "Join"}
                </span>
              </Link>
              <span className="hidden xl:inline text-white/95">
                {t("tollFreeText")}
              </span>
            </div>
          </div>
        </div>

        {/* Full-bleed Header Main Row */}
        <div className="w-full bg-white">
          <div className="w-full px-[14px] sm:px-[20px] lg:px-[24px]">
            <div className="flex items-center justify-between h-[52px] sm:h-[56px] lg:h-[68px] gap-2 lg:gap-3">
              {/* Brand */}
              <div className="shrink-0 flex items-center">
                <Logo size="md" />
              </div>

              {/* Desktop Navigation (lg to xl: 3 primary + More; xl+: all 8 inline) */}
              <nav
                aria-label="Primary navigation"
                className="hidden lg:flex items-center justify-center min-w-0 flex-1"
              >
                {/* 1024px–1279px (lg only) */}
                <div className="flex xl:hidden items-center gap-[10px]">
                  {compactPrimaryLinks.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`inline-flex items-center gap-[5px] py-1.5 text-[12px] font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          isActive
                            ? "text-[#F86600] font-bold"
                            : "text-[#171717] hover:text-[#F86600]"
                        }`}
                      >
                        <span>{item.name}</span>
                        {item.badge && (
                          <span
                            className={`text-[8px] font-bold text-white px-[6px] py-[2px] rounded-full leading-none shrink-0 ${item.badgeColor}`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}

                  <div className="relative shrink-0" ref={moreRef}>
                    <button
                      type="button"
                      onClick={() => setMoreDropdownOpen(!moreDropdownOpen)}
                      aria-expanded={moreDropdownOpen}
                      className={`inline-flex items-center gap-1 px-2 py-1.5 text-[12px] font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        moreDropdownOpen
                          ? "bg-[#FFF8F0] text-[#F86600]"
                          : "text-[#171717] hover:text-[#F86600] hover:bg-[#FFF8F0]/70"
                      }`}
                    >
                      <span>{language === "hi" ? "अधिक" : "More"}</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>

                    {moreDropdownOpen && (
                      <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl shadow-xl border border-orange-100 py-1.5 z-50">
                        {compactOverflowLinks.map((item) => {
                          const Icon = item.icon;
                          const isActive = pathname === item.href;
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setMoreDropdownOpen(false)}
                              className={`flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold hover:bg-[#FFF8F0] hover:text-[#F86600] ${
                                isActive ? "text-[#F86600] bg-[#FFF8F0] font-bold" : "text-[#171717]"
                              }`}
                            >
                              <Icon className="w-4 h-4 text-[#F86600] shrink-0" />
                              <span>{item.name}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* 1280px+ (xl, 1440px, 1920px): all 8 nav links visible inline */}
                <div className="hidden xl:flex items-center gap-[8px] min-[1360px]:gap-[14px]">
                  {navLinks.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`inline-flex items-center gap-[5px] py-1.5 text-[11.5px] min-[1360px]:text-[12px] font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          isActive
                            ? "text-[#F86600] font-bold"
                            : "text-[#171717] hover:text-[#F86600]"
                        }`}
                      >
                        <span>{item.name}</span>
                        {item.badge && (
                          <span
                            className={`text-[8px] font-bold text-white px-[6px] py-[2px] rounded-full leading-none shrink-0 ${item.badgeColor}`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </nav>

              {/* Right Actions: min 16px (gap-4) between Hindi button and wallet pill */}
              <div className="shrink-0 flex items-center gap-[10px] sm:gap-4">
                {/* Language Button (Tablet & Desktop header; Mobile uses drawer) */}
                <button
                  type="button"
                  onClick={toggleLanguage}
                  className="hidden sm:inline-flex items-center justify-center px-[14px] py-[8px] lg:px-[16px] lg:py-[9px] rounded-full bg-white hover:bg-[#FFF8F0] border-[1.5px] border-[#F86600] text-[#F86600] text-[12px] lg:text-[13px] leading-none font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  title={language === "en" ? "हिन्दी में बदलें" : "Switch to English"}
                >
                  {language === "en" ? "हिन्दी" : "EN"}
                </button>

                {/* Wallet Pill (borderless) */}
                <button
                  type="button"
                  onClick={onOpenWallet}
                  className="inline-flex items-center gap-[6px] lg:gap-[8px] px-[11px] py-[7px] sm:px-[12px] sm:py-[8px] lg:px-[14px] lg:py-[9px] rounded-full bg-[#FFF3E6] hover:bg-orange-100 text-[12px] lg:text-[13px] leading-none font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  title="AstroPrakash Wallet"
                >
                  <span className="text-[#171717]">₹{displayedBalance}</span>
                  <span className="hidden sm:inline text-[#F86600]">+ Add</span>
                </button>

                {/* Sign In Gradient / Profile Dropdown (Tablet & Desktop; Mobile reachable in drawer) */}
                {currentUser ? (
                  <div className="relative shrink-0 hidden sm:block" ref={userRef}>
                    <button
                      type="button"
                      onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#FFF3E6] text-[#171717] text-xs font-bold hover:bg-orange-100 transition-colors cursor-pointer shrink-0"
                    >
                      <div className="w-6 h-6 rounded-full bg-gradient-to-r from-[#FF8A00] to-[#F86600] text-white flex items-center justify-center text-xs font-extrabold">
                        {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : "U"}
                      </div>
                      <span className="max-w-[76px] truncate hidden md:inline text-xs">
                        {currentUser.name}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#57534E]" />
                    </button>

                    {userDropdownOpen && (
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-orange-100 py-2 z-50">
                        <div className="px-4 py-2 border-b border-orange-50">
                          <div className="text-xs font-bold text-[#171717] truncate">
                            {currentUser.name}
                          </div>
                          <div className="text-[10px] text-[#78716C] truncate">
                            {currentUser.phone}
                          </div>
                        </div>
                        <Link
                          href="/free-kundli"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-xs text-[#1C1917] hover:bg-[#FFF8F0] hover:text-[#F86600] font-medium"
                        >
                          <Compass className="w-3.5 h-3.5 text-[#F86600]" />
                          <span>{language === "hi" ? "मेरी जन्म कुंडली" : "My Janam Kundli"}</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            onOpenWallet?.();
                          }}
                          className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs text-[#1C1917] hover:bg-[#FFF8F0] hover:text-[#F86600] font-medium cursor-pointer"
                        >
                          <Wallet className="w-3.5 h-3.5 text-[#F86600]" />
                          <span>{language === "hi" ? "वॉलेट रिचार्ज" : "Recharge Wallet"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 font-bold border-t border-orange-50 cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>{language === "hi" ? "लॉग आउट" : "Sign Out"}</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="hidden sm:inline-flex items-center justify-center px-[16px] py-[9px] lg:px-[20px] lg:py-[10px] rounded-full bg-gradient-to-r from-[#FF8A00] to-[#F86600] hover:from-[#F86600] hover:to-[#EF5900] text-white text-[12px] lg:text-[13px] leading-none font-bold shadow-xs transition-all cursor-pointer shrink-0 whitespace-nowrap active:scale-98"
                  >
                    {t("signInBtn")}
                  </button>
                )}

                {/* Hamburger Toggle (visible below lg: mobile & tablet) */}
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="lg:hidden p-1.5 rounded-lg text-[#171717] hover:text-[#F86600] hover:bg-[#FFF8F0] transition-colors shrink-0 cursor-pointer"
                  aria-label="Toggle menu"
                  aria-expanded={mobileMenuOpen}
                >
                  {mobileMenuOpen ? (
                    <X className="w-5 h-5 text-[#F86600]" />
                  ) : (
                    <Menu className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile / Tablet Drawer (below lg) */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-orange-100 px-4 pt-3 pb-6 space-y-3 shadow-xl max-h-[85vh] overflow-y-auto">
            {/* Account & Sign In Card */}
            <div className="p-3 bg-[#FFF8F0] rounded-2xl border border-orange-200/70 flex items-center justify-between gap-2">
              {currentUser ? (
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#F86600] text-white flex items-center justify-center text-sm font-extrabold shrink-0">
                    {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : "U"}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#171717] truncate">
                      {currentUser.name}
                    </div>
                    <div className="text-[10px] text-[#57534E] truncate">
                      {currentUser.phone}
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthModalOpen(true);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-gradient-to-r from-[#FF8A00] to-[#F86600] hover:from-[#F86600] hover:to-[#EF5900] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                >
                  <User className="w-4 h-4 shrink-0" />
                  <span>{language === "hi" ? "लॉगिन / साइन अप करें" : "Sign In / Register"}</span>
                </button>
              )}

              {currentUser && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenWallet?.();
                  }}
                  className="px-3 py-1.5 rounded-full bg-white text-[#F86600] border border-orange-200 text-xs font-bold shrink-0 cursor-pointer"
                >
                  ₹{displayedBalance} + Add
                </button>
              )}
            </div>

            {/* Quick Language Toggle for mobile (< sm) */}
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFFDF9] border border-orange-100 sm:hidden">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917]">
                <Globe className="w-4 h-4 text-[#F86600]" />
                <span>{language === "hi" ? "भाषा बदलें" : "Language"}</span>
              </div>
              <button
                type="button"
                onClick={toggleLanguage}
                className="px-3 py-1 rounded-full bg-white border-[1.5px] border-[#F86600] text-[#F86600] text-xs font-bold cursor-pointer"
              >
                {language === "en" ? "हिन्दी" : "English"}
              </button>
            </div>

            {/* Navigation links */}
            <div className="space-y-1">
              {navLinks.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                      isActive
                        ? "text-[#F86600] bg-[#FFF8F0]"
                        : "text-[#171717] hover:text-[#F86600] hover:bg-[#FFF8F0]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4 text-[#F86600] shrink-0" />
                      <span>{item.name}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={`text-[9px] font-bold text-white px-2 py-0.5 rounded-full ${item.badgeColor}`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>

            {/* Drawer Footer Links */}
            <div className="pt-3 border-t border-orange-100 space-y-2">
              <Link
                href="/astrologer"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold bg-[#FFF3E6] text-[#171717] border border-orange-200"
              >
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#F86600] shrink-0" />
                  <span>{t("astrologerPortalLink")}</span>
                </span>
                <span className="text-[10px] bg-[#F86600] text-white px-2.5 py-0.5 rounded-full font-bold">
                  {language === "hi" ? "हमारे साथ जुड़ें" : "Join"}
                </span>
              </Link>

              {currentUser && (
                <button
                  type="button"
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs text-rose-600 font-bold hover:bg-rose-50 rounded-xl cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{language === "hi" ? "लॉग आउट करें" : "Sign Out"}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(user) => {
          setSessionOverride(user);
          window.dispatchEvent(new Event("astroprakash-user-change"));
        }}
      />
    </>
  );
};
