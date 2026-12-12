import { CalendarDays, DoorClosed, MapPin, UserRound, type LucideIcon } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { buttonPrimary, shellCard } from "@/components/ui/shell-styles";
import { enrollmentTone, StatusPill } from "@/components/ui/Status";
import { formatSchedule, formatShortDate } from "@/lib/learner-courses";
import { formatPeriod, placeLine } from "@/lib/learner-home";
import { cn } from "@/lib/utils";
import type { CourseView } from "@/server/learner/course-types";

const statusKey = { en_cours: "active", suspendu: "paused", acheve: "done" } as const;

/**
 * Fiche du cours : programme, niveau et classe, statut, informations pratiques
 * (formateur, horaire, campus ou « En ligne », salle ou « Rejoindre », période) et
 * avancement. Un cours suspendu affiche son motif dans un bandeau sous la fiche.
 */
export async function CourseCard({ view }: { view: CourseView }) {
  const t = await getTranslations("courses");
  const ts = await getTranslations("status");
  const locale = await getLocale();
  const { detail, progress } = view;
  const online = detail.place.online === true;
  const joinUrl = online && detail.status !== "suspendu" ? detail.place.meetingUrl : undefined;

  const items: { icon: LucideIcon; label: string; value: React.ReactNode }[] = [
    { icon: UserRound, label: t("trainer"), value: detail.trainer?.name ?? t("noTrainer") },
    { icon: CalendarDays, label: t("schedule"), value: formatSchedule(detail.schedule, locale) },
    { icon: MapPin, label: t("campus"), value: placeLine(detail.place, t("online")) },
  ];
  if (joinUrl) {
    items.push({
      icon: DoorClosed,
      label: t("room"),
      value: (
        <a
          href={joinUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("joinLabel")}
          className={cn(buttonPrimary, "mt-0.5 h-8 px-3 text-[13px]")}
        >
          {t("join")}
        </a>
      ),
    });
  } else if (!online && detail.room) {
    items.push({ icon: DoorClosed, label: t("room"), value: detail.room });
  }
  items.push({
    icon: CalendarDays,
    label: t("period"),
    value: formatPeriod(detail.periodStart, detail.periodEnd, locale),
  });

  const endDate = formatShortDate(detail.periodEnd, locale);
  const current = progress.current > progress.done ? 1 : 0;
  const pct = (weeks: number) => `${(weeks / Math.max(progress.total, 1)) * 100}%`;

  return (
    <div className="flex flex-col gap-3">
      <section
        aria-labelledby="course-title"
        className={cn(shellCard, "flex flex-col gap-4 p-4 lg:px-5.5 lg:py-5")}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[13px] font-semibold text-gold-text">{detail.program}</span>
            <h2
              id="course-title"
              className="font-heading text-[22px] font-bold tracking-[-0.01em] text-navy lg:text-[26px]"
            >
              {t("classLevel", {
                level: detail.level,
                classCode: detail.classCode,
                room: detail.room ?? "none",
              })}
            </h2>
          </div>
          <StatusPill tone={enrollmentTone[detail.status]}>
            {ts(statusKey[detail.status])}
          </StatusPill>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 lg:flex lg:flex-wrap lg:gap-x-10">
          {items.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex min-w-0 gap-2.5">
              <Icon
                aria-hidden="true"
                size={15}
                strokeWidth={1.7}
                className="mt-0.5 flex-none text-gold"
              />
              <div className="flex min-w-0 flex-col">
                <dt className="text-xs text-shell-muted">{label}</dt>
                <dd className="text-sm font-bold text-shell-ink">{value}</dd>
              </div>
            </div>
          ))}
        </dl>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px]">
            <b className="text-shell-ink">
              {t("progress", { n: progress.current, total: progress.total })}
            </b>
            <span className="text-shell-muted">
              {detail.status === "acheve"
                ? t("endedOn", { date: endDate })
                : t("endsOn", { date: endDate })}
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.done}
            aria-valuetext={t("progressLabel", { done: progress.done, total: progress.total })}
            className="flex h-2 overflow-hidden rounded-full bg-skeleton"
          >
            <span className="h-full bg-status-active" style={{ width: pct(progress.done) }} />
            {current ? (
              <span className="h-full bg-week-current" style={{ width: pct(current) }} />
            ) : null}
          </div>
        </div>
      </section>

      {detail.status === "suspendu" ? (
        <p className="rounded-shell-card border border-status-paused/40 bg-status-paused/12 px-4 py-3 text-sm text-shell-ink">
          {detail.suspensionReason
            ? t("suspended", { reason: detail.suspensionReason })
            : t("suspendedNoReason")}
        </p>
      ) : null}
    </div>
  );
}
