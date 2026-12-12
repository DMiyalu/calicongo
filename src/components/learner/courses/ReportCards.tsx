import { Download, Lock } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { buttonOutline, buttonPrimary, shellCard } from "@/components/ui/shell-styles";
import { formatShortDate } from "@/lib/learner-courses";
import { cn } from "@/lib/utils";
import type { CourseView } from "@/server/learner/course-types";

/** Route protégée du bulletin (src/app/[locale]/(mycali)/apprenant/cours/[inscriptionId]/bulletin). */
function reportCardHref(locale: string, enrollmentId: string): string {
  return `/${locale}/apprenant/cours/${encodeURIComponent(enrollmentId)}/bulletin`;
}

function Row({
  id,
  ready,
  title,
  text,
  action,
}: {
  id: string;
  ready: boolean;
  title: string;
  text: string;
  action: React.ReactNode;
}) {
  const Icon = ready ? Download : Lock;
  return (
    <li
      className={cn(
        shellCard,
        "flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between lg:px-4.5",
      )}
    >
      <div className="flex min-w-0 items-start gap-3.5 lg:items-center">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-10 flex-none items-center justify-center rounded-shell-item",
            ready ? "bg-status-active/12 text-success" : "bg-gold-tint text-gold-text",
          )}
        >
          <Icon size={18} strokeWidth={1.7} />
        </span>
        <div className="flex min-w-0 flex-col">
          <b className="text-[15px] text-navy">{title}</b>
          <span id={id} className="text-[13px] text-shell-muted">
            {text}
          </span>
        </div>
      </div>
      <div className="max-lg:pl-13.5">{action}</div>
    </li>
  );
}

/**
 * Bulletins : celui du niveau affiché (verrouillé tant que l'examen final n'est pas
 * publié), puis ceux des niveaux achevés du même programme. Le PDF passe toujours par
 * la route protégée, qui vérifie que l'inscription appartient à l'apprenant.
 */
export async function ReportCards({ view }: { view: CourseView }) {
  const t = await getTranslations("reportCard");
  const locale = await getLocale();
  const { detail, average } = view;
  const currentId = `report-${detail.enrollmentId}`;
  const ready = view.reportCardReady;

  const download = (enrollmentId: string, level: string) => (
    <a
      href={reportCardHref(locale, enrollmentId)}
      download
      aria-label={t("downloadLabel", { level })}
      className={buttonPrimary}
    >
      <Download aria-hidden="true" size={16} strokeWidth={1.7} />
      {t("download")}
    </a>
  );

  const currentText =
    ready && average
      ? t("endedOn", {
          date: formatShortDate(detail.periodEnd, locale),
          letter: average.letter,
          score: average.score,
        })
      : ready
        ? t("ready")
        : t("locked");

  return (
    <section aria-labelledby="report-cards-title" className="flex flex-col gap-3">
      <h2 id="report-cards-title" className="font-heading text-lg font-bold text-navy">
        {t("title")}
      </h2>
      <ul className="flex flex-col gap-2.5">
        <Row
          id={currentId}
          ready={ready}
          title={t("level", { level: detail.level })}
          text={currentText}
          action={
            ready ? (
              download(detail.enrollmentId, detail.level)
            ) : (
              // Désactivé : l'explication à côté reste lue par les lecteurs d'écran.
              <button
                type="button"
                disabled
                aria-describedby={currentId}
                className={cn(buttonOutline, "cursor-not-allowed text-shell-muted opacity-70")}
              >
                <Download aria-hidden="true" size={16} strokeWidth={1.7} />
                {t("downloadLocked")}
              </button>
            )
          }
        />
        {detail.reportCards.map((card) => (
          <Row
            key={card.enrollmentId}
            id={`report-${card.enrollmentId}`}
            ready
            title={t("level", { level: card.level })}
            text={t("endedOn", {
              date: formatShortDate(card.endedAt, locale),
              letter: card.finalLetter,
              score: card.finalScore,
            })}
            action={download(card.enrollmentId, card.level)}
          />
        ))}
      </ul>
    </section>
  );
}
