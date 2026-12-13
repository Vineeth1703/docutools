import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { OfficeToPdfClient } from "@/components/tools/OfficeToPdfClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Word to PDF Converter Online Free",
  description:
    "Convert Word (.docx) documents into clean, paginated PDF files directly in your browser using Mammoth and pdf-lib.",
  alternates: { canonical: "/word-to-pdf" },
  openGraph: {
    title: "Word to PDF Converter Online Free | DocuTools",
    description: "Convert .docx documents to PDF locally in your browser.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "Which Word formats are supported in browser mode?",
    answer:
      "Modern .docx files are parsed locally using Mammoth. Legacy binary .doc files require desktop Microsoft Word or server-side LibreOffice conversion.",
  },
  {
    question: "Are complex tables and custom fonts preserved?",
    answer:
      "Browser conversion focuses on clean, readable text and pagination. Exact desktop print fidelity for complex layouts requires server-side rendering.",
  },
];

export default function WordToPdfPage() {
  return (
    <ToolPageShell
      title="Word to PDF"
      description="Convert modern Word (.docx) documents into clean, share-ready PDF pages directly inside your browser."
      supportedFormats="Word (.docx)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={["pdf-to-word", "excel-to-pdf", "powerpoint-to-pdf", "merge-pdf"]}
      faqs={FAQS}
    >
      <OfficeToPdfClient
        kind="word"
        accept=".docx,.doc"
        formatsLabel=".docx (modern Word)"
        limitationNote="Uses Mammoth to extract text from .docx files into clean paginated PDF pages locally. Complex Word tables, embedded charts, and legacy binary .doc files are outside browser-only layout limits."
      />
    </ToolPageShell>
  );
}
