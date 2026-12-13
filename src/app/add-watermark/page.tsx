import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { AddWatermarkClient } from "@/components/tools/AddWatermarkClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Add Watermark to PDF Online Free",
  description:
    "Stamp custom text watermarks across every page of your PDF with opacity, rotation, size, and color control locally in your browser.",
  alternates: { canonical: "/add-watermark" },
  openGraph: {
    title: "Add Watermark to PDF Online Free | DocuTools",
    description: "Add customizable text watermarks to PDF documents in your browser.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "Can I adjust watermark transparency and angle?",
    answer:
      "Yes. Choose opacity from 10% to 80%, font size, position (center, top, or bottom), color, and 45°/0°/-45° angle.",
  },
  {
    question: "Does Add Watermark keep my PDF private?",
    answer: "Yes. Watermarking runs locally in browser memory with pdf-lib.",
  },
];

export default function AddWatermarkPage() {
  return (
    <ToolPageShell
      title="Add Watermark"
      description="Stamp a custom text watermark across every PDF page with full control over opacity, rotation angle, size, and placement."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={["add-page-numbers", "headers-footers", "sign-pdf", "protect-pdf"]}
      faqs={FAQS}
    >
      <AddWatermarkClient />
    </ToolPageShell>
  );
}
