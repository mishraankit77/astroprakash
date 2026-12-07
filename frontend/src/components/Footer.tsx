"use client";

import React from "react";
import Link from "next/link";
import { Logo } from "./Logo";
import { useLanguage } from "@/context/LanguageContext";
import { siteConfig } from "@/config/siteConfig";

export const Footer: React.FC = () => {
  const { language } = useLanguage();

  const statCards = [
    {
      stat: "100%",
      label: language === "hi" ? "प्रमाणित ज्योतिषी" : "Verified Astrologers",
    },
    {
      stat: language === "hi" ? "गोपनीय" : "Private",
      label: language === "hi" ? "एवं सुरक्षित" : "& Confidential",
    },
    {
      stat: language === "hi" ? "प्रमाणित" : "Certified",
      label: language === "hi" ? "एस्ट्रोमॉल उत्पाद" : "AstroMall Products",
    },
    {
      stat:
        language === "hi"
          ? siteConfig.counts.footerSatisfactionStatHi
          : siteConfig.counts.footerSatisfactionStat,
      label: language === "hi" ? "साधक संतुष्टि" : "User Satisfaction",
    },
  ];

  return (
    <footer className="w-full bg-[#171717] text-[#E7E5E4] border-t border-[#303030] pt-7 sm:pt-9 lg:pt-12 pb-5 sm:pb-7 lg:pb-8">
      <div className="max-w-[1440px] mx-auto px-[16px] sm:px-[32px] lg:px-[80px] space-y-5 sm:space-y-6 lg:space-y-7">
        {/* 4 Stat Cards (#202020, border #303030) — 2 text lines only, no icon box; hidden on mobile 375 */}
        <div className="hidden sm:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
          {statCards.map((item) => (
            <div
              key={item.label}
              className="flex flex-col gap-[2px] px-[14px] py-[12px] lg:px-[18px] lg:py-[16px] rounded-[14px] lg:rounded-[16px] bg-[#202020] border border-[#303030]"
            >
              <span className="text-[18px] lg:text-[22px] font-extrabold text-[#FFB25E] leading-tight">
                {item.stat}
              </span>
              <span className="text-[11px] lg:text-[12px] font-semibold text-[#E7E5E4]">
                {item.label}
              </span>
            </div>
          ))}
        </div>

        {/* Brand + 3 Link Columns (Tablet: full-width brand row above md:grid-cols-3; Desktop: 4 spread columns) */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6 lg:gap-10 pb-6 border-b border-[#303030]">
          {/* Brand & Contact (no MapPin/Mail/Phone icons) */}
          <div className="md:col-span-3 lg:col-span-1 space-y-2.5">
            <Logo size="footer" dark showTagline={false} />
            <p className="hidden lg:block text-[12px] text-[#A8A29E] leading-[18px]">
              {language === "hi"
                ? "प्राचीन वैदिक ज्ञान, AI द्वारा प्रकाशित। सत्यापित ज्योतिषी, मुफ्त कुंडली और प्रकाश AI — 24x7 विश्वसनीय मार्गदर्शन।"
                : "Ancient Vedic wisdom, illuminated by AI. Verified astrologers, free Kundli and Prakash AI — guidance you can trust, 24x7."}
            </p>
            <div className="hidden lg:block space-y-1 text-[12px] text-[#A8A29E] pt-0.5">
              <p className="text-[#E7E5E4] font-semibold">
                {language === "hi"
                  ? siteConfig.brand.locationsHi
                  : siteConfig.brand.locations}
              </p>
              <p>
                <a
                  href={`mailto:${siteConfig.contact.supportEmail}`}
                  className="hover:text-[#FFB25E] transition-colors"
                >
                  {siteConfig.contact.supportEmail}
                </a>
              </p>
              <p>
                {language === "hi" ? "टोल फ्री" : "Toll Free"}:{" "}
                {siteConfig.contact.tollFree}
              </p>
            </div>
            <p className="lg:hidden text-[10px] sm:text-[11px] text-[#A8A29E] leading-[16px]">
              {language === "hi"
                ? siteConfig.brand.locationsHi
                : siteConfig.brand.locations}{" "}
              • {siteConfig.contact.supportEmail} •{" "}
              {language === "hi" ? "टोल फ्री" : "Toll Free"}:{" "}
              {siteConfig.contact.tollFree}
            </p>
          </div>

          {/* Column 2: Astrology Tools */}
          <div>
            <h4 className="text-[10px] sm:text-[11px] lg:text-[12px] font-bold text-[#FFB25E] uppercase tracking-[1.2px] lg:tracking-[1.4px] mb-2 sm:mb-2.5">
              {language === "hi" ? "ज्योतिष सेवाएं" : "ASTROLOGY TOOLS"}
            </h4>
            <ul className="space-y-1.5 sm:space-y-2 text-[11px] sm:text-[12px] lg:text-[13px] text-[#D6D3D1]">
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
              <li className="hidden lg:list-item">
                <Link href="/ai-astrologer" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "प्रकाश AI ज्योतिषी" : "Prakash AI Astrologer"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Consultations (4 links) */}
          <div>
            <h4 className="text-[10px] sm:text-[11px] lg:text-[12px] font-bold text-[#FFB25E] uppercase tracking-[1.2px] lg:tracking-[1.4px] mb-2 sm:mb-2.5">
              {language === "hi" ? "परामर्श" : "CONSULTATIONS"}
            </h4>
            <ul className="space-y-1.5 sm:space-y-2 text-[11px] sm:text-[12px] lg:text-[13px] text-[#D6D3D1]">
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
              <li className="hidden lg:block">
                <Link href="/chat-with-astrologer" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "पहली चैट FREE" : "First Chat FREE"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: AstroMall & Rituals (4 links) */}
          <div>
            <h4 className="text-[10px] sm:text-[11px] lg:text-[12px] font-bold text-[#FFB25E] uppercase tracking-[1.2px] lg:tracking-[1.4px] mb-2 sm:mb-2.5">
              {language === "hi" ? "एस्ट्रोमॉल एवं अनुष्ठान" : "ASTROMALL & RITUALS"}
            </h4>
            <ul className="space-y-1.5 sm:space-y-2 text-[11px] sm:text-[12px] lg:text-[13px] text-[#D6D3D1]">
              <li>
                <Link href="/astromall" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "प्रमाणित रत्न" : "Certified Gemstones"}
                </Link>
              </li>
              <li>
                <Link href="/astromall" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "रुद्राक्ष" : "Rudraksha"}
                </Link>
              </li>
              <li>
                <Link href="/astromall" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "पूजा बुक करें" : "Book a Pooja"}
                </Link>
              </li>
              <li className="hidden lg:block">
                <Link href="/astromall" className="hover:text-[#FFB25E] transition-colors">
                  {language === "hi" ? "एस्ट्रोमॉल स्टोर" : "AstroMall Store"}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Legal Row + Disclaimer (lg+) + Copyright */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 lg:gap-x-5 gap-y-2 text-[10px] sm:text-[11px] lg:text-[12px] font-semibold">
            <Link href="/privacy-policy" className="text-[#FFB25E] hover:text-white transition-colors">
              {language === "hi" ? "गोपनीयता नीति" : "Privacy Policy"}
            </Link>
            <span className="hidden lg:inline text-[#57534E]" aria-hidden="true">•</span>
            <Link href="/terms" className="text-[#FFB25E] hover:text-white transition-colors">
              {language === "hi" ? "उपयोग की शर्तें" : "Terms of Use"}
            </Link>
            <span className="hidden lg:inline text-[#57534E]" aria-hidden="true">•</span>
            <Link href="/refund-policy" className="text-[#FFB25E] hover:text-white transition-colors">
              {language === "hi" ? "रिफंड नीति" : "Refund Policy"}
            </Link>
            <span className="hidden lg:inline text-[#57534E]" aria-hidden="true">•</span>
            <Link href="/support" className="text-[#FFB25E] hover:text-white transition-colors">
              {language === "hi" ? "संपर्क / सहायता" : "Contact / Support"}
            </Link>
          </div>

          <p className="hidden lg:block text-[11px] text-[#78716C] leading-[16px] max-w-[1100px]">
            {language === "hi"
              ? "अस्वीकरण: ज्योतिषीय मार्गदर्शन व्यक्तिगत चिंतन एवं मनोरंजन के लिए प्रदान किया जाता है। परिणाम भिन्न हो सकते हैं; जीवन के प्रमुख निर्णयों के लिए कृपया स्वयं के विवेक का उपयोग करें।"
              : "Disclaimer: Astrological guidance is offered for personal reflection and entertainment. Results may vary; please use your own judgement for major life decisions."}
          </p>

          <p className="text-[10px] sm:text-[11px] lg:text-[12px] font-semibold text-[#A8A29E]">
            © {siteConfig.contact.copyrightYear} {siteConfig.contact.companyName}{" "}
            {language === "hi" ? "सर्वाधिकार सुरक्षित।" : "All rights reserved."}
          </p>
        </div>
      </div>
    </footer>
  );
};
