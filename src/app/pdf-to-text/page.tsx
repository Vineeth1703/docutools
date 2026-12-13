import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { ExtractTextClient } from "@/components/tools/ExtractTextClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "PDF to Text Converter Online Free",
  description:
    "Convert text-based PDF files into clean plain text (.txt) documents locally in your browser with zero uploads.",
  alternates: { canonical: "/pdf-to-text" },
  openGraph: {
    title: "PDF to Text Converter Online Free | DocuTools",
    description: "Convert PDF pages into plain .txt files locally in your browser.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "Does PDF to Text preserve line breaks?",
    answer:
      "Yes. DocuTools groups text runs by vertical line position using PDF.js and inserts clear page separators.",
  },
  {
    question: "Can it convert scanned image PDFs?",
    answer:
      "Scanned PDFs have no selectable text layer. For scanned documents, use OCR PDF (/ocr-pdf) instead.",
  },
];

export default function PdfToTextPage() {
  return (
    <ToolPageShell
      title="PDF to Text"
      description="Convert readable PDF files into lightweight plain-text (.txt) documents in seconds without uploading anything."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={["extract-text", "ocr-pdf", "pdf-to-word", "compress-pdf"]}
      faqs={FAQS}
    >
      <ExtractTextClient />
    </ToolPageShell>
  );
}
