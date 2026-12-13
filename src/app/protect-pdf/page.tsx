import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { ProtectPdfClient } from "@/components/tools/ProtectPdfClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Protect PDF with Password — Security Architecture",
  description:
    "Learn how DocuTools handles real AES-256 PDF password encryption honestly without fake client-side workarounds.",
  alternates: { canonical: "/protect-pdf" },
  openGraph: {
    title: "Protect PDF | DocuTools",
    description: "Transparent PDF password protection status and available security tools.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "Why isn't browser password encryption active yet?",
    answer:
      "The standard pdf-lib browser library does not support writing AES-256 or RC4 encrypted PDF trailers. Rather than outputting an insecure or unencrypted file, true encryption will run through a dedicated qpdf security worker.",
  },
  {
    question: "Which privacy tools can I use right now?",
    answer:
      "You can stamp watermarks (/add-watermark), strip author metadata (/edit-metadata), or unlock authorized PDFs (/unlock-pdf) locally today.",
  },
];

export default function ProtectPdfPage() {
  return (
    <ToolPageShell
      title="Protect PDF"
      description="True AES-256 PDF encryption requires a dedicated cryptographic engine and will never be faked with an unencrypted download."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Planned for isolated security worker milestone"
      privacyNote="Transparent security disclosure: no fake password protection."
      relatedSlugs={["unlock-pdf", "add-watermark", "edit-metadata", "sign-pdf"]}
      faqs={FAQS}
    >
      <ProtectPdfClient />
    </ToolPageShell>
  );
}
