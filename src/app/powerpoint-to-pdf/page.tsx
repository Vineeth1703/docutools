import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { OfficeToPdfClient } from "@/components/tools/OfficeToPdfClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "PowerPoint to PDF Converter Online Free",
  description:
    "Convert PowerPoint (.pptx) presentation slide text into landscape PDF slides directly in your browser without server uploads.",
  alternates: { canonical: "/powerpoint-to-pdf" },
  openGraph: {
    title: "PowerPoint to PDF Converter Online Free | DocuTools",
    description: "Extract .pptx slide outlines into a landscape PDF locally.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "How does browser PowerPoint to PDF work?",
    answer:
      "DocuTools reads each slide XML inside your .pptx file locally and generates one landscape PDF page per slide with its headings and bullet text.",
  },
  {
    question: "Are slide themes, SmartArt, and animations preserved?",
    answer:
      "Browser mode preserves slide text order cleanly; exact graphic slide themes and SmartArt require server-side LibreOffice or desktop PowerPoint export.",
  },
];

export default function PowerpointToPdfPage() {
  return (
    <ToolPageShell
      title="PowerPoint to PDF"
      description="Convert PowerPoint (.pptx) slide decks into clean, portable landscape PDF handouts locally in your browser."
      supportedFormats="PowerPoint (.pptx)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={["word-to-pdf", "excel-to-pdf", "pdf-to-images", "merge-pdf"]}
      faqs={FAQS}
    >
      <OfficeToPdfClient
        kind="powerpoint"
        accept=".pptx,.ppt"
        formatsLabel=".pptx (modern PowerPoint)"
        limitationNote="Extracts .pptx slide headings and text locally into one landscape PDF page per slide. Custom graphic themes, SmartArt, and legacy .ppt binaries require desktop or server rendering."
      />
    </ToolPageShell>
  );
}
