import React from "react";
import Link from "next/link";
import Image from "next/image";
import { siteConfig } from "@/config/siteConfig";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl" | "footer";
  showText?: boolean;
  dark?: boolean;
  showTagline?: boolean;
  asLink?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  className = "",
  size = "md",
  showText = true,
  dark = false,
  showTagline = true,
  asLink = true,
}) => {
  const iconSizes: Record<NonNullable<LogoProps["size"]>, string> = {
    sm: "w-8 h-8 rounded-[9px]",
    md: "w-8 h-8 sm:w-9 sm:h-9 lg:w-11 lg:h-11 rounded-[9px] sm:rounded-[10px] lg:rounded-[12px]",
    footer: "w-[30px] h-[30px] sm:w-8 sm:h-8 lg:w-[38px] lg:h-[38px] rounded-[8px] sm:rounded-[9px] lg:rounded-[11px]",
    lg: "w-14 h-14 sm:w-16 sm:h-16 rounded-[18px]",
    xl: "w-[88px] h-[88px] rounded-[25px]",
  };

  const textSizes: Record<NonNullable<LogoProps["size"]>, string> = {
    sm: "text-[16px]",
    md: "text-[15px] sm:text-[17px] lg:text-[20px]",
    footer: "text-[15px] sm:text-[16px] lg:text-[18px]",
    lg: "text-2xl sm:text-3xl",
    xl: "text-[24px]",
  };

  const content = (
    <>
      <div
        className={`relative overflow-hidden shrink-0 bg-[#FFF8F0] border border-orange-200/70 shadow-2xs transition-transform duration-300 group-hover:scale-105 ${iconSizes[size]}`}
      >
        <Image
          src="/logo-rishi-sunrise.png"
          alt={siteConfig.brand.name}
          width={88}
          height={88}
          priority
          className="w-full h-full object-cover block"
        />
      </div>

      {showText && (
        <div className="flex flex-col shrink-0 leading-none">
          <div className="flex items-center">
            <span
              className={`font-extrabold tracking-tight ${textSizes[size]} ${
                dark ? "text-white" : "text-[#171717]"
              }`}
            >
              Astro
            </span>
            <span
              className={`font-extrabold tracking-tight ${textSizes[size]} ${
                dark ? "text-[#FF8A00]" : "text-[#F86600]"
              }`}
            >
              Prakash
            </span>
          </div>
          {showTagline && (
            <span className="hidden lg:block text-[8px] font-bold tracking-[1.6px] uppercase text-[#F86600] mt-0.5">
              {siteConfig.brand.tagline}
            </span>
          )}
        </div>
      )}
    </>
  );

  if (!asLink) {
    return (
      <div className={`inline-flex items-center gap-2 sm:gap-2.5 shrink-0 ${className}`}>
        {content}
      </div>
    );
  }

  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2 sm:gap-2.5 group shrink-0 ${className}`}
    >
      {content}
    </Link>
  );
};
