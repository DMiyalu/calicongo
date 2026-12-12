"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/** Indicateur des 2 étapes de la création de compte (barres de 4px). */
export function StepIndicator({ current }: { current: 1 | 2 }) {
  const t = useTranslations("authFlow.steps");
  const steps = [t("one"), t("two")];
  return (
    <>
      <ol aria-label={t("label")} className="mt-1 grid grid-cols-2 gap-2.5">
        {steps.map((label, i) => {
          const done = i < current;
          return (
            <li
              key={label}
              aria-current={i + 1 === current ? "step" : undefined}
              className="flex flex-col gap-2"
            >
              <span aria-hidden className={cn("h-1 rounded-xs", done ? "bg-gold" : "bg-line")} />
              <span className={cn("text-[13px] font-semibold", done ? "text-navy" : "text-muted")}>
                {label}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="sr-only" aria-live="polite">
        {t("status", { current })}
      </p>
    </>
  );
}
