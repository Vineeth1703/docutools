"use client";

import { useEffect, useRef } from "react";
import { ADSENSE_CLIENT_ID } from "@/config/monetization";

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

interface AdSlotProps {
  slotId: string;
  label?: string;
}

/**
 * Non-intrusive ad container that renders only when BOTH AdSense client ID
 * and slot ID are configured, and is placed strictly outside active file processing.
 */
export function AdSlot({ slotId, label = "Advertisement" }: AdSlotProps) {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!ADSENSE_CLIENT_ID || !slotId || pushedRef.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // Ignore AdSense initialization errors when blocked by ad blockers
    }
  }, [slotId]);

  if (!ADSENSE_CLIENT_ID || !slotId) {
    return null;
  }

  return (
    <aside
      aria-label={label}
      className="mx-auto my-8 max-w-4xl rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-center dark:border-slate-800 dark:bg-slate-900/50"
    >
      <p className="mb-2 text-[11px] font-medium tracking-wide text-slate-400 uppercase">
        {label}
      </p>
      <ins
        className="adsbygoogle block"
        style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT_ID}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
