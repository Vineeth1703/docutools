import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { DeletePdfPagesClient } from "@/components/tools/DeletePdfPagesClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Delete PDF Pages Online Free",
  description:
    "Preview PDF page thumbnails, select unwanted pages, and remove them permanently in your browser with zero uploads.",
  alternates: {
    canonical: "/delete-pdf-pages",
  },
  openGraph: {
    title: "Delete PDF Pages Online Free | DocuTools",
    description:
      "Remove unwanted pages from any PDF visually inside your browser without watermarks.",
    type: "website",
  },
};

const DELETE_PAGES_FAQS: FaqItem[] = [
  {
    question: "How do I choose which pages to delete?",
    answer:
      "Upload your PDF, wait for the page thumbnails to appear, and click any pages you want to remove. Marked pages are highlighted in red before saving.",
  },
  {
    question: "Does deleting pages modify my original file on disk?",
    answer:
      "No. DocuTools creates a brand-new PDF download with the remaining pages and leaves your original file untouched.",
  },
  {
    question: "Can I delete all pages from a PDF?",
    answer:
      "A valid PDF requires at least one page, so DocuTools requires keeping at least one page before saving.",
  },
  {
    question: "Are thumbnails and deleted pages kept private?",
    answer:
      "Yes. All page rendering and removal run locally in browser memory, and temporary preview URLs are revoked automatically.",
  },
];

export default function DeletePdfPagesPage() {
  return (
    <ToolPageShell
      title="Delete PDF Pages"
      description="Inspect every page thumbnail, select unwanted pages, and download a clean PDF containing only the pages you want to keep."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={[
        "reorder-pdf-pages",
        "split-pdf",
        "rotate-pdf",
        "compress-pdf",
      ]}
      faqs={DELETE_PAGES_FAQS}
    >
      <DeletePdfPagesClient />
    </ToolPageShell>
  );
}
