import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";
import { siteConfig } from "@/config/siteConfig";
import { Mail, Phone, MapPin } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact & Support | AstroPrakash",
  description: "Contact AstroPrakash customer support.",
};

export default function SupportPage() {
  return (
    <LegalPageShell
      title="Contact & Support"
      subtitle={`Support channels for ${siteConfig.contact.companyName}.`}
      extraContent={
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-[#F1E8DE] p-5 space-y-2 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-[#FEE9D5] text-[#F86600] flex items-center justify-center">
                <Mail className="w-5 h-5" />
              </div>
              <h2 className="text-sm font-bold text-[#171717]">Email Support</h2>
              <p className="text-xs text-[#57534E] break-all">
                {siteConfig.contact.supportEmail}
              </p>
              <p className="text-[11px] text-[#78716C]">
                [OWNER-CONFIRM — placeholder]
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#F1E8DE] p-5 space-y-2 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-[#FEE9D5] text-[#F86600] flex items-center justify-center">
                <Phone className="w-5 h-5" />
              </div>
              <h2 className="text-sm font-bold text-[#171717]">Toll-Free Helpline</h2>
              <p className="text-xs text-[#57534E]">{siteConfig.contact.tollFree}</p>
              <p className="text-[11px] text-[#78716C]">
                [OWNER-CONFIRM — placeholder]
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#F1E8DE] p-5 space-y-2 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-[#FEE9D5] text-[#F86600] flex items-center justify-center">
                <MapPin className="w-5 h-5" />
              </div>
              <h2 className="text-sm font-bold text-[#171717]">Locations</h2>
              <p className="text-xs text-[#57534E]">{siteConfig.brand.locations}</p>
              <p className="text-[11px] text-[#78716C]">
                [OWNER-CONFIRM — placeholder]
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/privacy-policy"
              className="px-4 py-2 rounded-full bg-white border border-[#F1E8DE] hover:border-[#F86600] text-xs font-bold text-[#171717] transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="px-4 py-2 rounded-full bg-white border border-[#F1E8DE] hover:border-[#F86600] text-xs font-bold text-[#171717] transition-colors"
            >
              Terms of Use
            </Link>
            <Link
              href="/refund-policy"
              className="px-4 py-2 rounded-full bg-white border border-[#F1E8DE] hover:border-[#F86600] text-xs font-bold text-[#171717] transition-colors"
            >
              Refund Policy
            </Link>
          </div>
        </div>
      }
      sections={[
        {
          heading: "Support Hours & Escalation [OWNER-CONFIRM — placeholder]",
          items: [
            "Operating hours, response SLA, and grievance officer escalation contact: [OWNER-CONFIRM — placeholder].",
            `Entity: ${siteConfig.contact.companyName}.`,
          ],
        },
        {
          heading: "Policy Links",
          items: [
            "Review Privacy Policy, Terms of Use, and Refund Policy placeholders linked below.",
          ],
        },
      ]}
    />
  );
}
