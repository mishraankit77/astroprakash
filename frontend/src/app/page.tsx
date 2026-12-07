"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { AstrologerCard, AstrologerData } from "@/components/AstrologerCard";
import { WalletModal } from "@/components/WalletModal";
import { ConsultationModal } from "@/components/ConsultationModal";
import { AuthModal } from "@/components/AuthModal";
import { useLanguage } from "@/context/LanguageContext";
import {
  siteConfig,
  getApiBaseUrl,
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
  CalendarDays,
  Sun,
  Gem,
  BadgeCheck,
  RotateCcw,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Bell,
  CheckCircle2,
} from "lucide-react";

type FetchStatus = "loading" | "success" | "error";

export default function HomePage() {
  const router = useRouter();
  const { language } = useLanguage();
  const [astrologers, setAstrologers] = useState<AstrologerData[]>([]);
  const [fetchStatus, setFetchStatus] = useState<FetchStatus>("loading");
  const [slowWait, setSlowWait] = useState(false);
  const [notifyRequested, setNotifyRequested] = useState(false);

  const [walletOpen, setWalletOpen] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number>(
    siteConfig.prices.sampleWalletBalance
  );
  const [selectedAstro, setSelectedAstro] = useState<AstrologerData | null>(null);
  const [consultType, setConsultType] = useState<"chat" | "call">("chat");
  const [consultModalOpen, setConsultModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [retryNonce, setRetryNonce] = useState(0);
  const [publicStats, setPublicStats] = useState<PublicStats | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchPublicStats(controller.signal).then((stats) => {
      if (stats) setPublicStats(stats);
    });
    return () => controller.abort();
  }, []);

  const astroChunk = formatHundredChunk(publicStats?.verifiedAstrologers);
  const seekersChunk = formatHundredChunk(publicStats?.seekers);

  const handleRetry = useCallback(() => {
    setFetchStatus("loading");
    setSlowWait(false);
    setRetryNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const slowTimer = window.setTimeout(() => {
      setSlowWait(true);
    }, 20000);

    async function fetchAstrologers() {
      try {
        const apiBase = getApiBaseUrl();
        const res = await fetch(`${apiBase}/api/astrologers`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        const list: AstrologerData[] = Array.isArray(data)
          ? data
          : Array.isArray(data?.astrologers)
          ? data.astrologers
          : [];
        setAstrologers(list);
        setFetchStatus("success");
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          return;
        }
        setAstrologers([]);
        setFetchStatus("error");
      } finally {
        window.clearTimeout(slowTimer);
      }
    }

    fetchAstrologers();

    return () => {
      controller.abort();
      window.clearTimeout(slowTimer);
    };
  }, [retryNonce]);

  const handleSelectAstro = (astro: AstrologerData, type: "chat" | "call") => {
    setSelectedAstro(astro);
    setConsultType(type);
    setConsultModalOpen(true);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/chat-with-astrologer?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  const categories = [
    {
      name: language === "hi" ? "ज्योतिषी से चैट" : "Chat with Astrologer",
      href: "/chat-with-astrologer",
      icon: MessageCircle,
      iconBg: "bg-[#FEE9D5]",
      iconColor: "text-[#F86600]",
      desc: language === "hi" ? "पहली चैट FREE" : "First Chat FREE",
    },
    {
      name: language === "hi" ? "ज्योतिषी से बात" : "Talk to Astrologer",
      href: "/talk-to-astrologer",
      icon: Phone,
      iconBg: "bg-[#F9ECCF]",
      iconColor: "text-amber-700",
      desc: language === "hi" ? "लाइव ऑडियो कॉल" : "Direct Voice Call",
    },
    {
      name: language === "hi" ? "प्रकाश AI ज्योतिषी" : "Prakash AI Astrologer",
      href: "/ai-astrologer",
      icon: Sparkles,
      iconBg: "bg-[#FBDCC1]",
      iconColor: "text-[#EF5900]",
      desc: language === "hi" ? "24x7 वैदिक AI" : "24x7 Vedic AI",
    },
    {
      name: language === "hi" ? "मुफ्त जन्म कुंडली" : "Free Janam Kundli",
      href: "/free-kundli",
      icon: ScrollText,
      iconBg: "bg-[#FCE5E9]",
      iconColor: "text-rose-700",
      desc: language === "hi" ? "विस्तृत D-1 चक्र" : "Detailed D-1 Chart",
    },
    {
      name: language === "hi" ? "कुंडली मिलान" : "Kundli Matching",
      href: "/kundli-matching",
      icon: HeartHandshake,
      iconBg: "bg-[#FCEFF6]",
      iconColor: "text-pink-700",
      desc: language === "hi" ? "36 गुण मिलान" : "36 Gunas Milan",
    },
    {
      name: language === "hi" ? "आज का पंचांग" : "Today's Panchang",
      href: "/panchang",
      icon: CalendarDays,
      iconBg: "bg-[#FEFBEF]",
      iconColor: "text-teal-700",
      desc: language === "hi" ? "शुभ मुहूर्त" : "Shubh Muhurat",
    },
    {
      name: language === "hi" ? "दैनिक राशिफल" : "Daily Horoscopes",
      href: "/horoscopes",
      icon: Sun,
      iconBg: "bg-[#F6FEFD]",
      iconColor: "text-amber-600",
      desc: language === "hi" ? "सभी 12 राशियां" : "All 12 Zodiacs",
    },
    {
      name: language === "hi" ? "एस्ट्रोमॉल एवं पूजा" : "AstroMall & Pooja",
      href: "/astromall",
      icon: Gem,
      iconBg: "bg-[#FDFDFF]",
      iconColor: "text-indigo-700",
      desc: language === "hi" ? "प्रमाणित रत्न" : "Certified Gems",
    },
  ];

  const trustCards = [
    {
      icon: BadgeCheck,
      title: language === "hi" ? "100% प्रमाणित ज्योतिषी" : "100% Verified Astrologers",
      desc:
        language === "hi"
          ? `प्रत्येक ज्योतिषी परामर्श से पहले हमारी ${siteConfig.counts.verificationStepsHi} प्रक्रिया और ${siteConfig.counts.acceptanceRateHi} को पार करता है।`
          : `Every astrologer passes our ${siteConfig.counts.verificationSteps} and ${siteConfig.counts.acceptanceRate} before taking a single consultation.`,
      compactDesc:
        language === "hi"
          ? `${siteConfig.counts.acceptanceRateHi} और पहचान सत्यापन।`
          : `${siteConfig.counts.acceptanceRate} and identity verification.`,
    },
    {
      icon: RotateCcw,
      title: language === "hi" ? "संतुष्टि गारंटी" : "Satisfaction Guaranteed",
      desc:
        language === "hi"
          ? "यदि आप परामर्श से संतुष्ट नहीं हैं, तो शेष राशि तुरंत आपके वॉलेट में रिफंड की जाती है।"
          : "Not satisfied with your consultation? The unused balance is refunded to your wallet — no questions asked.",
      compactDesc:
        language === "hi"
          ? "असंतुष्ट होने पर शेष राशि वॉलेट में वापस।"
          : "Unused balance refunded to your wallet — no questions asked.",
    },
    {
      icon: Sparkles,
      title: language === "hi" ? "प्रकाश AI नवाचार" : "Prakash AI Innovation",
      desc:
        language === "hi"
          ? "शास्त्रीय वैदिक गणना और आधुनिक AI के साथ कुंडली, दशा एवं गोचर की 24x7 त्वरित जानकारी।"
          : "Classical Vedic reasoning powered by modern AI and precise ephemeris data, available instantly, 24x7.",
      compactDesc:
        language === "hi"
          ? "आधुनिक AI के साथ शास्त्रीय वैदिक गणना, 24x7।"
          : "Classical Vedic reasoning with modern AI, available 24x7.",
    },
    {
      icon: ShieldCheck,
      title: language === "hi" ? "पूर्ण गोपनीयता व सुरक्षा" : "Total Privacy & Anonymity",
      desc:
        language === "hi"
          ? "आपके जन्म विवरण और बातचीत गोपनीय रहते हैं — ट्रांजिट और स्टोरेज में एन्क्रिप्टेड, तीसरे पक्ष के साथ साझा नहीं किए जाते।"
          : "Your birth details and conversations stay private and confidential. Nothing is shared with third parties.",
      compactDesc:
        language === "hi"
          ? "आपके विवरण और बातचीत निजी एवं गोपनीय रहते हैं।"
          : "Your details and conversations stay private and confidential.",
    },
  ];

  return (
    <div className="min-h-screen w-full bg-[#FFFDF9] flex flex-col text-[#1C1917]">
      <Navbar
        onOpenWallet={() => setWalletOpen(true)}
        walletBalance={walletBalance}
      />

      <main className="flex-1 w-full">
        {/* Hero Section (#FFF8F0) */}
        <section className="w-full bg-[#FFF8F0] py-[28px] sm:py-[40px] lg:py-[56px]">
          <div className="max-w-[1440px] mx-auto px-[16px] sm:px-[32px] lg:px-[80px]">
            <div className="text-center max-w-3xl mx-auto flex flex-col items-center gap-[14px] sm:gap-[18px] lg:gap-[22px]">
              {/* Trust Pill */}
              <div className="inline-flex items-center justify-center gap-2 px-[14px] py-[7px] rounded-full bg-white text-[10px] sm:text-[11px] lg:text-[12px] leading-none font-bold text-[#DD5300]">
                <span className="w-2 h-2 rounded-full bg-[#F86600] animate-pulse shrink-0" />
                <span className="sm:hidden">
                  {language === "hi"
                    ? astroChunk
                      ? `${astroChunk} ज्योतिषी ऑनलाइन`
                      : siteConfig.counts.verifiedAstrologersHi
                    : astroChunk
                    ? `${astroChunk} Astrologers Live`
                    : siteConfig.counts.verifiedAstrologers}
                </span>
                <span className="hidden sm:inline lg:hidden">
                  {language === "hi"
                    ? astroChunk
                      ? `${astroChunk} प्रमाणित ज्योतिषी ऑनलाइन`
                      : siteConfig.counts.verifiedAstrologersHi
                    : astroChunk
                    ? `${astroChunk} Verified Astrologers Live`
                    : siteConfig.counts.verifiedAstrologers}
                </span>
                <span className="hidden lg:inline">
                  {language === "hi"
                    ? `${astroChunk ? `${astroChunk} प्रमाणित ज्योतिषी ऑनलाइन` : siteConfig.counts.verifiedAstrologersHi} • ${seekersChunk ? `${seekersChunk} साधकों द्वारा विश्वसनीय` : siteConfig.counts.seekersHi}`
                    : `${astroChunk ? `${astroChunk} Verified Astrologers Live` : siteConfig.counts.verifiedAstrologers} • ${seekersChunk ? `Trusted by ${seekersChunk} Seekers` : siteConfig.counts.seekers}`}
                </span>
              </div>

              {/* Headline */}
              <h1 className="text-[27px] leading-[32px] sm:text-[34px] sm:leading-[40px] lg:text-[56px] lg:leading-[64px] font-extrabold tracking-tight text-[#171717]">
                {language === "hi" ? (
                  <>
                    प्राचीन वैदिक ज्ञान,
                    <br />
                    <span className="text-[#F86600]">AI द्वारा प्रकाशित</span>
                  </>
                ) : (
                  <>
                    Ancient Vedic Wisdom,
                    <br />
                    <span className="text-[#F86600]">Illuminated by AI</span>
                  </>
                )}
              </h1>

              {/* Responsive Subtitles matching Figma 5:226 / 5:30 / 2:55 */}
              <p className="sm:hidden text-[13px] leading-[20px] text-[#57534E] max-w-[320px] mx-auto">
                {language === "hi"
                  ? "सत्यापित वैदिक ज्योतिषी, मुफ्त जन्म कुंडली और प्रकाश AI — हिंदी व अंग्रेजी, 24x7।"
                  : "Verified Vedic astrologers, free Janam Kundli and Prakash AI — Hindi & English, 24x7."}
              </p>
              <p className="hidden sm:block lg:hidden text-[14px] leading-[22px] text-[#57534E] max-w-[560px] mx-auto">
                {language === "hi"
                  ? "सत्यापित वैदिक ज्योतिषियों से चैट या कॉल करें, मुफ्त जन्म कुंडली बनाएं और प्रकाश AI से पूछें — हिंदी और अंग्रेजी में 24x7।"
                  : "Chat or call verified Vedic astrologers, get your free Janam Kundli and ask Prakash AI — in Hindi and English, 24x7."}
              </p>
              <p className="hidden lg:block text-[16px] leading-[26px] text-[#57534E] max-w-[760px] mx-auto">
                {language === "hi"
                  ? "प्रमाणित वैदिक ज्योतिषियों से चैट या कॉल करें, मुफ्त जन्म कुंडली बनाएं, कुंडली मिलान करें और प्रकाश AI से पूछें — करियर, विवाह, स्वास्थ्य और धन के लिए हिंदी व अंग्रेजी में 24x7 मार्गदर्शन।"
                  : "Chat or call verified Vedic astrologers, get your free Janam Kundli, match Kundlis and ask Prakash AI — guidance for career, marriage, health and wealth, in Hindi and English, 24x7."}
              </p>

              {/* Search Box (no leading <Search> icon inside input) */}
              <form
                onSubmit={handleSearchSubmit}
                className="w-full max-w-[343px] sm:max-w-none md:w-[560px] lg:w-[640px] mx-auto"
              >
                <div className="flex items-center gap-[8px] sm:gap-[10px] h-[48px] md:h-[50px] lg:h-[56px] bg-white rounded-full shadow-[0_4px_8px_rgba(26,13,0,0.08)] pl-[16px] sm:pl-[18px] lg:pl-[20px] pr-[6px] sm:pr-[7px] lg:pr-[8px] py-[6px] sm:py-[7px] lg:py-[8px] focus-within:ring-2 focus-within:ring-[#F86600]/40 transition-shadow">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      language === "hi"
                        ? "ज्योतिषी, कुंडली या समस्या खोजें..."
                        : "Search astrologer, Kundli, problem..."
                    }
                    aria-label="Search astrologer, Kundli, problem"
                    className="w-full text-[12px] sm:text-[13px] lg:text-[14px] text-[#171717] placeholder-[#78716C] bg-transparent focus:outline-none min-w-0"
                  />
                  <button
                    type="submit"
                    className="bg-[#F86600] hover:bg-[#EF5900] text-white font-bold text-[12px] sm:text-[13px] lg:text-[14px] px-[22px] py-[12px] leading-none rounded-full transition-colors shrink-0 cursor-pointer"
                  >
                    {language === "hi" ? "परामर्श" : "Consult"}
                  </button>
                </div>
              </form>

              {/* Hero CTAs: Mobile stacked full-width; Tablet primary 420px row 1 + 2 secondary row 2; Desktop 1 row */}
              <div className="w-full sm:w-auto flex flex-col items-center gap-[9px] sm:gap-[10px] lg:flex-row lg:gap-[12px]">
                <Link
                  href="/chat-with-astrologer"
                  className="w-full md:w-[420px] lg:w-auto inline-flex items-center justify-center px-[22px] py-[12px] rounded-full bg-[#F86600] hover:bg-[#EF5900] text-white font-bold text-[14px] leading-none transition-colors whitespace-nowrap"
                >
                  {language === "hi"
                    ? "ज्योतिषी से चैट करें (पहली चैट FREE)"
                    : "Chat with Astrologer (FREE 1st Chat)"}
                </Link>

                <div className="w-full sm:w-auto flex flex-col sm:flex-row items-center gap-[9px] sm:gap-[10px] lg:gap-[12px]">
                  <Link
                    href="/ai-astrologer"
                    className="w-full sm:w-auto inline-flex items-center justify-center px-[22px] py-[12px] rounded-full bg-white hover:bg-[#FFF3E6] border-[1.5px] border-[#F86600] text-[#F86600] font-bold text-[13px] lg:text-[14px] leading-none transition-colors whitespace-nowrap"
                  >
                    {language === "hi" ? "प्रकाश AI से पूछें (24x7)" : "Ask Prakash AI Instant"}
                  </Link>

                  <Link
                    href="/free-kundli"
                    className="w-full sm:w-auto inline-flex items-center justify-center px-[22px] py-[12px] rounded-full bg-white hover:bg-neutral-50 border-[1.5px] border-[#E7E5E4] text-[#171717] font-bold text-[13px] lg:text-[14px] leading-none transition-colors whitespace-nowrap"
                  >
                    {language === "hi" ? "मुफ्त जन्म कुंडली बनाएं" : "Free Janam Kundli"}
                  </Link>
                </div>
              </div>
            </div>

            {/* 8 Service Tiles inside Hero */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-[11px] sm:gap-3.5 lg:gap-4 mt-5 sm:mt-6 lg:mt-8">
              {categories.map((c) => {
                const Icon = c.icon;
                return (
                  <Link
                    key={c.href + c.name}
                    href={c.href}
                    className="bg-white h-[64px] sm:h-[124px] lg:h-[132px] rounded-[14px] sm:rounded-[16px] shadow-[0_4px_8px_rgba(26,13,0,0.08)] hover:shadow-[0_6px_16px_rgba(248,102,0,0.14)] border border-transparent hover:border-[#F86600]/30 p-[10px] sm:px-[8px] sm:py-[14px] lg:px-[10px] lg:py-[14px] flex flex-row sm:flex-col items-center sm:justify-start gap-[9px] sm:gap-[7px] lg:gap-[8px] text-left sm:text-center transition-all group min-w-0"
                  >
                    <div
                      className={`w-[38px] h-[38px] sm:w-[44px] sm:h-[44px] lg:w-[48px] lg:h-[48px] rounded-[10px] sm:rounded-[12px] lg:rounded-[14px] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${c.iconBg} ${c.iconColor}`}
                    >
                      <Icon className="w-[24px] h-[24px] lg:w-[26px] lg:h-[26px]" />
                    </div>
                    <div className="flex flex-col gap-[2px] min-w-0">
                      <span className="text-[10px] leading-[13px] sm:text-[11px] sm:leading-[14px] lg:text-[12px] lg:leading-[15px] font-bold text-[#171717] group-hover:text-[#F86600] transition-colors">
                        {c.name}
                      </span>
                      <span className="text-[8px] sm:text-[9px] lg:text-[10px] font-semibold text-[#F86600] leading-none">
                        {c.desc}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Top Astrologers Section (UI-01 Fix) */}
        <section className="w-full bg-white py-[32px] sm:py-[44px] lg:py-[64px]">
          <div className="max-w-[1440px] mx-auto px-[16px] sm:px-[32px] lg:px-[80px] space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-[10px] sm:text-[11px] lg:text-[12px] font-bold text-[#F86600] uppercase tracking-[1.4px] sm:tracking-[1.6px] lg:tracking-[1.8px]">
                  {language === "hi" ? "अभी ऑनलाइन उपलब्ध" : "AVAILABLE ONLINE RIGHT NOW"}
                </p>
                <h2 className="text-[22px] leading-[27px] sm:text-[26px] sm:leading-normal lg:text-[34px] font-extrabold text-[#171717]">
                  {language === "hi"
                    ? "भारत के शीर्ष वैदिक विद्वानों से परामर्श लें"
                    : "Consult India's Top Astrologers"}
                </h2>
                <p className="hidden lg:block text-[15px] text-[#57534E]">
                  {language === "hi"
                    ? "चयनित, सत्यापित वैदिक विशेषज्ञ — तुरंत चैट या कॉल करें, पहली चैट निःशुल्क।"
                    : "Hand-picked, verified Vedic experts — chat or call instantly, first chat free."}
                </p>
              </div>

              <Link
                href="/chat-with-astrologer"
                className="hidden lg:inline-flex items-center gap-1.5 text-[13px] font-bold text-[#F86600] hover:bg-[#FFF8F0] bg-white px-[18px] py-[10px] rounded-full border-[1.5px] border-[#F86600] transition-colors shrink-0"
              >
                <span>
                  {language === "hi"
                    ? astroChunk
                      ? `सभी ${astroChunk} ज्योतिषी देखें`
                      : "सभी प्रमाणित ज्योतिषी देखें"
                    : astroChunk
                    ? `View All ${astroChunk} Astrologers`
                    : "View All Verified Astrologers"}
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </Link>
            </div>

            {/* Loading State (Figma 5:404 — bg-[#FFF8F0], no border wrapper, visible Retry button) */}
            {fetchStatus === "loading" && (
              <div
                role="status"
                aria-live="polite"
                className="bg-[#FFF8F0] px-5 sm:px-[60px] lg:px-[120px] py-[40px] sm:py-[56px] flex flex-col items-center justify-center gap-[22px] text-center"
              >
                <Logo size="xl" showText={false} asLink={false} />

                <div className="flex items-center text-[24px] font-extrabold leading-none">
                  <span className="text-[#171717]">Astro</span>
                  <span className="text-[#F86600]">Prakash</span>
                </div>

                <p className="text-sm sm:text-[15px] leading-[22px] font-semibold text-[#57534E] max-w-[440px]">
                  {language === "hi"
                    ? "एस्ट्रोप्रकाश शुरू हो रहा है — इसमें कुछ सेकंड लग सकते हैं..."
                    : "Waking up AstroPrakash — this can take a few seconds..."}
                </p>

                <div className="w-full max-w-[440px] flex flex-col gap-[12px]">
                  <div className="h-[46px] w-full rounded-full bg-[#F1E8DE] animate-pulse" />
                  <div className="grid grid-cols-3 gap-[12px] w-full">
                    <div className="h-[92px] rounded-[16px] bg-[#F6EFE5] animate-pulse" />
                    <div className="h-[92px] rounded-[16px] bg-[#F6EFE5] animate-pulse" />
                    <div className="h-[92px] rounded-[16px] bg-[#F6EFE5] animate-pulse" />
                  </div>
                  <div className="h-[120px] w-full rounded-[20px] bg-[#F6EFE5] animate-pulse" />
                </div>

                {slowWait && (
                  <p className="text-xs font-medium text-[#78716C]">
                    {language === "hi"
                      ? "प्रतिक्रिया में सामान्य से अधिक समय लग रहा है — आप पुनः प्रयास कर सकते हैं।"
                      : "Taking longer than usual — tap Retry to reconnect."}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center justify-center px-[22px] py-[12px] rounded-full bg-[#F86600] hover:bg-[#EF5900] text-white text-[14px] leading-none font-bold transition-colors cursor-pointer"
                >
                  {language === "hi" ? "पुनः प्रयास करें" : "Retry"}
                </button>
              </div>
            )}

            {/* Error State */}
            {fetchStatus === "error" && (
              <div className="bg-[#FFF8F0] border border-[#F1E8DE] rounded-[20px] p-6 sm:p-8 flex flex-col items-center text-center gap-3 max-w-lg mx-auto">
                <div className="w-12 h-12 rounded-full bg-[#FEE9D5] text-[#F86600] flex items-center justify-center">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#171717]">
                  {language === "hi"
                    ? "अभी ज्योतिषियों की सूची लोड नहीं हो सकी"
                    : "Unable to load live astrologers right now"}
                </h3>
                <p className="text-xs sm:text-sm text-[#57534E]">
                  {language === "hi"
                    ? "सर्वर से संपर्क करने में समस्या आई। कृपया पुनः प्रयास करें या 24x7 प्रकाश AI से परामर्श लें।"
                    : "The astrologers service is temporarily unreachable. Please retry or ask Prakash AI 24x7."}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="px-[22px] py-[12px] rounded-full bg-[#F86600] hover:bg-[#EF5900] text-white text-xs sm:text-sm leading-none font-bold transition-colors cursor-pointer"
                  >
                    {language === "hi" ? "पुनः प्रयास करें" : "Retry"}
                  </button>
                  <Link
                    href="/ai-astrologer"
                    className="px-[22px] py-[12px] rounded-full bg-white border-[1.5px] border-[#F86600] text-[#F86600] hover:bg-[#FFF3E6] text-xs sm:text-sm leading-none font-bold transition-colors"
                  >
                    {language === "hi" ? "प्रकाश AI आज़माएं" : "Try Prakash AI"}
                  </Link>
                </div>
              </div>
            )}

            {/* Empty State */}
            {fetchStatus === "success" && astrologers.length === 0 && (
              <div className="bg-[#FFF8F0] border border-[#F1E8DE] rounded-[20px] p-6 sm:p-8 flex flex-col items-center text-center gap-3 max-w-md mx-auto">
                <div className="w-13 h-13 rounded-full bg-[#FEE9D5] text-[#F86600] flex items-center justify-center">
                  <Bell className="w-6 h-6" />
                </div>
                <h3 className="text-[15px] sm:text-base font-bold text-[#171717]">
                  {language === "hi"
                    ? "अभी कोई ज्योतिषी ऑनलाइन नहीं है — प्रकाश AI आज़माएं"
                    : "No astrologers online right now — try Prakash AI"}
                </h3>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  {language === "hi"
                    ? "या जैसे ही आपके पसंदीदा ज्योतिषी ऑनलाइन आएं, तुरंत सूचना प्राप्त करें।"
                    : "Or get notified the moment your favourite astrologer comes online."}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setNotifyRequested(true)}
                    className="inline-flex items-center gap-1.5 px-[22px] py-[12px] rounded-full bg-[#F86600] hover:bg-[#EF5900] text-white text-[13px] leading-none font-bold transition-colors cursor-pointer"
                  >
                    {notifyRequested ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{language === "hi" ? "सूचना सेट की गई" : "We'll Notify You"}</span>
                      </>
                    ) : (
                      <span>{language === "hi" ? "सूचित करें" : "Notify Me"}</span>
                    )}
                  </button>
                  <Link
                    href="/ai-astrologer"
                    className="inline-flex items-center px-[22px] py-[12px] rounded-full bg-white border-[1.5px] border-[#F86600] text-[#F86600] text-[13px] leading-none font-bold transition-colors"
                  >
                    {language === "hi" ? "प्रकाश AI पूछें" : "Ask Prakash AI"}
                  </Link>
                </div>
              </div>
            )}

            {/* Real Astrologer Cards Grid (1 col mobile, 2 col tablet, 3 col desktop) */}
            {fetchStatus === "success" && astrologers.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {astrologers.map((astro) => (
                  <AstrologerCard
                    key={astro.id}
                    astrologer={astro}
                    onSelect={handleSelectAstro}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Prakash AI Highlight Banner */}
        <section className="w-full bg-white py-[4px] lg:py-[8px]">
          <div className="max-w-[1440px] mx-auto px-0 sm:px-[32px] lg:px-[80px]">
            <div className="bg-gradient-to-r from-[#F86600] to-[#DD5300] text-white px-[20px] py-[24px] sm:p-[32px] lg:px-[48px] lg:py-[44px] sm:rounded-[24px] flex flex-col items-start gap-[12px] sm:gap-[14px] lg:gap-[16px]">
              <div className="inline-flex items-center px-[14px] py-[7px] rounded-full bg-[rgba(255,255,255,0.22)] text-[9px] sm:text-[10px] lg:text-[11px] leading-none font-bold text-white uppercase">
                {language === "hi" ? "अत्याधुनिक वैदिक AI तकनीक" : "NEXT-GEN ASTROLOGICAL AI"}
              </div>

              <h2 className="text-[20px] leading-[26px] sm:text-[24px] sm:leading-[30px] lg:text-[32px] lg:leading-[40px] font-extrabold max-w-[780px] break-words">
                {language === "hi"
                  ? "प्रकाश AI: शास्त्रीय वैदिक गणना एवं तत्काल समाधान"
                  : "Prakash AI: Classical Vedic Reasoning for Immediate Clarity"}
              </h2>

              <p className="hidden lg:block text-[15px] leading-[24px] text-[#FFF3E6] font-normal max-w-[720px] break-words">
                {language === "hi"
                  ? "शास्त्रीय वैदिक ग्रंथों एवं पंचांग गणना पर प्रशिक्षित, प्रकाश AI आपकी जन्म कुंडली का तुरंत विश्लेषण करता है — विवाह समय, करियर, स्वास्थ्य और धन — और हिंदी व अंग्रेजी में दिन-रात कुछ ही सेकंड में उत्तर देता है।"
                  : "Trained on classical Vedic texts and ephemeris data, Prakash AI reads your chart instantly — marriage timing, career moves, health and wealth — and answers in seconds, day or night, in Hindi and English."}
              </p>

              <div className="w-full sm:w-auto flex flex-col sm:flex-row sm:flex-wrap gap-[10px] lg:gap-[12px]">
                <Link
                  href="/ai-astrologer"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-[22px] py-[12px] rounded-full bg-white hover:bg-[#FFF8F0] text-[#DD5300] font-bold text-[13px] lg:text-[14px] leading-none transition-colors"
                >
                  {language === "hi"
                    ? "प्रकाश AI से अभी पूछें (24x7)"
                    : "Ask Prakash AI Now (24x7)"}
                </Link>

                <Link
                  href="/free-kundli"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-[22px] py-[12px] rounded-full bg-[#B34700] hover:bg-[#963B00] text-white font-bold text-[13px] lg:text-[14px] leading-none transition-colors"
                >
                  {language === "hi" ? "मुफ्त कुंडली बनाएं" : "Generate Free Kundli"}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Trust Section (Our Sacred Commitment) */}
        <section className="w-full bg-[#FFF8F0] pt-[32px] pb-[28px] sm:pt-[44px] sm:pb-[40px] lg:pt-[64px] lg:pb-[56px]">
          <div className="max-w-[1440px] mx-auto px-[16px] sm:px-[32px] lg:px-[80px] space-y-4 sm:space-y-5">
            <div className="text-center max-w-2xl mx-auto space-y-1.5">
              <p className="text-[10px] sm:text-[11px] lg:text-[12px] font-bold text-[#F86600] uppercase tracking-[1.4px] sm:tracking-[1.6px] lg:tracking-[1.8px]">
                {language === "hi" ? "हमारा पावन संकल्प" : "OUR SACRED COMMITMENT"}
              </p>
              <h2 className="text-[21px] leading-[26px] sm:text-[26px] sm:leading-normal lg:text-[34px] font-extrabold text-[#171717]">
                {language === "hi"
                  ? seekersChunk
                    ? `${seekersChunk} साधक एस्ट्रोप्रकाश पर क्यों विश्वास करते हैं`
                    : siteConfig.counts.trustHeadingHi
                  : seekersChunk
                  ? `Why ${seekersChunk} Seekers Trust AstroPrakash`
                  : siteConfig.counts.trustHeading}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {trustCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="bg-white rounded-[16px] sm:rounded-[20px] p-[16px] sm:px-[18px] sm:py-[20px] lg:px-[20px] lg:py-[22px] shadow-[0_4px_8px_rgba(26,13,0,0.08)] flex flex-col gap-[6px] sm:gap-[8px] lg:gap-[10px]"
                  >
                    <div className="hidden lg:flex w-[44px] h-[44px] rounded-[12px] bg-[#FEE9D5] text-[#F86600] items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-[14px] sm:text-[15px] lg:text-[16px] lg:leading-[21px] font-bold text-[#171717]">
                      {card.title}
                    </h3>
                    <p className="lg:hidden text-[11px] sm:text-[12px] leading-[16px] sm:leading-[18px] text-[#57534E]">
                      {card.compactDesc}
                    </p>
                    <p className="hidden lg:block text-[13px] leading-[20px] text-[#57534E]">
                      {card.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            <p className="text-[9px] sm:text-[10px] lg:text-[11px] font-medium text-[#a8a29e] text-center">
              {language === "hi"
                ? "Claims copy — pending owner confirmation (UI-05)"
                : "Claims copy — pending owner confirmation (UI-05)"}
            </p>
          </div>
        </section>

        {/* Full-Width Pricing & Wallet Strip (UI-04 Fix) */}
        <section className="w-full bg-[#171717]">
          <div className="max-w-[1440px] mx-auto px-[16px] sm:px-[32px] lg:px-[80px] py-[18px] sm:py-[20px] lg:py-[22px] flex flex-col lg:grid lg:grid-cols-3 gap-[8px] sm:gap-[10px] lg:gap-8">
            <div className="space-y-1">
              <p className="lg:hidden text-[13px] sm:text-[14px] font-bold text-[#FFB25E] leading-[17px] sm:leading-normal">
                {language === "hi"
                  ? `पहली चैट FREE — ${siteConfig.prices.freeChatMinutes} मिनट तक, वॉलेट की आवश्यकता नहीं`
                  : `First Chat FREE — up to ${siteConfig.prices.freeChatMinutes} minutes, no wallet needed`}
              </p>
              <div className="hidden lg:block space-y-1">
                <h3 className="text-[15px] font-bold text-[#FFB25E]">
                  {language === "hi" ? "पहली चैट FREE" : "First Chat FREE"}
                </h3>
                <p className="text-[12px] text-[#E7E5E4] leading-[17px]">
                  {language === "hi"
                    ? `${siteConfig.prices.freeChatMinutes} मिनट तक निःशुल्क, वॉलेट की आवश्यकता नहीं`
                    : `Up to ${siteConfig.prices.freeChatMinutes} minutes, no wallet needed`}
                </p>
              </div>
            </div>

            <div className="space-y-0.5 lg:space-y-1">
              <h3 className="text-[13px] sm:text-[14px] lg:text-[15px] font-bold text-[#FFB25E]">
                {language === "hi" ? "सरल एवं स्पष्ट शुल्क" : "Simple pricing"}
              </h3>
              <p className="text-[11px] sm:text-[12px] text-[#E7E5E4] leading-[15px] sm:leading-[17px]">
                {language === "hi"
                  ? `चैट ${siteConfig.prices.chatPerMin}/मिनट से • कॉल ${siteConfig.prices.callPerMin}/मिनट से`
                  : `Chat from ${siteConfig.prices.chatPerMin}/min • Call from ${siteConfig.prices.callPerMin}/min`}
              </p>
            </div>

            <div className="space-y-0.5 lg:space-y-1">
              <h3 className="text-[13px] sm:text-[14px] lg:text-[15px] font-bold text-[#FFB25E]">
                {language === "hi" ? "वॉलेट, सरल शब्दों में" : "Wallet, explained"}
              </h3>
              <p className="text-[11px] sm:text-[12px] text-[#E7E5E4] leading-[15px] sm:leading-[17px]">
                {language === "hi"
                  ? "एक बार राशि जोड़ें — असंतोषजनक परामर्श पर शेष राशि वॉलेट में वापस"
                  : "Add money once — unused balance is refunded to your wallet if a consultation is unsatisfactory"}
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Modals */}
      <WalletModal
        isOpen={walletOpen}
        onClose={() => setWalletOpen(false)}
        currentBalance={walletBalance}
        onRecharge={(added) => setWalletBalance((prev) => prev + added)}
      />

      <ConsultationModal
        isOpen={consultModalOpen}
        onClose={() => setConsultModalOpen(false)}
        astrologer={selectedAstro}
        consultationType={consultType}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(user) =>
          setWalletBalance(
            user.walletBalance ?? siteConfig.prices.sampleWalletBalance
          )
        }
      />

      <Footer />
    </div>
  );
}
