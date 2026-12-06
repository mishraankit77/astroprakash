import type { Metadata } from "next";
import { LegalPageShell } from "@/components/LegalPageShell";
import { siteConfig } from "@/config/siteConfig";

export const metadata: Metadata = {
  title: "Terms of Use | AstroPrakash",
  description: "AstroPrakash Terms of Use placeholder pending owner confirmation.",
};

export default function TermsPage() {
  return (
    <LegalPageShell
      title="Terms of Use"
      subtitle={`[OWNER-CONFIRM — placeholder] Prepared for ${siteConfig.contact.companyName}.`}
      sections={[
        {
          heading: "1. Platform Operator [OWNER-CONFIRM — placeholder]",
          items: [
            `Operator: ${siteConfig.contact.companyName} (${siteConfig.contact.copyrightYear}).`,
            `Contact email: ${siteConfig.contact.supportEmail}.`,
            "Eligibility age and jurisdictional terms: [OWNER-CONFIRM — placeholder].",
          ],
        },
        {
          heading: "2. Nature of Consultations & Prakash AI",
          items: [
            "Astrological consultations and Prakash AI responses are provided for personal spiritual reflection and discernment.",
            "Scope of service disclaimer and user responsibility clauses: [OWNER-CONFIRM — placeholder].",
          ],
        },
        {
          heading: "3. Wallet & Consultation Pricing [OWNER-CONFIRM — placeholder]",
          items: [
            `Current placeholder introductory offer: First chat up to ${siteConfig.prices.freeChatMinutes} minutes free.`,
            `Current placeholder starting rates: Chat from ${siteConfig.prices.chatPerMin}/min, Call from ${siteConfig.prices.callPerMin}/min.`,
            "Final billing, tax/GST, and payment gateway terms: [OWNER-CONFIRM — placeholder].",
          ],
        },
        {
          heading: "4. Governing Law & Disputes [OWNER-CONFIRM — placeholder]",
          items: [
            "Applicable governing law, arbitration, and dispute jurisdiction: [OWNER-CONFIRM — placeholder].",
          ],
        },
      ]}
    />
  );
}
