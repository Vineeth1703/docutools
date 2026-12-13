import type { Metadata } from "next";
import { InfoPageShell } from "@/components/InfoPageShell";
import { LAST_UPDATED_DATE } from "@/config/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact DocuTools for bug reports, feature requests, accessibility feedback, or privacy questions.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <InfoPageShell
      title="Contact DocuTools"
      subtitle="Questions, bug reports, or tool suggestions? Reach out cleanly."
      lastUpdated={LAST_UPDATED_DATE}
    >
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Support &amp; Feedback
        </h2>
        <p className="mt-2">
          Please do not attach confidential documents when reporting an issue. Describe
          your browser, device type, and the tool route (for example <code>/merge-pdf</code>
          ).
        </p>
        <p className="mt-4">
          Email:{" "}
          <a
            href="mailto:support@docutools.local"
            className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            support@docutools.local
          </a>
        </p>
      </section>
    </InfoPageShell>
  );
}
