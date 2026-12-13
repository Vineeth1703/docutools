import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { SignPdfClient } from "@/components/tools/SignPdfClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Sign PDF Online Free — Draw or Upload Signature",
  description:
    "Draw your signature or upload a PNG/JPG signature image and place it onto any PDF page locally in your browser.",
  alternates: { canonical: "/sign-pdf" },
  openGraph: {
    title: "Sign PDF Online Free | DocuTools",
    description: "Place a drawn or uploaded visual signature onto PDF pages in your browser.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "Can I draw with a mouse, trackpad, or touchscreen?",
    answer:
      "Yes. The signature canvas uses Pointer Events so it works smoothly across mice, touchscreens, and styluses, or you can upload a transparent PNG signature.",
  },
  {
    question: "Is this a visual signature or a cryptographic digital certificate?",
    answer:
      "DocuTools embeds a clean visual signature image directly onto your PDF page. It does not apply X.509 cryptographic certificates.",
  },
];

export default function SignPdfPage() {
  return (
    <ToolPageShell
      title="Sign PDF"
      description="Draw your signature or upload an existing PNG/JPG signature, choose the target page and placement, and download your signed PDF locally."
      supportedFormats="PDF (.pdf) + PNG/JPG signature"
      fileSizeGuidance="Up to 100 MB per PDF"
      relatedSlugs={["add-watermark", "edit-metadata", "protect-pdf", "merge-pdf"]}
      faqs={FAQS}
    >
      <SignPdfClient />
    </ToolPageShell>
  );
}
