import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { ImageConverterClient } from "@/components/tools/ImageConverterClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "PNG to JPG Converter Online Free",
  description:
    "Convert PNG images to smaller JPG files with adjustable quality and clean white background fill in your browser.",
  alternates: {
    canonical: "/png-to-jpg",
  },
  openGraph: {
    title: "PNG to JPG Converter Online Free | DocuTools",
    description:
      "Convert PNG graphics to compact JPG photos locally with adjustable quality.",
    type: "website",
  },
};

const PNG_TO_JPG_FAQS: FaqItem[] = [
  {
    question: "How does PNG to JPG handle transparent backgrounds?",
    answer:
      "JPG does not support alpha transparency, so DocuTools automatically fills transparent areas with a clean white background before saving.",
  },
  {
    question: "Can I control the JPG compression quality?",
    answer:
      "Yes. Use the quality slider (50% to 95%) to balance smaller file size against visual sharpness.",
  },
  {
    question: "Does conversion run offline in my browser?",
    answer:
      "Yes. Images are decoded and exported via browser Canvas APIs without leaving your device.",
  },
];

export default function PngToJpgPage() {
  return (
    <ToolPageShell
      title="PNG to JPG"
      description="Convert large PNG files into compact JPG photos with customizable quality and clean white backdrop handling for transparent areas."
      supportedFormats="PNG (.png)"
      fileSizeGuidance="Up to 100 MB per image (up to 30 files)"
      relatedSlugs={[
        "jpg-to-png",
        "webp-converter",
        "jpg-to-pdf",
        "pdf-to-jpg",
      ]}
      faqs={PNG_TO_JPG_FAQS}
    >
      <ImageConverterClient
        allowedKinds={["png"]}
        defaultTargetFormat="jpg"
        lockTargetFormat
      />
    </ToolPageShell>
  );
}
