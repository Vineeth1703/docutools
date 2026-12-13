import type { MetadataRoute } from "next";
import { LAST_UPDATED_DATE, SITE_URL } from "@/config/site";
import { TOOLS } from "@/config/tools";

export const dynamic = "force-static";

const STATIC_INFO_PATHS = [
  "",
  "/about",
  "/contact",
  "/pricing",
  "/privacy-policy",
  "/terms-of-service",
  "/cookie-policy",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const staticEntries: MetadataRoute.Sitemap = STATIC_INFO_PATHS.map((route) => ({
    url: `${SITE_URL}${route || "/"}`,
    lastModified: LAST_UPDATED_DATE,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1.0 : 0.6,
  }));

  const toolEntries: MetadataRoute.Sitemap = TOOLS.map((tool) => ({
    url: `${SITE_URL}/${tool.slug}`,
    lastModified: LAST_UPDATED_DATE,
    changeFrequency: "weekly",
    priority: tool.popular ? 0.9 : 0.8,
  }));

  return [...staticEntries, ...toolEntries];
}
