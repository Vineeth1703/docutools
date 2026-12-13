import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { SplitPdfClient } from "@/components/tools/SplitPdfClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Split PDF Online Free",
  description:
    "Extract selected pages or split a PDF into separate documents by page range directly in your browser. Private, fast, and watermark-free.",
  alternates: {
    canonical: "/split-pdf",
  },
  openGraph: {
    title: "Split PDF Online Free | DocuTools",
    description:
      "Split a PDF into individual pages or custom page ranges locally in your browser without server uploads.",
    type: "website",
  },
};

const SPLIT_PDF_FAQS: FaqItem[] = [
  {
    question: "How do I enter page ranges?",
    answer:
      "Use commas to separate single pages or ranges—for example, 1-3, 5, 8-10. In 'Extract to 1 PDF' mode those pages combine into one document; in 'Split by Ranges' mode each item becomes a separate PDF.",
  },
  {
    question: "How can I download many split pages at once?",
    answer:
      "Whenever Split PDF generates more than one file, a 'Download All (.zip)' button appears alongside individual file download buttons.",
  },
  {
    question: "Are my PDFs sent to a backend server?",
    answer:
      "No. Page counting, splitting, and ZIP packaging all run inside your browser without uploading your file.",
  },
  {
    question: "What if I enter a page number larger than my PDF?",
    answer:
      "DocuTools validates every range against your document's actual page count and highlights out-of-bounds or reversed ranges before processing.",
  },
];

export default function SplitPdfPage() {
  return (
    <ToolPageShell
      title="Split PDF"
      description="Extract specific pages into a single PDF, split custom page ranges into separate files, or burst every page into its own document."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={[
        "merge-pdf",
        "rotate-pdf",
        "delete-pdf-pages",
        "extract-text",
      ]}
      faqs={SPLIT_PDF_FAQS}
    >
      <SplitPdfClient />
    </ToolPageShell>
  );
}
