import Script from "next/script";
import { ADSENSE_CLIENT_ID, CF_ANALYTICS_TOKEN } from "@/config/monetization";

/**
 * Loads privacy-first Cloudflare Web Analytics (cookieless, no document data)
 * and Google AdSense only when their respective environment variables are set.
 */
export function AnalyticsScripts() {
  return (
    <>
      {CF_ANALYTICS_TOKEN && (
        <Script
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon={JSON.stringify({ token: CF_ANALYTICS_TOKEN })}
          strategy="afterInteractive"
        />
      )}

      {ADSENSE_CLIENT_ID && (
        <Script
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
            ADSENSE_CLIENT_ID
          )}`}
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
      )}
    </>
  );
}
