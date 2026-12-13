"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { focusRing } from "@/components/shell/types";
import { shellCard } from "@/components/ui/shell-styles";
import { STEPS, type Step, stepIndex } from "@/lib/enrollment";
import { cn } from "@/lib/utils";

const NAME_KEY = {
  session: "session",
  campus: "campus",
  creneau: "slot",
  paiement: "payment",
} as const;

export function useStepName() {
  const t = useTranslations("enroll.step");
  return (step: Step) => t(NAME_KEY[step]);
}

/**
 * Barre d'étapes (ordinateur) : une `<ol>`, `aria-current="step"` sur l'étape en cours.
 * Une étape terminée se rouvre d'un clic, sauf une fois le paiement lancé (`locked`).
 */
export function StepBar({
  current,
  locked,
  onSelect,
}: {
  current: Step;
  locked: boolean;
  onSelect: (step: Step) => void;
}) {
  const t = useTranslations("enroll");
  const name = useStepName();
  const at = stepIndex(current);
  return (
    <nav aria-label={t("steps")} className={cn(shellCard, "hidden px-5 py-4 lg:block")}>
      <ol className="flex items-center gap-3">
        {STEPS.map((step, i) => {
          const done = i < at;
          const isCurrent = i === at;
          const label = name(step);
          const circle = (
            <span
              aria-hidden="true"
              className={cn(
                "inline-flex size-6 flex-none items-center justify-center rounded-full border text-xs font-semibold",
                done && "border-step-done bg-step-done text-white",
                isCurrent && "border-navy bg-navy text-white",
                !done && !isCurrent && "border-status-done bg-surface text-shell-muted",
              )}
            >
              {done ? <Check size={14} strokeWidth={2.6} /> : i + 1}
            </span>
          );
          const text = (
            <span
              className={cn(
                "text-sm whitespace-nowrap",
                isCurrent
                  ? "font-bold text-navy"
                  : done
                    ? "font-medium text-navy"
                    : "font-medium text-shell-muted",
              )}
            >
              {label}
            </span>
          );
          return (
            <li
              key={step}
              aria-current={isCurrent ? "step" : undefined}
              className={cn("flex items-center gap-3", i < STEPS.length - 1 && "flex-1")}
            >
              {done && !locked ? (
                <button
                  type="button"
                  onClick={() => onSelect(step)}
                  aria-label={t("stepDone", { name: label })}
                  className={cn("flex items-center gap-2.5 rounded-shell-btn", focusRing)}
                >
                  {circle}
                  {text}
                </button>
              ) : (
                <span className="flex items-center gap-2.5">
                  {circle}
                  {done ? <span className="sr-only">{t("stepDone", { name: label })}</span> : null}
                  <span aria-hidden={done || undefined}>{text}</span>
                </span>
              )}
              {i < STEPS.length - 1 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-0.5 min-w-6 flex-1 rounded-full",
                    done ? "bg-step-done" : "bg-shell-line",
                  )}
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Mobile : « Étape n sur 4 · Nom » et une barre de 4 segments. */
export function MobileSteps({ current }: { current: Step }) {
  const t = useTranslations("enroll");
  const name = useStepName();
  const at = stepIndex(current);
  return (
    <div className="-mx-4 -mt-4 mb-4 flex flex-col gap-1.5 border-b-3 border-header-line px-4 pt-2 pb-2.5 lg:hidden">
      <b className="text-xs text-navy">
        {t("stepOf", { n: at + 1, total: STEPS.length, name: name(current) })}
      </b>
      <ol aria-hidden="true" className="grid grid-cols-4 gap-1">
        {STEPS.map((step, i) => (
          <li
            key={step}
            className={cn(
              "h-1 rounded-full",
              i < at ? "bg-step-done" : i === at ? "bg-navy" : "bg-shell-line",
            )}
          />
        ))}
      </ol>
    </div>
  );
}
