import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { ExtractTextClient } from "@/components/tools/ExtractTextClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Extract Text from PDF Online Free",
  description:
    "Extract selectable text from PDF documents page by page, copy it instantly, or download a clean .txt file locally in your browser.",
  alternates: { canonical: "/extract-text" },
  openGraph: {
    title: "Extract Text from PDF Online Free | DocuTools",
    description: "Extract plain text from PDF files locally in your browser.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "What if my PDF shows '[No selectable text]'?",
    answer:
      "That means your PDF contains scanned images instead of embedded text. Use our OCR PDF tool (/ocr-pdf) to recognize text from scanned pages.",
  },
  {
    question: "Are extracted documents kept private?",
    answer: "Yes. Text extraction runs inside your browser using PDF.js.",
  },
];

export default function ExtractTextPage() {
  return (
    <ToolPageShell
      title="Extract Text from PDF"
      description="Pull readable text out of PDF pages directly in your browser. Copy the extracted text or save it as a clean .txt file."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={["pdf-to-text", "ocr-pdf", "pdf-to-word", "compare-pdfs"]}
      faqs={FAQS}
    >
      <ExtractTextClient />
    </ToolPageShell>
  );
}
