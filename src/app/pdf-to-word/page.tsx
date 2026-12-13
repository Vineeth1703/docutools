import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { PdfToWordClient } from "@/components/tools/PdfToWordClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "PDF to Word (.docx) Converter Online Free",
  description:
    "Convert text-based PDF files into real Microsoft Word (.docx) documents directly in your browser without server uploads.",
  alternates: { canonical: "/pdf-to-word" },
  openGraph: {
    title: "PDF to Word (.docx) Converter Online Free | DocuTools",
    description: "Generate genuine .docx Word files from PDFs locally in your browser.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "Does this generate a real .docx file or just rename .txt?",
    answer:
      "It generates a genuine OpenXML .docx archive using the docx library with structured headings, paragraphs, and page breaks.",
  },
  {
    question: "What are the limitations of browser-side PDF to Word?",
    answer:
      "Complex multi-column layouts, embedded vector drawings, and scanned pages without OCR simplify into text paragraphs. Use OCR PDF first if your PDF is a scan.",
  },
];

export default function PdfToWordPage() {
  return (
    <ToolPageShell
      title="PDF to Word"
      description="Convert readable PDF documents into editable Word (.docx) files locally in your browser without sending files to a server."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={["word-to-pdf", "extract-text", "ocr-pdf", "pdf-to-text"]}
      faqs={FAQS}
    >
      <PdfToWordClient />
    </ToolPageShell>
  );
}
