import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { HtmlToPdfClient } from "@/components/tools/HtmlToPdfClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "HTML to PDF Converter Online Free",
  description:
    "Convert HTML code or .html files into clean, paginated PDF documents locally in your browser with automatic script sanitization.",
  alternates: { canonical: "/html-to-pdf" },
  openGraph: {
    title: "HTML to PDF Converter Online Free | DocuTools",
    description: "Turn HTML documents into clean PDFs right in your browser.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "Is pasted HTML safe to convert?",
    answer:
      "Yes. DocuTools parses HTML with DOMParser and strips all <script>, <style>, and <noscript> tags before extracting headings, paragraphs, and lists.",
  },
  {
    question: "Does HTML to PDF execute remote stylesheets or external images?",
    answer:
      "No. To protect privacy and stay 100% local, HTML to PDF converts structured document content directly into clean typography without external network requests.",
  },
];

export default function HtmlToPdfPage() {
  return (
    <ToolPageShell
      title="HTML to PDF"
      description="Paste HTML markup or load an .html file to convert structured headings, paragraphs, and lists into a clean PDF locally."
      supportedFormats="HTML (.html, .htm) or raw HTML"
      fileSizeGuidance="Runs locally in browser memory"
      relatedSlugs={["word-to-pdf", "pdf-to-text", "extract-text", "merge-pdf"]}
      faqs={FAQS}
    >
      <HtmlToPdfClient />
    </ToolPageShell>
  );
}
