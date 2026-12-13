import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { ComparePdfsClient } from "@/components/tools/ComparePdfsClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Compare Two PDFs Online Free",
  description:
    "Compare two PDF versions page by page in your browser to highlight added, removed, or modified text lines privately.",
  alternates: { canonical: "/compare-pdfs" },
  openGraph: {
    title: "Compare Two PDFs Online Free | DocuTools",
    description: "Compare text differences between two PDF documents locally.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "What does Compare PDFs compare?",
    answer:
      "It extracts selectable text from every page of both PDFs and highlights lines that appear only in the first document or only in the second document.",
  },
  {
    question: "Are confidential contracts uploaded when comparing?",
    answer: "No. Both documents are parsed locally in browser memory via PDF.js.",
  },
];

export default function ComparePdfsPage() {
  return (
    <ToolPageShell
      title="Compare PDFs"
      description="Upload two PDF documents to compare page counts and text changes side by side directly in your browser."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="2 PDFs, up to 100 MB each"
      relatedSlugs={["extract-text", "merge-pdf", "split-pdf", "edit-metadata"]}
      faqs={FAQS}
    >
      <ComparePdfsClient />
    </ToolPageShell>
  );
}
