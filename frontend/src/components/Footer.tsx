"use client";

import React from "react";
import Link from "next/link";
import { Logo } from "./Logo";
import { useLanguage } from "@/context/LanguageContext";
import { siteConfig } from "@/config/siteConfig";
import { ShieldCheck, Lock, Award, Heart, Phone, Mail, MapPin } from "lucide-react";

export const Footer: React.FC = () => {
  const { language } = useLanguage();

  const statCards = [
    {
      icon: ShieldCheck,
      stat: "100%",
      label: language === "hi" ? "प्रमाणित ज्योतिषी" : "Verified Astrologers",
      sub:
        language === "hi"
          ? `${siteConfig.counts.verificationSteps} वैदिक सत्यापन`
          : `Strict ${siteConfig.counts.verificationSteps} Vedic assessment`,
    },
    {
      icon: Lock,
      stat: language === "hi" ? "गोपनीय" : "Private",
      label: language === "hi" ? "एवं सुरक्षित" : "& Confidential",
      sub:
        language === "hi"
          ? "ट्रांजिट और स्टोरेज में एन्क्रिप्टेड"
          : "Encrypted in transit and at rest",
    },
    {
      icon: Award,
      stat: language === "hi" ? "प्रमाणित" : "Certified",
      label: language === "hi" ? "एस्ट्रोमॉल उत्पाद" : "AstroMall Products",
      sub:
        language === "hi"
          ? "लैब-प्रमाणित रत्न एवं पूजा"
          : "Lab-tested pure gemstones & pooja",
    },
    {
      icon: Heart,
      stat: siteConfig.counts.footerSatisfactionRating,
      label: language === "hi" ? "साधक संतुष्टि" : "User Satisfaction",
      sub:
        language === "hi"
          ? `${siteConfig.counts.seekers} संतुष्ट साधक`
          : `Over ${siteConfig.counts.seekers} guided seekers`,
    },
  ];

  return (
    <footer className="w-full bg-[#171717] text-[#E7E5E4] border-t border-[#303030] pt-10 sm:pt-12 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        {/* 4 Stat Cards (#202020, border #303030) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {statCards.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center gap-3.5 px-5 py-4 rounded-2xl bg-[#202020] border border-[#303030]"
              >
                <div className="p-2.5 rounded-xl bg-[#F86600]/15 text-[#FFB25E] shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xl font-extrabold text-[#FFB25E] leading-tight">
                    {item.stat}
                  </div>
                  <div className="text-xs font-semibold text-[#E7E5E4]">
                    {item.label}
                  </div>
                  <div className="text-[11px] text-[#A8A29E] truncate">
                    {item.sub}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 4 Spread Columns across max-w-7xl */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 pb-8 border-b border-[#303030]">
          {/* Column 1: Brand & Contact */}
          <div className="space-y-3">
            <Logo size="md" dark showTagline={false} />
            <p className="text-xs text-[#A8A29E] leading-relaxed">
              {language === "hi"
                ? "प्राचीन वैदिक ज्ञान, AI द्वारा प्रकाशित। सत्यापित ज्योतिषी, मुफ्त कुंडली और प्रकाश AI — 24x7 विश्वसनीय मार्गदर्शन।"
                : "Ancient Vedic wisdom, illuminated by AI. Verified astrologers, free Kundli and Prakash AI — guidance you can trust, 24x7."}
            </p>
            <div className="space-y-1.5 text-xs text-[#A8A29E] pt-1">
              <div className="flex items-center gap-2 text-[#E7E5E4] font-semibold">
                <MapPin className="w-3.5 h-3.5 text-[#FFB25E] shrink-0" />
                <span>
                  {language === "hi"
                    ? siteConfig.brand.locationsHi
                    : siteConfig.brand.locations}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#FFB25E] shrink-0" />
                <a
                  href={`mailto:${siteConfig.contact.supportEmail}`}
                  className="hover:text-[#FFB25E] transition-colors"
                >
                  {siteConfig.contact.supportEmail}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#FFB25E] shrink-0" />
                <span>
                  {language === "hi" ? "टोल फ्री" : "Toll Free"}:{" "}
                  {siteConfig.contact.tollFree}
                </span>
              </div>
            </div>
          </div>

          {/* Column 2: Astrology Tools */}
          <div>
            <h4 className="text-xs font-bold text-[#FFB25E] uppercase tracking-[1.4px] mb-3.5">
              {language === "hi" ? "ज्योतिष सेवाएं" : "ASTROLOGY TOOLS"}
            </h4>
            <ul className="space-y-2.5 text-[13px] text-[#D6D3D1]">
              <li>
                <Link href="/free-kundli" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "मुफ्त जन्म कुंडली" : "Free Janam Kundli"}
                </Link>
              </li>
              <li>
                <Link href="/kundli-matching" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "कुंडली मिलान (36 गुण)" : "Kundli Matching"}
                </Link>
              </li>
              <li>
                <Link href="/horoscopes" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "दैनिक राशिफल" : "Daily Horoscopes"}
                </Link>
              </li>
              <li>
                <Link href="/panchang" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "आज का पंचांग" : "Today's Panchang"}
                </Link>
              </li>
              <li>
                <Link href="/ai-astrologer" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "प्रकाश AI ज्योतिषी" : "Prakash AI Astrologer"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Consultations */}
          <div>
            <h4 className="text-xs font-bold text-[#FFB25E] uppercase tracking-[1.4px] mb-3.5">
              {language === "hi" ? "परामर्श" : "CONSULTATIONS"}
            </h4>
            <ul className="space-y-2.5 text-[13px] text-[#D6D3D1]">
              <li>
                <Link href="/chat-with-astrologer" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "ज्योतिषी से चैट करें" : "Chat with Astrologer"}
                </Link>
              </li>
              <li>
                <Link href="/talk-to-astrologer" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "ज्योतिषी से बात करें" : "Talk to Astrologer"}
                </Link>
              </li>
              <li>
                <Link href="/astrologer" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "ज्योतिषी पोर्टल — जुड़ें" : "Astrologer Portal — Join"}
                </Link>
              </li>
              <li>
                <Link href="/chat-with-astrologer?category=Vedic" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "वैदिक ज्योतिषाचार्य" : "Vedic Astrologers"}
                </Link>
              </li>
              <li>
                <Link href="/chat-with-astrologer" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "पहली चैट FREE" : "First Chat FREE"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: AstroMall & Rituals */}
          <div>
            <h4 className="text-xs font-bold text-[#FFB25E] uppercase tracking-[1.4px] mb-3.5">
              {language === "hi" ? "एस्ट्रोमॉल एवं अनुष्ठान" : "ASTROMALL & RITUALS"}
            </h4>
            <ul className="space-y-2.5 text-[13px] text-[#D6D3D1]">
              <li>
                <Link href="/astromall" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "प्रमाणित रत्न" : "Certified Gemstones"}
                </Link>
              </li>
              <li>
                <Link href="/astromall" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "प्रामाणिक रुद्राक्ष" : "Original Rudraksha"}
                </Link>
              </li>
              <li>
                <Link href="/astromall" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "ऑनलाइन पूजा अनुष्ठान" : "Book a Pooja"}
                </Link>
              </li>
              <li>
                <Link href="/astromall" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "एस्ट्रोमॉल स्टोर" : "AstroMall Store"}
                </Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "सहायता एवं संपर्क" : "Help & Support"}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Legal Row + Disclaimer + Copyright */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold">
            <Link href="/privacy-policy" className="text-[#FFB25E] hover:text-white transition-colors">
              {language === "hi" ? "गोपनीयता नीति" : "Privacy Policy"}
            </Link>
            <span className="text-[#57534E]" aria-hidden="true">•</span>
            <Link href="/terms" className="text-[#FFB25E] hover:text-white transition-colors">
              {language === "hi" ? "उपयोग की शर्तें" : "Terms of Use"}
            </Link>
            <span className="text-[#57534E]" aria-hidden="true">•</span>
            <Link href="/refund-policy" className="text-[#FFB25E] hover:text-white transition-colors">
              {language === "hi" ? "रिफंड नीति" : "Refund Policy"}
            </Link>
            <span className="text-[#57534E]" aria-hidden="true">•</span>
            <Link href="/support" className="text-[#FFB25E] hover:text-white transition-colors">
              {language === "hi" ? "संपर्क / सहायता" : "Contact / Support"}
            </Link>
          </div>

          <p className="text-[11px] text-[#78716C] leading-relaxed max-w-5xl">
            {language === "hi"
              ? "अस्वीकरण: एस्ट्रोप्रकाश ज्योतिष-आधारित परामर्श एवं AI-संचालित विश्लेषण केवल आध्यात्मिक एवं व्यक्तिगत मार्गदर्शन हेतु प्रदान करता है। प्रमुख जीवन निर्णयों के लिए कृपया स्वयं के विवेक का उपयोग करें।"
              : "Disclaimer: Astrological guidance is offered for personal reflection and spiritual discernment. Results may vary; please use your own judgement for major life decisions."}
          </p>

          <p className="text-xs font-semibold text-[#A8A29E]">
            © {siteConfig.contact.copyrightYear} {siteConfig.contact.companyName}{" "}
            {language === "hi" ? "सर्वाधिकार सुरक्षित।" : "All rights reserved."}
          </p>
        </div>
      </div>
    </footer>
  );
};
