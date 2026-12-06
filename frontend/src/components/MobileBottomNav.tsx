"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import {
  MessageCircle,
  Phone,
  Sparkles,
  ScrollText,
  Users,
} from "lucide-react";

export const MobileBottomNav: React.FC = () => {
  const pathname = usePathname();
  const { language } = useLanguage();

  const navItems = [
    {
      name: language === "hi" ? "चैट" : "Chat",
      href: "/chat-with-astrologer",
      icon: MessageCircle,
    },
    {
      name: language === "hi" ? "कॉल" : "Call",
      href: "/talk-to-astrologer",
      icon: Phone,
    },
    {
      name: "Prakash AI",
      href: "/ai-astrologer",
      icon: Sparkles,
      isSpecial: true,
    },
    {
      name: language === "hi" ? "कुंडली" : "Kundli",
      href: "/free-kundli",
      icon: ScrollText,
    },
    {
      name: language === "hi" ? "ज्योतिषी" : "Astrologer",
      href: "/astrologer",
      icon: Users,
    },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#F1E8DE] shadow-[0_-4px_20px_rgba(26,13,0,0.06)] md:hidden px-2 pt-2 pb-2.5"
    >
      <div className="flex items-center justify-between max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          if (item.isSpecial) {
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.name}
                className="relative -top-2 flex items-center justify-center shrink-0"
              >
                <div
                  className={`w-14 h-14 rounded-full flex items-center justify-center shadow-[0_4px_8px_rgba(26,13,0,0.12)] transition-transform active:scale-95 ${
                    isActive
                      ? "bg-gradient-to-r from-[#F86600] to-[#EF5900] text-white ring-2 ring-white"
                      : "bg-gradient-to-r from-[#FF8A00] to-[#F86600] text-white"
                  }`}
                >
                  <Icon className="w-[26px] h-[26px] text-white" />
                </div>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 py-0.5 px-1.5 rounded-xl transition-colors ${
                isActive
                  ? "text-[#F86600] font-bold"
                  : "text-[#57534E] hover:text-[#F86600]"
              }`}
            >
              <Icon
                className={`w-[22px] h-[22px] ${
                  isActive ? "text-[#F86600]" : "text-[#57534E]"
                }`}
              />
              <span
                className={`text-[9px] leading-none ${
                  isActive ? "font-bold text-[#F86600]" : "font-semibold"
                }`}
              >
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
