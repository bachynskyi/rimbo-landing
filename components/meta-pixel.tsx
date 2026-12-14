"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[];
  loaded: boolean;
  version: string;
  disablePushState?: boolean;
  allowDuplicatePageViews?: boolean;
  push: Fbq;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;
const ENABLED = process.env.NODE_ENV === "production" && Boolean(PIXEL_ID);

// Meta's standard base code, rewritten as a function so it runs once from the
// client instead of an inline <script>. It defines window.fbq as a queue and
// loads fbevents.js, which replays the queue when it arrives.
function loadPixel(id: string) {
  if (window.fbq) return;
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as Fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  // PageView is sent from MetaPixel on pathname changes; fbevents.js would
  // otherwise hook pushState itself (counting #anchor clicks) and drop our
  // repeat PageViews within one page load.
  fbq.disablePushState = true;
  fbq.allowDuplicatePageViews = true;
  window.fbq = fbq;
  window._fbq = fbq;

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);

  // No automatic event detection: the privacy policy promises Meta never gets
  // the name, phone or email typed into the form. Automatic Advanced Matching
  // is a dataset setting in Events Manager and must stay off there too.
  fbq("set", "autoConfig", false, id);
  fbq("init", id);
}

/** Sends a standard Meta Pixel event, e.g. "Lead". No-op when the pixel is off. */
export function trackMetaEvent(event: string, params?: Record<string, unknown>) {
  if (!ENABLED || !window.fbq) return;
  window.fbq("track", event, params);
}

export function MetaPixel() {
  const pathname = usePathname();
  const lastTracked = useRef<string | null>(null);

  useEffect(() => {
    if (!ENABLED || !PIXEL_ID) return;
    loadPixel(PIXEL_ID);
    // The App Router changes pages without a reload, so PageView is sent on
    // every pathname change, once per path.
    if (lastTracked.current === pathname) return;
    lastTracked.current = pathname;
    window.fbq?.("track", "PageView");
  }, [pathname]);

  return null;
}
