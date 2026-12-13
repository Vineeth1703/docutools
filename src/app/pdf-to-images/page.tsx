import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { PdfToImagesClient } from "@/components/tools/PdfToImagesClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "PDF to Images (JPG or PNG) Online Free",
  description:
    "Export PDF pages as lossless PNG or compact JPG images at custom resolution scales directly in your browser.",
  alternates: {
    canonical: "/pdf-to-images",
  },
  openGraph: {
    title: "PDF to Images (JPG or PNG) Online Free | DocuTools",
    description:
      "Convert PDF pages to PNG or JPG images locally with bulk ZIP download support.",
    type: "website",
  },
};

const PDF_TO_IMAGES_FAQS: FaqItem[] = [
  {
    question: "Should I export as PNG or JPG?",
    answer:
      "Choose PNG for sharp diagrams, screenshots, and crisp text without compression artifacts. Choose JPG for smaller file sizes on photo-heavy pages.",
  },
  {
    question: "What resolution scale should I pick?",
    answer:
      "2x works great for most slides, reports, and social sharing. Use 3x when you need extra sharpness for printing or zooming in.",
  },
  {
    question: "Can I download all images together?",
    answer:
      "Yes. Multi-page PDFs automatically include a single-click 'Download All (.zip)' option.",
  },
  {
    question: "Are my files kept private?",
    answer:
      "Yes. Pages are rendered in browser memory and temporary image URLs are cleaned up when you reset or leave.",
  },
];

export default function PdfToImagesPage() {
  return (
    <ToolPageShell
      title="PDF to Images"
      description="Export every page of a PDF into high-resolution JPG or lossless PNG images, and save them individually or bundled in a ZIP file."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={[
        "pdf-to-jpg",
        "images-to-pdf",
        "png-to-jpg",
        "split-pdf",
      ]}
      faqs={PDF_TO_IMAGES_FAQS}
    >
      <PdfToImagesClient defaultFormat="png" />
    </ToolPageShell>
  );
}
