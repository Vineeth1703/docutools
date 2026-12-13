import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { PdfToImagesClient } from "@/components/tools/PdfToImagesClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "PDF to JPG Converter Online Free",
  description:
    "Convert every PDF page into crisp JPG images directly in your browser. Download individual pages or all images in a ZIP archive.",
  alternates: {
    canonical: "/pdf-to-jpg",
  },
  openGraph: {
    title: "PDF to JPG Converter Online Free | DocuTools",
    description:
      "Render PDF pages to high-resolution JPG images locally with zero uploads or watermarks.",
    type: "website",
  },
};

const PDF_TO_JPG_FAQS: FaqItem[] = [
  {
    question: "How sharp are the exported JPG images?",
    answer:
      "You can select 1x, 2x (recommended), or 3x resolution scale plus custom JPG quality before converting.",
  },
  {
    question: "How do I download all pages of a multi-page PDF?",
    answer:
      "When your PDF has more than one page, DocuTools generates a 'Download All (.zip)' button alongside individual Save buttons for each page.",
  },
  {
    question: "Does PDF to JPG work with transparent PDFs?",
    answer:
      "Yes. Pages are rendered onto a clean white canvas background so text and vector shapes never turn dark when saved as JPG.",
  },
  {
    question: "Are my PDFs uploaded for rendering?",
    answer:
      "No. All page rendering runs locally in your browser via PDF.js and HTML Canvas.",
  },
];

export default function PdfToJpgPage() {
  return (
    <ToolPageShell
      title="PDF to JPG"
      description="Render each PDF page into a crisp JPG image right in your browser. Preview every exported page and download individually or as a ZIP bundle."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={[
        "pdf-to-images",
        "jpg-to-pdf",
        "compress-pdf",
        "split-pdf",
      ]}
      faqs={PDF_TO_JPG_FAQS}
    >
      <PdfToImagesClient defaultFormat="jpg" lockFormat />
    </ToolPageShell>
  );
}
