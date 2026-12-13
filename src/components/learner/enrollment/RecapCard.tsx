"use client";

import { useTranslations } from "next-intl";
import { shellCard } from "@/components/ui/shell-styles";
import { cn } from "@/lib/utils";
import type { Recap } from "@/server/learner/enrollment-types";
import { useEnrollLabels } from "./labels";

/**
 * Récapitulatif (320 px, collant sur ordinateur ; sous l'étape sur mobile) : programme,
 * level, session, campus, créneau (« — » tant qu'ils ne sont pas choisis), frais et total.
 */
export function RecapCard({ recap, className }: { recap: Recap; className?: string }) {
  const t = useTranslations("recap");
  const l = useEnrollLabels();
  const rows: [string, string][] = [
    [t("program"), recap.program],
    [t("level"), recap.level],
    [t("session"), recap.session ? l.sessionShort(recap.session) : "—"],
    [t("campus"), recap.campus ? `${recap.campus.name}, ${recap.campus.city}` : "—"],
    [t("slot"), recap.slot ? l.slotLine(recap.slot) : "—"],
  ];
  const price = l.money(recap.price);
  return (
    <aside
      aria-label={t("title")}
      className={cn(shellCard, "flex flex-col gap-3 p-4.5 lg:sticky lg:top-5", className)}
    >
      <h2 className="font-heading text-base font-bold text-navy">{t("title")}</h2>
      <dl className="flex flex-col gap-2.5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 text-sm">
            <dt className="text-shell-muted">{label}</dt>
            <dd className="text-right font-medium text-navy">{value}</dd>
          </div>
        ))}
      </dl>
      <span aria-hidden="true" className="my-0.5 h-px bg-shell-line" />
      <div className="flex justify-between text-sm">
        <span className="text-shell-muted">{t("fees")}</span>
        <span className="text-navy">{price}</span>
      </div>
      <div className="flex items-baseline justify-between">
        <b className="text-[15px] text-navy">{t("total")}</b>
        <b className="font-heading text-[22px] text-navy">{price}</b>
      </div>
      <span className="text-xs text-shell-muted">{t("single")}</span>
    </aside>
  );
}
