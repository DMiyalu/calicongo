"use client";

import { useSearchParams } from "next/navigation";
import { Tabs as TabsPrimitive } from "radix-ui";
import { focusRing } from "@/components/shell/types";
import { cn } from "@/lib/utils";

export type CourseTab = "suivi" | "notes";

export function parseCourseTab(value: string | string[] | null | undefined): CourseTab {
  return value === "notes" ? "notes" : "suivi";
}

/**
 * Onglets de type monday (Radix : role tablist/tab, aria-selected, flèches du clavier).
 * Les deux panneaux sont rendus par le serveur à partir des mêmes données : changer
 * d'onglet ne refait aucun appel. L'onglet actif est dans l'URL (?vue=), via l'API
 * History, que Next synchronise avec useSearchParams.
 */
export function CourseTabs({
  label,
  tabs,
}: {
  label: string;
  tabs: { value: CourseTab; label: string; content: React.ReactNode }[];
}) {
  const value = parseCourseTab(useSearchParams().get("vue"));

  function select(next: string) {
    const url = new URL(window.location.href);
    url.searchParams.set("vue", parseCourseTab(next));
    window.history.replaceState(null, "", url);
  }

  return (
    <TabsPrimitive.Root value={value} onValueChange={select} className="flex flex-col gap-4">
      <TabsPrimitive.List aria-label={label} className="flex gap-6 border-b border-shell-line">
        {tabs.map((tab) => (
          <TabsPrimitive.Trigger
            key={tab.value}
            value={tab.value}
            className={cn(
              "relative -mb-px h-10 rounded-t-shell-btn px-0.5 text-sm whitespace-nowrap text-shell-muted transition-colors duration-200 hover:text-navy",
              "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-navy after:opacity-0 after:transition-opacity",
              "data-[state=active]:font-semibold data-[state=active]:text-navy data-[state=active]:after:opacity-100",
              focusRing,
            )}
          >
            {tab.label}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {tabs.map((tab) => (
        <TabsPrimitive.Content key={tab.value} value={tab.value} className="outline-none">
          {tab.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}
