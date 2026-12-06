"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { WalletModal } from "./WalletModal";
import { siteConfig } from "@/config/siteConfig";
import { AlertTriangle, ArrowLeft } from "lucide-react";

interface LegalSection {
  heading: string;
  items: string[];
}

interface LegalPageShellProps {
  title: string;
  subtitle: string;
  sections: LegalSection[];
  extraContent?: React.ReactNode;
}

export const LegalPageShell: React.FC<LegalPageShellProps> = ({
  title,
  subtitle,
  sections,
  extraContent,
}) => {
  const [walletOpen, setWalletOpen] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number>(
    siteConfig.prices.sampleWalletBalance
  );

  return (
    <div className="min-h-screen w-full bg-[#FFFDF9] flex flex-col text-[#1C1917]">
      <Navbar
        onOpenWallet={() => setWalletOpen(true)}
        walletBalance={walletBalance}
      />

      <main className="flex-1 w-full py-10 sm:py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F86600] hover:text-[#EF5900] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#171717]">
              {title}
            </h1>
            <p className="text-sm text-[#57534E]">{subtitle}</p>
          </div>

          <div className="rounded-2xl bg-[#FFF8F0] border border-[#F86600]/30 p-4 sm:p-5 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#F86600] shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm text-[#1C1917]">
              <p className="font-bold text-[#171717]">
                [OWNER-CONFIRM — placeholder]
              </p>
              <p className="text-[#57534E]">
                This page is a structured placeholder for {siteConfig.contact.companyName}.
                Final policies, statutory disclosures, and legal terms are pending owner
                and legal counsel confirmation prior to launch.
              </p>
            </div>
          </div>

          {extraContent}

          <div className="space-y-4">
            {sections.map((section) => (
              <section
                key={section.heading}
                className="bg-white rounded-2xl border border-[#F1E8DE] p-5 sm:p-6 shadow-2xs space-y-2.5"
              >
                <h2 className="text-base sm:text-lg font-bold text-[#171717]">
                  {section.heading}
                </h2>
                <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-[#57534E]">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </main>

      <WalletModal
        isOpen={walletOpen}
        onClose={() => setWalletOpen(false)}
        currentBalance={walletBalance}
        onRecharge={(added) => setWalletBalance((prev) => prev + added)}
      />

      <Footer />
    </div>
  );
};
