import type { Metadata } from "next";
import { InfoPageShell } from "@/components/InfoPageShell";
import { LAST_UPDATED_DATE } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How DocuTools protects your documents with client-side browser processing and zero document retention.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <InfoPageShell
      title="Privacy Policy"
      subtitle="Clear, plain-language explanation of how DocuTools handles your files and browser data."
      lastUpdated={LAST_UPDATED_DATE}
    >
      <section className="space-y-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          1. Local Browser Processing
        </h2>
        <p>
          All currently active DocuTools utilities run locally in your browser memory
          using client-side JavaScript and WebAssembly. Your PDFs, images, and office
          documents are not uploaded to DocuTools servers.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          2. Temporary Memory &amp; Object URLs
        </h2>
        <p>
          Generated download blobs and thumbnail previews live only in temporary browser
          memory and are revoked automatically when you clear files, re-run a tool, or
          leave the page.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          3. Third-Party Language Model Downloads (OCR Only)
        </h2>
        <p>
          When you explicitly run <strong>OCR PDF</strong>, Tesseract.js fetches the
          selected OCR language traineddata file once into your browser cache. Your PDF
          content itself stays on your device.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          4. Document Contents Are Never Logged
        </h2>
        <p>
          DocuTools never reads, stores, or forwards filenames, metadata, or document
          contents to analytics services.
        </p>
      </section>
    </InfoPageShell>
  );
}
