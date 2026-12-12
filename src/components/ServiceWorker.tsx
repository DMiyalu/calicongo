"use client";

import { useEffect } from "react";
import { isProduction } from "@/env";

/**
 * Enregistre le service worker (production uniquement). Hors production, retire
 * tout worker laissé par un `next start` local : il servirait des chunks périmés.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (!isProduction) {
      void navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => Promise.all(registrations.map((r) => r.unregister())));
      if ("caches" in window) {
        void caches
          .keys()
          .then((keys) =>
            Promise.all(keys.filter((k) => k.startsWith("cali-")).map((k) => caches.delete(k))),
          );
      }
      return;
    }
    const register = () => {
      // Échec silencieux : le site reste utilisable sans service worker.
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}
