import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { ReorderPdfPagesClient } from "@/components/tools/ReorderPdfPagesClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Reorder PDF Pages Online Free",
  description:
    "Rearrange PDF pages visually with drag-and-drop or arrow controls directly in your browser without uploads or watermarks.",
  alternates: {
    canonical: "/reorder-pdf-pages",
  },
  openGraph: {
    title: "Reorder PDF Pages Online Free | DocuTools",
    description:
      "Drag and drop PDF page thumbnails to change page order locally in your browser.",
    type: "website",
  },
};

const REORDER_PAGES_FAQS: FaqItem[] = [
  {
    question: "How do I reorder pages on mobile or touch devices?",
    answer:
      "Use the Earlier and Later buttons directly beneath each page card on phones and tablets, or drag cards directly on desktop browsers.",
  },
  {
    question: "Can I quickly reverse the entire page order?",
    answer:
      "Yes. Click 'Reverse order' in the toolbar to flip the sequence from back to front in one click.",
  },
  {
    question: "Does reordering keep original text and links intact?",
    answer:
      "Yes. Pages are copied structurally into the new order via pdf-lib without re-rendering text into images.",
  },
  {
    question: "Are my documents uploaded during reordering?",
    answer:
      "No. Both thumbnail previews and page sequence saving happen completely inside your browser.",
  },
];

export default function ReorderPdfPagesPage() {
  return (
    <ToolPageShell
      title="Reorder PDF Pages"
      description="Rearrange pages in any sequence using drag-and-drop or touch-friendly position buttons, then save your updated PDF locally."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={[
        "delete-pdf-pages",
        "rotate-pdf",
        "merge-pdf",
        "split-pdf",
      ]}
      faqs={REORDER_PAGES_FAQS}
    >
      <ReorderPdfPagesClient />
    </ToolPageShell>
  );
}
