import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { OcrPdfClient } from "@/components/tools/OcrPdfClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "OCR PDF Online Free — Browser Text Recognition",
  description:
    "Recognize text inside scanned PDF pages using Tesseract.js OCR right in your browser without uploading private scans.",
  alternates: { canonical: "/ocr-pdf" },
  openGraph: {
    title: "OCR PDF Online Free | DocuTools",
    description: "Run browser-based Tesseract OCR on scanned PDFs privately.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "How does browser OCR work without uploading my scanned PDF?",
    answer:
      "DocuTools renders each page locally with PDF.js and runs Tesseract.js WebAssembly OCR inside your browser. Only the language model file is fetched on first use.",
  },
  {
    question: "Why does the first page take a few seconds to start?",
    answer:
      "Tesseract.js downloads and initializes the selected language traineddata model once, then caches it in your browser.",
  },
];

export default function OcrPdfPage() {
  return (
    <ToolPageShell
      title="OCR PDF"
      description="Extract readable text from scanned, image-only PDFs using Tesseract.js directly inside your browser."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file (recommended under 20 pages for browser speed)"
      relatedSlugs={["extract-text", "pdf-to-text", "pdf-to-word", "compress-pdf"]}
      faqs={FAQS}
    >
      <OcrPdfClient />
    </ToolPageShell>
  );
}
