"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { focusRing } from "@/components/shell/types";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { EnrollmentStatus } from "@/server/learner/types";

export interface CoursePickerItem {
  id: string;
  label: string;
  status: EnrollmentStatus;
  statusLabel: string;
}

const dot: Record<EnrollmentStatus, string> = {
  en_cours: "bg-status-active",
  suspendu: "bg-status-paused",
  acheve: "bg-status-done",
};

/**
 * Choix du cours : un bouton par inscription, sur une ligne qui défile horizontalement
 * sur mobile. Un clic change l'URL (/apprenant/cours/[id]) en navigation côté client,
 * en gardant l'onglet affiché (?vue=).
 */
export function CoursePicker({
  items,
  activeId,
  label,
}: {
  items: CoursePickerItem[];
  activeId: string;
  label: string;
}) {
  const vue = useSearchParams().get("vue");
  const listRef = useRef<HTMLUListElement>(null);

  // Sur mobile, le cours actif est ramené dans la zone visible de la ligne.
  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !active) return;
    const overflow = active.offsetLeft + active.offsetWidth - (list.scrollLeft + list.clientWidth);
    if (overflow > 0 || active.offsetLeft < list.scrollLeft) {
      list.scrollLeft = Math.max(0, active.offsetLeft - 16);
    }
  }, [activeId]);

  return (
    <nav aria-label={label}>
      <ul
        ref={listRef}
        className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-0.5 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0"
      >
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <li key={item.id} className="flex-none">
              <Link
                href={{
                  pathname: `/apprenant/cours/${encodeURIComponent(item.id)}`,
                  ...(vue === "notes" ? { query: { vue } } : {}),
                }}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-8.5 items-center gap-2 rounded-shell-item border px-3.5 text-sm whitespace-nowrap text-navy transition-colors duration-200 lg:h-9",
                  active
                    ? "border-navy bg-nav-hover font-semibold"
                    : "border-shell-line bg-surface font-medium hover:bg-row-hover",
                  focusRing,
                )}
              >
                <span aria-hidden="true" className={cn("size-2 rounded-full", dot[item.status])} />
                {item.label}
                <span className="font-normal text-shell-muted">· {item.statusLabel}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
