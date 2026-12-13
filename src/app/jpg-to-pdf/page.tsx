import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { ImagesToPdfClient } from "@/components/tools/ImagesToPdfClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "JPG to PDF Converter Online Free",
  description:
    "Convert JPG, JPEG, PNG, and WebP photos to a PDF document with custom page size and orientation in your browser.",
  alternates: {
    canonical: "/jpg-to-pdf",
  },
  openGraph: {
    title: "JPG to PDF Converter Online Free | DocuTools",
    description:
      "Convert JPG photos into a single PDF locally with zero uploads or watermarks.",
    type: "website",
  },
};

const JPG_TO_PDF_FAQS: FaqItem[] = [
  {
    question: "Does JPG to PDF preserve original photo quality?",
    answer:
      "Yes. JPG images are embedded directly into PDF pages via pdf-lib without re-compressing them, and 'Fit to Image Size' matches exact pixel dimensions.",
  },
  {
    question: "Can I mix portrait and landscape photos?",
    answer:
      "Yes. Leave Orientation set to 'Auto (match each image)' so vertical photos get portrait pages and horizontal photos get landscape pages.",
  },
  {
    question: "Can I include PNG or WebP images alongside JPG files?",
    answer:
      "Yes. JPG, JPEG, PNG, and WebP images are all accepted in the same batch.",
  },
  {
    question: "Is there any watermark on the generated PDF?",
    answer:
      "Never. DocuTools exports clean PDF files with zero branding or watermarks.",
  },
];

export default function JpgToPdfPage() {
  return (
    <ToolPageShell
      title="JPG to PDF"
      description="Turn one or more JPG photos (plus PNG or WebP images) into a properly formatted PDF document without uploading anything."
      supportedFormats="JPG, JPEG, PNG, WebP"
      fileSizeGuidance="Up to 100 MB per file (250 MB total)"
      relatedSlugs={[
        "images-to-pdf",
        "pdf-to-jpg",
        "jpg-to-png",
        "compress-pdf",
      ]}
      faqs={JPG_TO_PDF_FAQS}
    >
      <ImagesToPdfClient defaultOutputName="jpg-to-pdf.pdf" />
    </ToolPageShell>
  );
}
