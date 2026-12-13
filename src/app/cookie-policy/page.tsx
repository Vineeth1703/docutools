import type { Metadata } from "next";
import { InfoPageShell } from "@/components/InfoPageShell";
import { LAST_UPDATED_DATE } from "@/config/site";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "How DocuTools uses local browser storage for theme preferences without invasive tracking.",
  alternates: { canonical: "/cookie-policy" },
};

export default function CookiePolicyPage() {
  return (
    <InfoPageShell
      title="Cookie Policy"
      subtitle="How DocuTools uses browser storage today and what changes if optional analytics or ads are enabled."
      lastUpdated={LAST_UPDATED_DATE}
    >
      <section className="space-y-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          1. Essential Local Storage
        </h2>
        <p>
          DocuTools stores your light/dark appearance preference in browser{" "}
          <code>localStorage</code> under the key <code>docutools-theme</code> so your
          theme stays consistent across visits.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          2. Advertising &amp; Analytics Disclosure
        </h2>
        <p>
          If optional analytics or Google AdSense are introduced in a future milestone,
          this policy and consent controls will be updated transparently before activation.
        </p>
      </section>
    </InfoPageShell>
  );
}
