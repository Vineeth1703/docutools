import type { Metadata } from "next";
import { ToolPageShell } from "@/components/ToolPageShell";
import { OfficeToPdfClient } from "@/components/tools/OfficeToPdfClient";
import type { FaqItem } from "@/types/tool";

export const metadata: Metadata = {
  title: "Excel to PDF Converter Online Free",
  description:
    "Convert Excel (.xlsx) and CSV spreadsheets into landscape PDF documents locally in your browser with zero uploads.",
  alternates: { canonical: "/excel-to-pdf" },
  openGraph: {
    title: "Excel to PDF Converter Online Free | DocuTools",
    description: "Convert .xlsx and .csv spreadsheets to PDF locally in your browser.",
    type: "website",
  },
};

const FAQS: FaqItem[] = [
  {
    question: "Which spreadsheet formats work in browser mode?",
    answer:
      "Modern .xlsx workbooks and .csv files are supported locally. Legacy .xls binary spreadsheets must be saved as .xlsx or .csv first.",
  },
  {
    question: "Are charts and Excel formulas evaluated?",
    answer:
      "Cached cell values and worksheet rows are exported cleanly across landscape pages; embedded Excel charts and macros are not rendered.",
  },
];

export default function ExcelToPdfPage() {
  return (
    <ToolPageShell
      title="Excel to PDF"
      description="Convert .xlsx workbooks and .csv spreadsheets into readable landscape PDF pages locally in your browser."
      supportedFormats="Excel (.xlsx), CSV (.csv)"
      fileSizeGuidance="Up to 100 MB per file"
      relatedSlugs={["word-to-pdf", "powerpoint-to-pdf", "html-to-pdf", "merge-pdf"]}
      faqs={FAQS}
    >
      <OfficeToPdfClient
        kind="excel"
        accept=".xlsx,.csv,.xls"
        formatsLabel=".xlsx, .csv"
        limitationNote="Parses .xlsx worksheets and .csv rows directly in your browser into landscape PDF pages. Embedded charts, pivot styling, and legacy .xls binaries are not rendered in browser mode."
      />
    </ToolPageShell>
  );
}
