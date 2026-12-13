import type { Metadata } from "next";
import { InfoPageShell } from "@/components/InfoPageShell";
import { LAST_UPDATED_DATE } from "@/config/site";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms governing acceptable, authorized use of DocuTools online PDF and document utilities.",
  alternates: { canonical: "/terms-of-service" },
};

export default function TermsOfServicePage() {
  return (
    <InfoPageShell
      title="Terms of Service"
      subtitle="Simple, fair terms for using DocuTools utilities."
      lastUpdated={LAST_UPDATED_DATE}
    >
      <section className="space-y-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          1. Authorized Use Only
        </h2>
        <p>
          You agree to process only documents and images that you own or have legal
          authorization to modify, unlock, convert, or redistribute.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          2. No Warranty &amp; Output Verification
        </h2>
        <p>
          DocuTools is provided &ldquo;as is&rdquo; without warranties of any kind. Always
          inspect downloaded output files before deleting originals or submitting
          important documents.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          3. Future Paid Tiers
        </h2>
        <p>
          Essential browser tools remain free without watermarks. Any optional future
          cloud or high-volume features will be clearly labeled before use.
        </p>
      </section>
    </InfoPageShell>
  );
}
