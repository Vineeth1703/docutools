import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { UnlockPdfClient } from "@/components/tools/UnlockPdfClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Unlock Authorized PDF Online Free",
  description:
    "Remove password protection from an authorized PDF you own by entering its password locally in your browser.",
  alternates: { canonical: "/unlock-pdf" },
  openGraph: {
    title: "Unlock Authorized PDF Online Free | DocuTools",
    description: "Decrypt authorized password-protected PDFs locally in your browser.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "Can Unlock PDF crack an unknown password?",
    answer:
      "No. DocuTools only unlocks PDFs when you supply the valid authorized password.",
  },
  {
    question: "Are my password and PDF sent to a server?",
    answer:
      "Never. Your password is passed directly to PDF.js inside your browser and never leaves your device.",
  },
];

export default function UnlockPdfPage() {
  return (
    <ToolPageShell
      title="Unlock PDF"
      description="Remove password protection from an authorized PDF you already have the password for—processed strictly in your browser."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={["protect-pdf", "merge-pdf", "split-pdf", "edit-metadata"]}
      faqs={FAQS}
    >
      <UnlockPdfClient />
    </ToolPageShell>
  );
}
