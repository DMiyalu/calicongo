"use client";

import { useCallback, useSyncExternalStore } from "react";
import { ChevronIcon } from "@/components/shell/NavIcon";
import { focusRing } from "@/components/shell/types";
import { cn } from "@/lib/utils";

const EVENT = "cali:section";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

function storageKey(id: string) {
  return `cali.section.${id}`;
}

/**
 * Section repliable (comme « Recently visited » chez monday) : titre de 18 px précédé
 * d'un chevron. L'état replié est mémorisé par clé dans le localStorage.
 * `badge` se place à côté du titre, `action` à droite (bouton contour de 32 px).
 */
export function CollapsibleSection({
  id,
  title,
  badge,
  action,
  children,
}: {
  /** Clé stable : mémorisation et identifiants ARIA. */
  id: string;
  title: string;
  badge?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const key = storageKey(id);
  const collapsed = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(key) === "collapsed",
    () => false,
  );
  const toggle = useCallback(() => {
    try {
      if (collapsed) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, "collapsed");
    } catch {
      // Stockage indisponible (navigation privée stricte) : l'état n'est pas mémorisé.
    }
    window.dispatchEvent(new Event(EVENT));
  }, [collapsed, key]);

  const titleId = `${id}-title`;
  const bodyId = `${id}-body`;

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <div className="flex min-h-8 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <h2 id={titleId} className="font-heading text-lg font-bold text-navy">
            <button
              type="button"
              aria-expanded={!collapsed}
              aria-controls={bodyId}
              onClick={toggle}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-shell-btn text-left",
                focusRing,
              )}
            >
              <ChevronIcon
                direction="down"
                size={18}
                className={cn(
                  "flex-none transition-transform duration-250",
                  collapsed && "-rotate-90",
                )}
              />
              {title}
            </button>
          </h2>
          {badge}
        </div>
        {action}
      </div>
      <div id={bodyId} hidden={collapsed}>
        {children}
      </div>
    </section>
  );
}
