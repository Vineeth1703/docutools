export const CF_ANALYTICS_TOKEN =
  process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN?.trim() || "";

export const ADSENSE_CLIENT_ID =
  process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim() || "";

export const ADSENSE_SLOTS = {
  homeBanner: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME?.trim() || "",
  toolBottom: process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOL?.trim() || "",
};

export interface PricingTier {
  id: string;
  name: string;
  priceLabel: string;
  statusLabel: string;
  description: string;
  features: string[];
  highlighted?: boolean;
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "free",
    name: "Essential Browser Toolkit",
    priceLabel: "$0 / forever",
    statusLabel: "Active now",
    description:
      "All core PDF and image tools running locally in your browser with zero watermarks.",
    highlighted: true,
    features: [
      "Merge, split, rotate, compress, and reorder PDFs",
      "Images to PDF, PDF to JPG/PNG, and image converters",
      "Browser OCR, text extraction, metadata, and visual signing",
      "No mandatory account or registration",
      "No watermarks on exported documents",
      "100% local processing for browser-supported tools",
    ],
  },
  {
    id: "pro",
    name: "Pro Cloud & Batch",
    priceLabel: "Planned",
    statusLabel: "Coming later",
    description:
      "Optional paid tier for heavy server-assisted conversions, larger files, and batch queues.",
    features: [
      "Larger per-file limits via isolated Cloudflare R2 temporary storage",
      "Server-side LibreOffice Word/Excel/PowerPoint rendering",
      "True AES-256 PDF password encryption via isolated qpdf workers",
      "Multi-file batch queues with automatic expiry & deletion",
      "Ad-free workspace across all pages",
    ],
  },
  {
    id: "api",
    name: "Developer API",
    priceLabel: "Planned",
    statusLabel: "Roadmap",
    description:
      "Programmatic document processing endpoints powered by Cloudflare Workers & Queues.",
    features: [
      "Authenticated REST API keys with per-minute rate limits",
      "Signed temporary upload URLs with automatic object expiration",
      "Async job webhooks for heavy OCR and conversion pipelines",
      "Usage dashboard and quota alerts",
    ],
  },
];
