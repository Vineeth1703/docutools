import type { Metadata } from "next";
import { Check, Sparkles } from "lucide-react";
import Link from "next/link";
import { InfoPageShell } from "@/components/InfoPageShell";
import { PRICING_TIERS } from "@/config/monetization";
import { LAST_UPDATED_DATE } from "@/config/site";

export const metadata: Metadata = {
  title: "Plans, Pro Roadmap & API",
  description:
    "Essential DocuTools PDF utilities are free forever without watermarks. Explore our planned Pro Cloud and Developer API roadmap.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <InfoPageShell
      title="Plans & Future API Roadmap"
      subtitle="Essential browser PDF tools remain free forever with zero watermarks. Heavy cloud conversions and API access are planned for future scaling."
      lastUpdated={LAST_UPDATED_DATE}
    >
      <div className="grid gap-5 md:grid-cols-3">
        {PRICING_TIERS.map((tier) => (
          <section
            key={tier.id}
            className={`flex flex-col justify-between rounded-2xl border p-6 shadow-xs ${
              tier.highlighted
                ? "border-blue-500 bg-blue-50/50 ring-1 ring-blue-500 dark:border-blue-500 dark:bg-blue-950/30"
                : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {tier.statusLabel}
                </span>
                {tier.highlighted && (
                  <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                )}
              </div>

              <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                {tier.name}
              </h2>
              <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                {tier.priceLabel}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {tier.description}
              </p>

              <ul className="mt-5 space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {tier.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6">
              {tier.highlighted ? (
                <Link
                  href="/#popular-tools"
                  className="block w-full rounded-xl bg-blue-600 px-4 py-2.5 text-center text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Use Free Tools Now
                </Link>
              ) : (
                <Link
                  href="/contact"
                  className="block w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Ask About Early Access
                </Link>
              )}
            </div>
          </section>
        ))}
      </div>
    </InfoPageShell>
  );
}
