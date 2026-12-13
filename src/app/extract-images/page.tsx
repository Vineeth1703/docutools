import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { ExtractImagesClient } from "@/components/tools/ExtractImagesClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Extract Images from PDF Online Free",
  description:
    "Inspect and extract embedded raster images stored inside PDF documents as PNG files or a ZIP bundle locally in your browser.",
  alternates: { canonical: "/extract-images" },
  openGraph: {
    title: "Extract Images from PDF Online Free | DocuTools",
    description: "Extract embedded images from PDF files locally without uploading.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "What is the difference between Extract Images and PDF to Images?",
    answer:
      "Extract Images pulls individual photos/bitmaps embedded inside the PDF, whereas PDF to Images renders entire pages (text + graphics + photos) as page snapshots.",
  },
  {
    question: "Why might a PDF report 0 embedded images?",
    answer:
      "Some PDFs contain only vector text, shapes, or charts rather than raster bitmap images.",
  },
];

export default function ExtractImagesPage() {
  return (
    <ToolPageShell
      title="Extract Images from PDF"
      description="Scan a PDF for embedded bitmap images and save them individually as PNG files or together in a ZIP archive."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={["pdf-to-images", "pdf-to-jpg", "images-to-pdf", "compress-pdf"]}
      faqs={FAQS}
    >
      <ExtractImagesClient />
    </ToolPageShell>
  );
}
