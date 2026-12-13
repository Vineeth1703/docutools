import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { AddPageNumbersClient } from "@/components/tools/AddPageNumbersClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Add Page Numbers to PDF Online Free",
  description:
    "Insert clean page numbers onto PDF pages with custom corner placement, starting number, and cover-page skip in your browser.",
  alternates: { canonical: "/add-page-numbers" },
  openGraph: {
    title: "Add Page Numbers to PDF Online Free | DocuTools",
    description: "Number PDF pages cleanly without uploads or watermarks.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "Can I skip numbering on the cover page?",
    answer:
      "Yes. Enable 'Skip numbering on page 1' to keep your title page clean while numbering subsequent pages.",
  },
  {
    question: "Which page number formats are supported?",
    answer: "You can choose '1 / N', 'Page 1', or numeric '1' formats.",
  },
];

export default function AddPageNumbersPage() {
  return (
    <ToolPageShell
      title="Add Page Numbers"
      description="Stamp clean, consistent page numbers in your preferred position and format across PDF documents locally."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={["headers-footers", "add-watermark", "merge-pdf", "reorder-pdf-pages"]}
      faqs={FAQS}
    >
      <AddPageNumbersClient />
    </ToolPageShell>
  );
}
