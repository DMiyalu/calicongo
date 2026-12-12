"use client";

import { useEffect } from "react";
import { isProduction } from "@/env";

/** Enregistre le service worker (production uniquement). */
export function ServiceWorker() {
  useEffect(() => {
    if (!isProduction || !("serviceWorker" in navigator)) return;
    const register = () => {
      // Échec silencieux : le site reste utilisable sans service worker.
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}
