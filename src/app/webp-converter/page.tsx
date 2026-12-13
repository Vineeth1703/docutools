import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { ImageConverterClient } from "@/components/tools/ImageConverterClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "WebP Image Converter Online Free",
  description:
    "Convert WebP, JPG, and PNG images between modern WebP, PNG, and JPG formats right in your browser.",
  alternates: {
    canonical: "/webp-converter",
  },
  openGraph: {
    title: "WebP Image Converter Online Free | DocuTools",
    description:
      "Convert images to or from WebP locally in your browser with batch ZIP downloads.",
    type: "website",
  },
};

const WEBP_CONVERTER_FAQS: FaqItem[] = [
  {
    question: "Can I convert both to WebP and from WebP?",
    answer:
      "Yes. Upload WebP, JPG, or PNG images and choose PNG, JPG, or WebP as your target output format.",
  },
  {
    question: "Why convert images to WebP?",
    answer:
      "WebP delivers significantly smaller web image sizes than PNG or JPG while preserving crisp visuals for websites and apps.",
  },
  {
    question: "Are my images uploaded anywhere?",
    answer:
      "No. All format conversions run locally in your browser using HTML Canvas.",
  },
];

export default function WebpConverterPage() {
  return (
    <ToolPageShell
      title="WebP Converter"
      description="Convert WebP images to JPG or PNG for wider compatibility, or compress JPG and PNG photos into modern WebP format locally."
      supportedFormats="WebP, JPG, JPEG, PNG"
      fileSizeGuidance="Up to 100 MB per image (up to 30 files)"
      relatedSlugs={[
        "jpg-to-png",
        "png-to-jpg",
        "images-to-pdf",
        "pdf-to-images",
      ]}
      faqs={WEBP_CONVERTER_FAQS}
    >
      <ImageConverterClient
        allowedKinds={["webp", "jpg", "png"]}
        defaultTargetFormat="webp"
      />
    </ToolPageShell>
  );
}
