import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { EditMetadataClient } from "@/components/tools/EditMetadataClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Edit PDF Metadata Online Free",
  description:
    "View, update, or clear PDF title, author, subject, keywords, creator, and producer metadata fields locally in your browser.",
  alternates: { canonical: "/edit-metadata" },
  openGraph: {
    title: "Edit PDF Metadata Online Free | DocuTools",
    description: "Inspect and update PDF document properties locally without uploading.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "Can I remove personal author or software metadata from a PDF?",
    answer:
      "Yes. Click 'Clear all metadata fields' and save to strip existing title, author, subject, keywords, creator, and producer tags.",
  },
  {
    question: "Does editing metadata alter page text or layout?",
    answer: "No. Only the PDF Info dictionary properties are updated.",
  },
];

export default function EditMetadataPage() {
  return (
    <ToolPageShell
      title="Edit PDF Metadata"
      description="Inspect and update embedded PDF properties—Title, Author, Subject, Keywords, Creator, and Producer—or clear them for privacy."
      supportedFormats="PDF (.pdf)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={["compress-pdf", "headers-footers", "add-watermark", "protect-pdf"]}
      faqs={FAQS}
    >
      <EditMetadataClient />
    </ToolPageShell>
  );
}
