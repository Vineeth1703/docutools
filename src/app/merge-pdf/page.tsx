import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { MergePdfClient } from "@/components/tools/MergePdfClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Merge PDF Online Free",
  description:
    "Combine multiple PDF files into one document in your preferred order directly in your browser. Free, fast, private, and watermark-free.",
  alternates: {
    canonical: "/merge-pdf",
  },
  openGraph: {
    title: "Merge PDF Online Free | DocuTools",
    description:
      "Upload, reorder, and merge multiple PDF files locally in your browser with no file uploads or watermarks.",
    type: "website",
  },
};

const MERGE_PDF_FAQS: FaqItem[] = [
  {
    question: "How do I change the order of PDFs before merging?",
    answer:
      "After adding your PDFs, drag rows up or down on desktop, or tap the Up and Down arrow buttons on each file card to set the exact sequence.",
  },
  {
    question: "Are my PDFs uploaded to a server when merging?",
    answer:
      "No. Merge PDF runs completely inside your browser using pdf-lib. Your documents stay in local memory and are never transmitted to an external server.",
  },
  {
    question: "What happens if one of my PDFs is password-protected?",
    answer:
      "Encrypted PDFs cannot be merged directly without authorization. DocuTools detects protected files and shows which file needs to be unlocked first.",
  },
  {
    question: "Will merging add watermarks or reduce page quality?",
    answer:
      "No. Pages are copied directly from your source PDFs without adding watermarks or re-compressing vector text and images.",
  },
];

export default function MergePdfPage() {
  return (
    <ToolPageShell
      title="Merge PDF"
      description="Combine multiple PDF documents into a single file in seconds. Reorder documents by dragging or using the arrow controls, then download immediately."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file (250 MB total)"
      relatedSlugs={[
        "split-pdf",
        "compress-pdf",
        "rotate-pdf",
        "reorder-pdf-pages",
      ]}
      faqs={MERGE_PDF_FAQS}
    >
      <MergePdfClient />
    </ToolPageShell>
  );
}
