import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { RotatePdfClient } from "@/components/tools/RotatePdfClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Rotate PDF Pages Online Free",
  description:
    "Rotate individual PDF pages or an entire document by 90°, 180°, or 270° with live page previews right in your browser.",
  alternates: {
    canonical: "/rotate-pdf",
  },
  openGraph: {
    title: "Rotate PDF Pages Online Free | DocuTools",
    description:
      "Preview PDF page thumbnails, rotate selected or all pages, and save a corrected PDF locally with zero uploads.",
    type: "website",
  },
};

const ROTATE_PDF_FAQS: FaqItem[] = [
  {
    question: "Can I rotate only a few pages instead of the whole PDF?",
    answer:
      "Yes. Check specific pages or use the individual -90° / +90° buttons under any page card, or select multiple pages and use the toolbar controls.",
  },
  {
    question: "Does rotating a PDF reduce text or image sharpness?",
    answer:
      "No. Rotation updates each page's PDF orientation flag directly via pdf-lib without re-rasterizing text or images.",
  },
  {
    question: "How does the live preview work privately?",
    answer:
      "Page thumbnails are rendered locally in your browser using PDF.js and rotated immediately on screen before saving.",
  },
  {
    question: "What if a page was already rotated previously?",
    answer:
      "DocuTools reads each page's existing PDF rotation angle and adds your chosen angle cleanly modulo 360 degrees.",
  },
];

export default function RotatePdfPage() {
  return (
    <ToolPageShell
      title="Rotate PDF"
      description="Fix sideways or upside-down pages across your PDF. Select individual pages or rotate the entire document while previewing changes live."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={[
        "merge-pdf",
        "split-pdf",
        "delete-pdf-pages",
        "reorder-pdf-pages",
      ]}
      faqs={ROTATE_PDF_FAQS}
    >
      <RotatePdfClient />
    </ToolPageShell>
  );
}
