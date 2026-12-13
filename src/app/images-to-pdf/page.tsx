import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { ImagesToPdfClient } from "@/components/tools/ImagesToPdfClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Images to PDF Online Free",
  description:
    "Combine JPG, JPEG, PNG, and WebP images into a single PDF with custom page size, orientation, margins, and image order.",
  alternates: {
    canonical: "/images-to-pdf",
  },
  openGraph: {
    title: "Images to PDF Online Free | DocuTools",
    description:
      "Turn JPG, PNG, and WebP photos into a clean multi-page PDF locally in your browser.",
    type: "website",
  },
};

const IMAGES_TO_PDF_FAQS: FaqItem[] = [
  {
    question: "Which image formats are supported?",
    answer:
      "You can combine JPG, JPEG, PNG, and WebP images into one PDF. JPG and PNG files embed natively; WebP images are converted safely via Canvas before embedding.",
  },
  {
    question: "Can I reorder images before creating the PDF?",
    answer:
      "Yes. Drag image rows or use the Up and Down buttons in the file list to set the exact page order.",
  },
  {
    question: "What does 'Auto' orientation do?",
    answer:
      "Auto orientation automatically chooses portrait for tall photos and landscape for wide images so each photo fits naturally.",
  },
  {
    question: "Are my photos uploaded to a server?",
    answer:
      "No. Everything runs in browser memory using pdf-lib and Canvas without transmitting your images.",
  },
];

export default function ImagesToPdfPage() {
  return (
    <ToolPageShell
      title="Images to PDF"
      description="Combine JPG, PNG, and WebP images into a clean, multi-page PDF. Customize page size, orientation, margins, and image order right in your browser."
      supportedFormats="JPG, JPEG, PNG, WebP"
      fileSizeGuidance="Up to 100 MB per image (250 MB total)"
      relatedSlugs={[
        "jpg-to-pdf",
        "pdf-to-jpg",
        "pdf-to-images",
        "merge-pdf",
      ]}
      faqs={IMAGES_TO_PDF_FAQS}
    >
      <ImagesToPdfClient defaultOutputName="images-bundle.pdf" />
    </ToolPageShell>
  );
}
