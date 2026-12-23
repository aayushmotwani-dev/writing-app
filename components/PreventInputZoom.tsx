"use client";

import { useEffect } from "react";

/**
 * iPhones zoom the page when you tap a text field smaller than 16px. This stops that
 * jump without making the text bigger. Only iOS gets it: there you can still pinch to
 * zoom, while other browsers would block zooming completely.
 */
export default function PreventInputZoom() {
  useEffect(() => {
    const isIOS =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (!isIOS) return;
    const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    if (viewport && !viewport.content.includes("maximum-scale")) {
      viewport.content += ", maximum-scale=1";
    }
  }, []);

  return null;
}
