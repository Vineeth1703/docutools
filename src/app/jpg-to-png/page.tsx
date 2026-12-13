import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { ImageConverterClient } from "@/components/tools/ImageConverterClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "JPG to PNG Converter Online Free",
  description:
    "Convert JPG and JPEG photos to lossless PNG images directly in your browser using the HTML Canvas API.",
  alternates: {
    canonical: "/jpg-to-png",
  },
  openGraph: {
    title: "JPG to PNG Converter Online Free | DocuTools",
    description:
      "Convert JPG photos to PNG locally in your browser with batch ZIP download support.",
    type: "website",
  },
};

const JPG_TO_PNG_FAQS: FaqItem[] = [
  {
    question: "Why convert a JPG file to PNG?",
    answer:
      "PNG uses lossless compression, preventing extra artifacts when you plan to edit, annotate, or layer the image later.",
  },
  {
    question: "Can I convert multiple JPG files at once?",
    answer:
      "Yes. Upload up to 30 JPG images in one batch and download them individually or as a single ZIP archive.",
  },
  {
    question: "Are my images uploaded to a server?",
    answer:
      "No. Image decoding and PNG encoding happen locally inside your browser via Canvas.",
  },
];

export default function JpgToPngPage() {
  return (
    <ToolPageShell
      title="JPG to PNG"
      description="Convert JPG and JPEG images into lossless PNG files locally in your browser with zero uploads."
      supportedFormats="JPG, JPEG"
      fileSizeGuidance="Up to 100 MB per image (up to 30 files)"
      relatedSlugs={[
        "png-to-jpg",
        "webp-converter",
        "images-to-pdf",
        "pdf-to-images",
      ]}
      faqs={JPG_TO_PNG_FAQS}
    >
      <ImageConverterClient
        allowedKinds={["jpg"]}
        defaultTargetFormat="png"
        lockTargetFormat
      />
    </ToolPageShell>
  );
}
