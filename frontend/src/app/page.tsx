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
import { siteConfig, getApiBaseUrl } from "@/config/siteConfig";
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
  Search,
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
          ? `प्रत्येक ज्योतिषी परामर्श से पहले हमारी ${siteConfig.counts.verificationSteps} सत्यापन प्रक्रिया और ${siteConfig.counts.acceptanceRate} चयन मानदंड को पार करता है।`
          : `Every astrologer passes our ${siteConfig.counts.verificationSteps} verification and ${siteConfig.counts.acceptanceRate} selection process before taking a single consultation.`,
    },
    {
      icon: RotateCcw,
      title: language === "hi" ? "संतुष्टि गारंटी" : "Satisfaction Guaranteed",
      desc:
        language === "hi"
          ? "यदि आप परामर्श से संतुष्ट नहीं हैं, तो शेष राशि तुरंत आपके वॉलेट में रिफंड की जाती है।"
          : "Not satisfied with your consultation? The unused balance is refunded to your wallet — no questions asked.",
    },
    {
      icon: Sparkles,
      title: language === "hi" ? "प्रकाश AI नवाचार" : "Prakash AI Innovation",
      desc:
        language === "hi"
          ? "शास्त्रीय वैदिक गणना और आधुनिक AI के साथ कुंडली, दशा एवं गोचर की 24x7 त्वरित जानकारी।"
          : "Classical Vedic reasoning powered by modern AI and precise ephemeris data, available instantly, 24x7.",
    },
    {
      icon: ShieldCheck,
      title: language === "hi" ? "पूर्ण गोपनीयता व सुरक्षा" : "Total Privacy & Anonymity",
      desc:
        language === "hi"
          ? "आपके जन्म विवरण और सभी बातचीत ट्रांजिट और स्टोरेज में एन्क्रिप्टेड रहते हैं तथा तीसरे पक्ष के साथ साझा नहीं किए जाते।"
          : "All birth details, queries, and astrological charts are encrypted in transit and at rest and never shared with third parties.",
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
        <section className="w-full bg-[#FFF8F0] border-b border-[#F1E8DE] py-7 sm:py-10 lg:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto flex flex-col items-center gap-3.5 sm:gap-5">
              {/* Trust Pill */}
              <div className="inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-white shadow-2xs text-[10px] sm:text-xs font-bold text-[#DD5300]">
                <span className="w-2 h-2 rounded-full bg-[#F86600] animate-pulse shrink-0" />
                <span>
                  {language === "hi"
                    ? `${siteConfig.counts.verifiedAstrologers}+ प्रमाणित ज्योतिषी ऑनलाइन • ${siteConfig.counts.seekers} साधकों द्वारा ${siteConfig.counts.rating}`
                    : `${siteConfig.counts.verifiedAstrologers}+ Verified Astrologers Live • Rated ${siteConfig.counts.rating} by ${siteConfig.counts.seekers} Seekers`}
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

              {/* Subtitle */}
              <p className="text-[13px] leading-[20px] sm:text-sm sm:leading-[22px] lg:text-base lg:leading-[26px] text-[#57534E] max-w-[760px] mx-auto">
                {language === "hi"
                  ? "प्रमाणित वैदिक ज्योतिषियों से चैट या कॉल करें, मुफ्त जन्म कुंडली बनाएं, कुंडली मिलान करें और प्रकाश AI से पूछें — करियर, विवाह, स्वास्थ्य और धन के लिए हिंदी व अंग्रेजी में 24x7 मार्गदर्शन।"
                  : "Chat or call verified Vedic astrologers, get your free Janam Kundli, match Kundlis and ask Prakash AI — guidance for career, marriage, health and wealth, in Hindi and English, 24x7."}
              </p>

              {/* Search Box */}
              <form
                onSubmit={handleSearchSubmit}
                className="w-full max-w-[640px] mx-auto"
              >
                <div className="flex items-center gap-2 h-12 sm:h-[52px] lg:h-[56px] bg-white rounded-full shadow-[0_4px_8px_rgba(26,13,0,0.08)] pl-4 sm:pl-5 pr-1.5 sm:pr-2 border border-[#F1E8DE] focus-within:border-[#F86600] transition-colors">
                  <Search className="w-4 h-4 text-[#78716C] shrink-0" />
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
                    className="w-full text-xs sm:text-sm text-[#171717] placeholder-[#78716C] bg-transparent focus:outline-none min-w-0"
                  />
                  <button
                    type="submit"
                    className="bg-[#F86600] hover:bg-[#EF5900] text-white font-bold text-xs sm:text-sm px-5 py-2.5 sm:py-3 rounded-full transition-colors shrink-0 cursor-pointer"
                  >
                    {language === "hi" ? "परामर्श" : "Consult"}
                  </button>
                </div>
              </form>

              {/* Hero CTAs: full-width stacked on 375px mobile */}
              <div className="w-full sm:w-auto flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 pt-1">
                <Link
                  href="/chat-with-astrologer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-[22px] py-[12px] rounded-full bg-[#F86600] hover:bg-[#EF5900] text-white font-bold text-[13px] sm:text-sm transition-colors"
                >
                  <span>
                    {language === "hi"
                      ? "ज्योतिषी से चैट करें (पहली चैट FREE)"
                      : "Chat with Astrologer (FREE 1st Chat)"}
                  </span>
                </Link>

                <Link
                  href="/ai-astrologer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-[22px] py-[12px] rounded-full bg-white hover:bg-[#FFF3E6] border-[1.5px] border-[#F86600] text-[#F86600] font-bold text-[13px] sm:text-sm transition-colors"
                >
                  <span>
                    {language === "hi" ? "प्रकाश AI से पूछें (24x7)" : "Ask Prakash AI Instant"}
                  </span>
                </Link>

                <Link
                  href="/free-kundli"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-[22px] py-[12px] rounded-full bg-white hover:bg-neutral-50 border-[1.5px] border-[#E7E5E4] text-[#171717] font-bold text-[13px] sm:text-sm transition-colors"
                >
                  <span>
                    {language === "hi" ? "मुफ्त जन्म कुंडली बनाएं" : "Free Janam Kundli"}
                  </span>
                </Link>
              </div>
            </div>

            {/* 8 Service Tiles inside Hero */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 sm:gap-3.5 lg:gap-3 mt-6 sm:mt-8">
              {categories.map((c) => {
                const Icon = c.icon;
                return (
                  <Link
                    key={c.href + c.name}
                    href={c.href}
                    className="bg-white rounded-[14px] sm:rounded-[16px] shadow-[0_4px_8px_rgba(26,13,0,0.08)] hover:shadow-[0_6px_16px_rgba(248,102,0,0.14)] border border-transparent hover:border-[#F86600]/30 p-2.5 sm:px-2.5 sm:py-3.5 flex flex-row sm:flex-col items-center sm:justify-start gap-2.5 sm:gap-2 text-left sm:text-center transition-all group min-w-0"
                  >
                    <div
                      className={`w-9 h-9 sm:w-11 sm:h-11 lg:w-12 lg:h-12 rounded-[10px] sm:rounded-[12px] lg:rounded-[14px] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${c.iconBg} ${c.iconColor}`}
                    >
                      <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[10px] sm:text-[11px] lg:text-xs font-bold text-[#171717] group-hover:text-[#F86600] leading-tight transition-colors">
                        {c.name}
                      </span>
                      <span className="text-[8px] sm:text-[9px] lg:text-[10px] font-semibold text-[#F86600] mt-0.5">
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
        <section className="w-full bg-white py-10 sm:py-12 lg:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-[10px] sm:text-[11px] lg:text-xs font-bold text-[#F86600] uppercase tracking-[1.6px]">
                  {language === "hi" ? "अभी ऑनलाइन उपलब्ध" : "AVAILABLE ONLINE RIGHT NOW"}
                </p>
                <h2 className="text-[22px] sm:text-[26px] lg:text-[34px] font-extrabold text-[#171717] leading-tight">
                  {language === "hi"
                    ? "भारत के शीर्ष वैदिक विद्वानों से परामर्श लें"
                    : "Consult India's Top Astrologers"}
                </h2>
                <p className="text-xs sm:text-sm lg:text-[15px] text-[#57534E]">
                  {language === "hi"
                    ? "चयनित, सत्यापित वैदिक विशेषज्ञ — तुरंत चैट या कॉल करें, पहली चैट निःशुल्क।"
                    : "Hand-picked, verified Vedic experts — chat or call instantly, first chat free."}
                </p>
              </div>

              <Link
                href="/chat-with-astrologer"
                className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-bold text-[#F86600] hover:bg-[#FFF8F0] bg-white px-4 py-2.5 rounded-full border-[1.5px] border-[#F86600] self-start sm:self-auto transition-colors shrink-0"
              >
                <span>
                  {language === "hi"
                    ? `सभी ${siteConfig.counts.verifiedAstrologers}+ ज्योतिषी देखें`
                    : `View All ${siteConfig.counts.verifiedAstrologers}+ Astrologers`}
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </Link>
            </div>

            {/* Loading State (Figma 5:404) */}
            {fetchStatus === "loading" && (
              <div
                role="status"
                aria-live="polite"
                className="bg-[#FFF8F0] border border-[#F1E8DE] rounded-[24px] px-5 sm:px-10 py-10 sm:py-14 flex flex-col items-center justify-center gap-5 text-center"
              >
                <Logo size="xl" showText={false} asLink={false} />

                <div className="flex items-center text-[24px] font-extrabold leading-none">
                  <span className="text-[#171717]">Astro</span>
                  <span className="text-[#F86600]">Prakash</span>
                </div>

                <p className="text-sm sm:text-[15px] font-semibold text-[#57534E] max-w-[440px]">
                  {language === "hi"
                    ? "एस्ट्रोप्रकाश शुरू हो रहा है — इसमें कुछ सेकंड लग सकते हैं..."
                    : "Waking up AstroPrakash — this can take a few seconds..."}
                </p>

                <div className="w-full max-w-[440px] flex flex-col gap-3">
                  <div className="h-[46px] w-full rounded-full bg-[#F1E8DE] animate-pulse" />
                  <div className="grid grid-cols-3 gap-3 w-full">
                    <div className="h-[92px] rounded-[16px] bg-[#F6EFE5] animate-pulse" />
                    <div className="h-[92px] rounded-[16px] bg-[#F6EFE5] animate-pulse" />
                    <div className="h-[92px] rounded-[16px] bg-[#F6EFE5] animate-pulse" />
                  </div>
                  <div className="h-[120px] w-full rounded-[20px] bg-[#F6EFE5] animate-pulse" />
                </div>

                {slowWait && (
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="inline-flex items-center justify-center px-[22px] py-[12px] rounded-full bg-[#F86600] hover:bg-[#EF5900] text-white text-sm font-bold transition-colors cursor-pointer"
                  >
                    {language === "hi" ? "पुनः प्रयास करें" : "Retry"}
                  </button>
                )}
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
                    className="px-[22px] py-[12px] rounded-full bg-[#F86600] hover:bg-[#EF5900] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                  >
                    {language === "hi" ? "पुनः प्रयास करें" : "Retry"}
                  </button>
                  <Link
                    href="/ai-astrologer"
                    className="px-[22px] py-[12px] rounded-full bg-white border-[1.5px] border-[#F86600] text-[#F86600] hover:bg-[#FFF3E6] text-xs sm:text-sm font-bold transition-colors"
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
                    className="inline-flex items-center gap-1.5 px-[22px] py-[12px] rounded-full bg-[#F86600] hover:bg-[#EF5900] text-white text-[13px] font-bold transition-colors cursor-pointer"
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
                    className="inline-flex items-center px-[22px] py-[12px] rounded-full bg-white border-[1.5px] border-[#F86600] text-[#F86600] text-[13px] font-bold transition-colors"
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

        {/* Prakash AI Highlight Banner (FIX-08) */}
        <section className="w-full bg-white py-2 sm:py-4">
          <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
            <div className="bg-gradient-to-r from-[#F86600] to-[#DD5300] text-white px-5 py-7 sm:p-8 lg:px-12 lg:py-11 sm:rounded-[24px] shadow-[0_12px_28px_rgba(248,102,0,0.18)]">
              <div className="max-w-3xl space-y-4">
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/20 text-[10px] sm:text-[11px] font-bold text-white uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {language === "hi" ? "अत्याधुनिक वैदिक AI तकनीक" : "NEXT-GEN ASTROLOGICAL AI"}
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl lg:text-[32px] font-extrabold leading-snug lg:leading-[40px] break-words">
                  {language === "hi"
                    ? "प्रकाश AI: शास्त्रीय वैदिक गणना एवं तत्काल समाधान"
                    : "Prakash AI: Classical Vedic Reasoning for Immediate Clarity"}
                </h2>

                <p className="text-xs sm:text-sm lg:text-[15px] text-[#FFF3E6] leading-relaxed font-normal break-words">
                  {language === "hi"
                    ? "प्रामाणिक वैदिक ग्रंथों पर प्रशिक्षित • सामान्य राशिफल जैसा सतही ज्ञान नहीं। वृहत् पराशर होरा शास्त्र, जैमिनी सूत्र एवं पंचांग गणना पर आधारित — विवाह, करियर, स्वास्थ्य और धन पर 24x7 हिंदी व अंग्रेजी में सटीक उत्तर।"
                    : "Trained on authentic Vedic texts • No generic sun-sign fluff. Grounded in Brihat Parashara Hora Shastra, Jaimini Sutras, and ephemeris data, Prakash AI reads your chart instantly — marriage timing, career moves, health and wealth — and answers in seconds, day or night, in Hindi and English."}
                </p>

                <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5 sm:gap-3 pt-1">
                  <Link
                    href="/ai-astrologer"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-[22px] py-[12px] rounded-full bg-white hover:bg-[#FFF8F0] text-[#DD5300] font-bold text-[13px] sm:text-sm transition-colors"
                  >
                    <span>
                      {language === "hi"
                        ? "प्रकाश AI से अभी पूछें (24x7)"
                        : "Ask Prakash AI Now (24x7)"}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </Link>

                  <Link
                    href="/free-kundli"
                    className="w-full sm:w-auto inline-flex items-center justify-center px-[22px] py-[12px] rounded-full bg-[#B34700] hover:bg-[#963B00] text-white font-bold text-[13px] sm:text-sm transition-colors"
                  >
                    {language === "hi" ? "मुफ्त कुंडली बनाएं" : "Generate Free Kundli"}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Trust Section (Our Sacred Commitment) */}
        <section className="w-full bg-[#FFF8F0] py-10 sm:py-12 lg:py-14 mt-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="text-center max-w-2xl mx-auto space-y-1.5">
              <p className="text-[10px] sm:text-[11px] lg:text-xs font-bold text-[#F86600] uppercase tracking-[1.8px]">
                {language === "hi" ? "हमारा पावन संकल्प" : "OUR SACRED COMMITMENT"}
              </p>
              <h2 className="text-[21px] sm:text-[26px] lg:text-[34px] font-extrabold text-[#171717]">
                {language === "hi"
                  ? "लाखों साधक एस्ट्रोप्रकाश पर क्यों विश्वास करते हैं?"
                  : `Why ${siteConfig.counts.trustHeadingAudience} Trust AstroPrakash`}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {trustCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="bg-white rounded-[16px] sm:rounded-[20px] p-5 shadow-[0_4px_8px_rgba(26,13,0,0.08)] flex flex-col gap-2.5"
                  >
                    <div className="w-11 h-11 rounded-[12px] bg-[#FEE9D5] text-[#F86600] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-[#171717] leading-snug">
                      {card.title}
                    </h3>
                    <p className="text-[11px] sm:text-[13px] text-[#57534E] leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            <p className="text-[10px] sm:text-[11px] font-medium text-[#78716C] text-center">
              {language === "hi"
                ? "[OWNER-CONFIRM — placeholder] दावों का विवरण स्वामी की पुष्टि के अधीन है (UI-05)।"
                : "[OWNER-CONFIRM — placeholder] Claims copy pending owner confirmation (UI-05)."}
            </p>
          </div>
        </section>

        {/* Full-Width Pricing & Wallet Strip (UI-04 Fix) */}
        <section className="w-full bg-[#171717] border-b border-[#303030]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            <div className="space-y-1">
              <h3 className="text-sm sm:text-[15px] font-bold text-[#FFB25E]">
                {language === "hi" ? "पहली चैट FREE" : "First Chat FREE"}
              </h3>
              <p className="text-xs text-[#E7E5E4] leading-relaxed">
                {language === "hi"
                  ? `${siteConfig.prices.freeChatMinutes} मिनट तक निःशुल्क, वॉलेट की आवश्यकता नहीं`
                  : `Up to ${siteConfig.prices.freeChatMinutes} minutes, no wallet needed`}
              </p>
            </div>

            <div className="space-y-1">
              <h3 className="text-sm sm:text-[15px] font-bold text-[#FFB25E]">
                {language === "hi" ? "सरल एवं स्पष्ट शुल्क" : "Simple pricing"}
              </h3>
              <p className="text-xs text-[#E7E5E4] leading-relaxed">
                {language === "hi"
                  ? `चैट ${siteConfig.prices.chatPerMin}/मिनट से • कॉल ${siteConfig.prices.callPerMin}/मिनट से`
                  : `Chat from ${siteConfig.prices.chatPerMin}/min • Call from ${siteConfig.prices.callPerMin}/min`}
              </p>
            </div>

            <div className="space-y-1">
              <h3 className="text-sm sm:text-[15px] font-bold text-[#FFB25E]">
                {language === "hi" ? "वॉलेट, सरल शब्दों में" : "Wallet, explained"}
              </h3>
              <p className="text-xs text-[#E7E5E4] leading-relaxed">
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
