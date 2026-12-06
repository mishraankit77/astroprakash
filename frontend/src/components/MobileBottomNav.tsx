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
      badge: "FREE",
      badgeColor: "bg-[#16A34A]",
    },
    {
      name: language === "hi" ? "कॉल" : "Call",
      href: "/talk-to-astrologer",
      icon: Phone,
      badge: "Live",
      badgeColor: "bg-[#DC2626]",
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
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#F1E8DE] shadow-[0_-4px_20px_rgba(26,13,0,0.06)] md:hidden px-2 py-1.5"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          if (item.isSpecial) {
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.name}
                className="relative -top-3 flex flex-col items-center group shrink-0"
              >
                <div
                  className={`w-13 h-13 rounded-full flex items-center justify-center shadow-[0_4px_12px_rgba(248,102,0,0.35)] transition-transform active:scale-95 ${
                    isActive
                      ? "bg-gradient-to-r from-[#F86600] to-[#EF5900] text-white ring-2 ring-white"
                      : "bg-gradient-to-r from-[#FF8A00] to-[#F86600] text-white"
                  }`}
                >
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <span className="text-[9px] font-bold text-[#F86600] mt-0.5">
                  {item.name}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center py-1 px-2 rounded-xl transition-colors ${
                isActive
                  ? "text-[#F86600] font-bold"
                  : "text-[#57534E] hover:text-[#F86600]"
              }`}
            >
              <div className="relative">
                <Icon
                  className={`w-5 h-5 ${
                    isActive ? "text-[#F86600]" : "text-[#57534E]"
                  }`}
                />
                {item.badge && (
                  <span
                    className={`absolute -top-1.5 -right-3 text-[8px] font-bold text-white px-1 py-0.2 rounded-full leading-tight ${item.badgeColor}`}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[9px] mt-1 ${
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
