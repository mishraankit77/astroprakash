import type { Metadata } from "next";
import { LegalPageShell } from "@/components/LegalPageShell";
import { siteConfig } from "@/config/siteConfig";

export const metadata: Metadata = {
  title: "Refund Policy | AstroPrakash",
  description: "AstroPrakash Refund Policy placeholder pending owner confirmation.",
};

export default function RefundPolicyPage() {
  return (
    <LegalPageShell
      title="Refund Policy"
      subtitle={`[OWNER-CONFIRM — placeholder] Wallet & consultation refund guidelines for ${siteConfig.contact.companyName}.`}
      sections={[
        {
          heading: "1. Wallet Balance & Consultation Refunds [OWNER-CONFIRM — placeholder]",
          items: [
            "Placeholder policy summary: Unused wallet balance refunded if a consultation is unsatisfactory — exact eligibility rules pending owner confirmation.",
            `Placeholder introductory offer: First chat up to ${siteConfig.prices.freeChatMinutes} minutes free; chat from ${siteConfig.prices.chatPerMin}/min; call from ${siteConfig.prices.callPerMin}/min.`,
          ],
        },
        {
          heading: "2. Request Window & Processing Timeline [OWNER-CONFIRM — placeholder]",
          items: [
            "Claim submission window, review SLA, and bank/UPI vs. wallet credit timeline: [OWNER-CONFIRM — placeholder].",
            `Support channel: ${siteConfig.contact.supportEmail} or ${siteConfig.contact.tollFree}.`,
          ],
        },
        {
          heading: "3. AstroMall Orders & Pooja Bookings [OWNER-CONFIRM — placeholder]",
          items: [
            "Cancellation, return window, and damaged-item replacement terms for physical AstroMall items and scheduled pooja services: [OWNER-CONFIRM — placeholder].",
          ],
        },
      ]}
    />
  );
}
