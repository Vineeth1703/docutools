import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { HeadersFootersClient } from "@/components/tools/HeadersFootersClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Add PDF Headers & Footers Online Free",
  description:
    "Add left, center, or right headers and footers across PDF pages directly in your browser without server uploads.",
  alternates: { canonical: "/headers-footers" },
  openGraph: {
    title: "Add PDF Headers & Footers Online Free | DocuTools",
    description: "Insert headers and footers on PDF pages locally in your browser.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "Can I use only a header or only a footer?",
    answer:
      "Yes. Fill in whichever left, center, or right slots you need and leave the rest blank.",
  },
  {
    question: "Can I omit headers and footers on the first page?",
    answer: "Yes. Check 'Skip header & footer on page 1' before applying.",
  },
];

export default function HeadersFootersPage() {
  return (
    <ToolPageShell
      title="Headers & Footers"
      description="Add consistent document titles, dates, confidentiality notices, or section labels to the top and bottom of your PDF pages."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={["add-page-numbers", "add-watermark", "edit-metadata", "merge-pdf"]}
      faqs={FAQS}
    >
      <HeadersFootersClient />
    </ToolPageShell>
  );
}
