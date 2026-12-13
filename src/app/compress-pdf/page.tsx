import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { CompressPdfClient } from "@/components/tools/CompressPdfClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Compress PDF Online Free",
  description:
    "Optimize PDF objects and compress image-heavy scans in your browser with honest before-and-after file size comparison.",
  alternates: {
    canonical: "/compress-pdf",
  },
  openGraph: {
    title: "Compress PDF Online Free | DocuTools",
    description:
      "Reduce PDF file size locally with lossless object-stream optimization or balanced scan compression.",
    type: "website",
  },
};

const COMPRESS_PDF_FAQS: FaqItem[] = [
  {
    question: "What is the difference between Lossless and Balanced compression?",
    answer:
      "Lossless mode rebuilds PDF object streams and cleans unused data while keeping vector text sharp and selectable. Balanced and Strong modes re-encode pages as compressed JPEGs, which shrinks scanned PDFs significantly but turns text into images.",
  },
  {
    question: "Why didn't my already-small PDF shrink?",
    answer:
      "If a PDF already uses compressed streams and contains little or no large image data, further lossless reduction may not be possible. DocuTools always reports the exact original and output sizes honestly.",
  },
  {
    question: "Does Compress PDF upload my file anywhere?",
    answer:
      "No. Both pdf-lib structural optimization and PDF.js canvas re-encoding run entirely inside your browser.",
  },
  {
    question: "Can I compress a password-protected PDF?",
    answer:
      "Locked PDFs must be unlocked first before DocuTools can optimize or re-encode their pages.",
  },
];

export default function CompressPdfPage() {
  return (
    <ToolPageShell
      title="Compress PDF"
      description="Shrink oversized PDFs locally in your browser. Choose lossless optimization for text documents or image-based compression for large scans."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={[
        "merge-pdf",
        "split-pdf",
        "delete-pdf-pages",
        "pdf-to-jpg",
      ]}
      faqs={COMPRESS_PDF_FAQS}
    >
      <CompressPdfClient />
    </ToolPageShell>
  );
}
