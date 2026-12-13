import type { Metadata } from "next";
import Link from "next/link";
import { InfoPageShell } from "@/components/InfoPageShell";
import { LAST_UPDATED_DATE } from "@/config/site";

export const metadata: Metadata = {
  title: "About DocuTools",
  description:
    "Learn how DocuTools processes PDFs and images locally in your browser with zero watermarks and no mandatory registration.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <InfoPageShell
      title="About DocuTools"
      subtitle="A privacy-first online PDF and document utility platform built to run directly in your browser."
      lastUpdated={LAST_UPDATED_DATE}
    >
      <section className="space-y-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Our Core Principles
        </h2>
        <p>
          Most online document websites require uploading sensitive contracts, resumes,
          or IDs to remote servers just to merge two pages or rotate a scan. DocuTools
          takes a browser-first approach using Web APIs like <code>pdf-lib</code>,{" "}
          <code>PDF.js</code>, HTML Canvas, Web Workers, and <code>Tesseract.js</code>.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          What Makes DocuTools Different
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Essential PDF and image tools remain free without watermarks.</li>
          <li>No mandatory account creation for core document workflows.</li>
          <li>Honest capability disclosures—never faking conversions or encryption.</li>
          <li>Responsive mobile and desktop interface with light and dark themes.</li>
        </ul>
      </section>

      <div className="pt-2">
        <Link
          href="/#popular-tools"
          className="inline-flex items-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Explore All Tools
        </Link>
      </div>
    </InfoPageShell>
  );
}
