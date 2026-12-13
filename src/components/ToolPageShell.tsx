import { ChevronDown, ChevronRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { AdSlot } from "@/components/AdSlot";
import { buildFaqJsonLd, JsonLd } from "@/components/JsonLd";
import { ToolCard } from "@/components/ToolCard";
import { ADSENSE_SLOTS } from "@/config/monetization";
import { TOOLS } from "@/config/tools";
import type { FaqItem } from "@/types/tool";

interface ToolPageShellProps {
  title: string;
  description: string;
  supportedFormats: string;
  fileSizeGuidance: string;
  privacyNote?: string;
  relatedSlugs: string[];
  faqs: FaqItem[];
  children: ReactNode;
}

export function ToolPageShell({
  title,
  description,
  supportedFormats,
  fileSizeGuidance,
  privacyNote = "Files are processed locally in your browser and never uploaded to a server.",
  relatedSlugs,
  faqs,
  children,
}: ToolPageShellProps) {
  const relatedTools = TOOLS.filter((tool) => relatedSlugs.includes(tool.slug));

  return (
    <div className="bg-gradient-to-b from-slate-50 via-white to-white px-4 py-10 sm:px-6 lg:px-8 dark:from-slate-950 dark:via-slate-950 dark:to-slate-950">
      {faqs.length > 0 && <JsonLd data={buildFaqJsonLd(faqs)} />}
      <div className="mx-auto max-w-4xl">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400">
            Home
          </Link>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          <span className="font-medium text-slate-800 dark:text-slate-200">{title}</span>
        </nav>

        <header className="text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            {title}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base text-slate-600 dark:text-slate-400">
            {description}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-medium text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {privacyNote}
            </span>
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              Formats: {supportedFormats}
            </span>
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              {fileSizeGuidance}
            </span>
          </div>
        </header>

        <section
          aria-label={`${title} workspace`}
          className="mt-8 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900/90"
        >
          {children}
        </section>

        {relatedTools.length > 0 && (
          <section aria-labelledby="related-tools-heading" className="mt-14">
            <h2
              id="related-tools-heading"
              className="text-xl font-bold text-slate-900 dark:text-white"
            >
              Related Tools
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {relatedTools.map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          </section>
        )}

        <AdSlot slotId={ADSENSE_SLOTS.toolBottom} />

        {faqs.length > 0 && (
          <section aria-labelledby="tool-faq-heading" className="mt-14">
            <h2
              id="tool-faq-heading"
              className="text-xl font-bold text-slate-900 dark:text-white"
            >
              Frequently Asked Questions
            </h2>
            <div className="mt-4 space-y-3">
              {faqs.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-base font-semibold text-slate-900 dark:text-white">
                    <span>{faq.question}</span>
                    <ChevronDown
                      className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
