import {
  ChevronDown,
  Laptop,
  MousePointerClick,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { AdSlot } from "@/components/AdSlot";
import { HeroUploadArea } from "@/components/HeroUploadArea";
import { buildFaqJsonLd, JsonLd } from "@/components/JsonLd";
import { ToolCard } from "@/components/ToolCard";
import { ToolCategoriesSection } from "@/components/ToolCategoriesSection";
import { ADSENSE_SLOTS } from "@/config/monetization";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/config/site";
import {
  HOMEPAGE_FAQS,
  POPULAR_TOOLS,
  WHY_CHOOSE_FEATURES,
} from "@/config/tools";
import type { WhyFeatureItem } from "@/types/tool";

const FEATURE_ICON_MAP: Record<WhyFeatureItem["icon"], typeof Sparkles> = {
  sparkles: Sparkles,
  "shield-check": ShieldCheck,
  "mouse-pointer-click": MousePointerClick,
  laptop: Laptop,
  smartphone: Smartphone,
};

export default function HomePage() {
  const appJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  return (
    <div className="bg-gradient-to-b from-slate-50 via-white to-white dark:from-slate-950 dark:via-slate-950 dark:to-slate-950">
      <JsonLd data={appJsonLd} />
      <JsonLd data={buildFaqJsonLd(HOMEPAGE_FAQS)} />
      {/* Hero Section */}
      <section className="border-b border-slate-200/70 px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:px-8 dark:border-slate-800/80">
        <div className="mx-auto max-w-4xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700 dark:border-blue-900/70 dark:bg-blue-950/60 dark:text-blue-300">
            100% browser-first &bull; No watermarks &bull; Free essential tools
          </span>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
            All Your PDF Tools in One Place
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
            Merge, split, compress, rotate, and convert PDFs and images in seconds.
            Designed to keep your documents private on your own device without software
            installation or sign-up walls.
          </p>

          <HeroUploadArea />
        </div>
      </section>

      {/* Popular Tools Section */}
      <section
        id="popular-tools"
        aria-labelledby="popular-tools-heading"
        className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-14 pb-6 sm:px-6 lg:px-8"
      >
        <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="popular-tools-heading"
              className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
            >
              Popular Tools
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 sm:text-base dark:text-slate-400">
              Start right away with our most frequently used PDF and image utilities.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {POPULAR_TOOLS.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      </section>

      {/* All Tool Categories */}
      <ToolCategoriesSection />

      {/* Why Choose DocuTools */}
      <section
        id="why-docutools"
        aria-labelledby="why-docutools-heading"
        className="scroll-mt-24 border-y border-slate-200/80 bg-slate-50/70 px-4 py-16 sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-slate-900/40"
      >
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <h2
              id="why-docutools-heading"
              className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
            >
              Why Choose DocuTools
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-400">
              Built around speed, clarity, and honest client-side privacy.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {WHY_CHOOSE_FEATURES.map((feature) => {
              const Icon = FEATURE_ICON_MAP[feature.icon];
              return (
                <article
                  key={feature.title}
                  className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <AdSlot slotId={ADSENSE_SLOTS.homeBanner} />

      {/* FAQ Section */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="mx-auto max-w-4xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="text-center">
          <h2
            id="faq-heading"
            className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
          >
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-400">
            Clear answers about privacy, supported files, and how DocuTools works.
          </p>
        </div>

        <div className="mt-8 space-y-3">
          {HOMEPAGE_FAQS.map((faq) => (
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
    </div>
  );
}
