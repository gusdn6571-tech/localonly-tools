"use client";

import { useEffect, useRef } from "react";
import { ADSENSE_CLIENT, AD_UNITS, type AdPlacement } from "@/lib/site";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * A reserved, clearly labelled ad position that sits between sections and never overlaps a tool.
 *
 * - With NEXT_PUBLIC_ADSENSE_CLIENT and the placement's unit ID set, it renders a responsive
 *   AdSense unit inside a box with a fixed minimum height, so the page doesn't jump when it loads.
 * - Without them it renders nothing in production, and a dashed outline during development so
 *   the positions stay visible while you work on the layout.
 */
export function AdSlot({ placement, className = "" }: { placement: AdPlacement; className?: string }) {
  const unit = AD_UNITS[placement];
  const enabled = Boolean(ADSENSE_CLIENT && unit);
  const requested = useRef(false);

  useEffect(() => {
    if (!enabled || requested.current) return;
    requested.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Blocked or not loaded yet: the reserved space simply stays empty.
    }
  }, [enabled]);

  if (enabled) {
    return (
      <aside aria-label="Advertisement" className={`mx-auto w-full max-w-3xl ${className}`}>
        <p className="mb-1 text-center text-xs text-muted">Advertisement</p>
        <div className="min-h-[100px] overflow-hidden rounded-md sm:min-h-[90px]">
          <ins
            className="adsbygoogle block"
            data-ad-client={ADSENSE_CLIENT}
            data-ad-slot={unit}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      </aside>
    );
  }

  if (process.env.NODE_ENV !== "production") {
    return (
      <aside
        aria-label="Reserved ad position"
        className={`mx-auto flex min-h-[90px] w-full max-w-3xl items-center justify-center rounded-md border border-dashed border-line px-4 text-center text-xs text-muted ${className}`}
      >
        Ad position “{placement}” (visible in development only until AdSense IDs are set)
      </aside>
    );
  }

  return null;
}
