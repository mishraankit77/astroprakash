import type { Metadata } from "next";
import { LegalPageShell } from "@/components/LegalPageShell";
import { siteConfig } from "@/config/siteConfig";

export const metadata: Metadata = {
  title: "Privacy Policy | AstroPrakash",
  description: "AstroPrakash Privacy Policy placeholder pending owner confirmation.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      subtitle={`[OWNER-CONFIRM — placeholder] Prepared for ${siteConfig.contact.companyName}.`}
      sections={[
        {
          heading: "1. Data Controller & Contact [OWNER-CONFIRM — placeholder]",
          items: [
            `Entity: ${siteConfig.contact.companyName}`,
            `Support contact: ${siteConfig.contact.supportEmail}`,
            `Operating locations: ${siteConfig.brand.locations}`,
            "Registered office address & Grievance Officer details: [OWNER-CONFIRM — placeholder].",
          ],
        },
        {
          heading: "2. Information Scope [OWNER-CONFIRM — placeholder]",
          items: [
            "Account profile details, birth details provided for Kundli/Panchang calculations, and consultation session metadata.",
            "Final list of collected personal data categories and retention schedules: [OWNER-CONFIRM — placeholder].",
          ],
        },
        {
          heading: "3. Data Protection & Confidentiality",
          items: [
            "User details, queries, and astrological charts are encrypted in transit and at rest.",
            "Third-party processor disclosures and consent workflows: [OWNER-CONFIRM — placeholder].",
          ],
        },
        {
          heading: "4. User Rights & Requests [OWNER-CONFIRM — placeholder]",
          items: [
            `Access, correction, and deletion request process via ${siteConfig.contact.supportEmail}: [OWNER-CONFIRM — placeholder].`,
          ],
        },
      ]}
    />
  );
}
