"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const MisterZola = dynamic(() => import("./MisterZola").then((m) => m.MisterZola), {
  ssr: false,
});

/**
 * Charge Mister Zola une fois la page au repos (ou au premier geste de
 * l'utilisateur), pour ne pas occuper le téléphone pendant le chargement.
 */
export function MisterZolaLazy() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      setReady(true);
    };
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, go, { once: true, passive: true }));
    const hasIdle = typeof window.requestIdleCallback === "function";
    const idle = hasIdle ? window.requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 2500);
    return () => {
      events.forEach((e) => window.removeEventListener(e, go));
      if (hasIdle) window.cancelIdleCallback(idle as number);
      else clearTimeout(idle);
    };
  }, []);

  return ready ? <MisterZola /> : null;
}
