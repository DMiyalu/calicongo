"use client";

import { useLocale, useTranslations } from "next-intl";
import { elides, formatMoney, sessionMonth } from "@/lib/enrollment";
import type { Money, SessionOption, SlotOption } from "@/server/learner/enrollment-types";

/**
 * Libellés du parcours, dans la langue active : sessions, dates, créneaux, montants.
 * Partagés par les étapes, le récapitulatif et la barre mobile.
 */
export function useEnrollLabels() {
  const t = useTranslations("enroll");
  const locale = useLocale();

  const month = (s: Pick<SessionOption, "start">) => sessionMonth(s.start, locale);
  const capitalized = (text: string) => text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);

  return {
    locale,
    money: (m: Money) => formatMoney(m, locale),
    /** « Session de février 2027 », « Session d’avril 2027 ». */
    sessionName: (s: Pick<SessionOption, "start">) =>
      t("sessionName", { month: month(s), elide: elides(month(s)) ? "yes" : "no" }),
    /** « Février 2027 » (récapitulatif). */
    sessionShort: (s: Pick<SessionOption, "start">) => capitalized(month(s)),
    /** « février 2027 » (dans une phrase). */
    sessionMonth: month,
    /** « 8 févr. – 17 avr. 2027 ». */
    sessionDates: (s: Pick<SessionOption, "start" | "end">) =>
      new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).formatRange(new Date(`${s.start}T00:00:00Z`), new Date(`${s.end}T00:00:00Z`)),
    /** « 5 déc. 2026 », dans le fuseau du campus. */
    day: (iso: string, timeZone: string) =>
      new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone,
      }).format(new Date(iso)),
    /** « Lun · Mer · Ven ». */
    days: (slot: Pick<SlotOption, "days">) => slot.days.map((d) => t(`day.${d}`)).join(" · "),
    /** « 08:00 – 09:50 ». */
    hours: (slot: Pick<SlotOption, "start" | "end">) => `${slot.start} – ${slot.end}`,
    /** « Lun · Mer · Ven, 08:00 – 09:50 » (récapitulatif). */
    slotLine: (slot: Pick<SlotOption, "days" | "start" | "end">) =>
      `${slot.days.map((d) => t(`day.${d}`)).join(" · ")}, ${slot.start} – ${slot.end}`,
    period: (slot: Pick<SlotOption, "period">) => t(`period.${slot.period}`),
  };
}
