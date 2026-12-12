import { useFormatter, useTranslations } from "next-intl";
import { ArrowLink } from "@/components/ArrowLink";
import { classicSessions2027 } from "@/content/sessions";
import { isoToDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

interface CampusSessionsProps {
  /** Campus pré-sélectionné pour le lien « Tester mon niveau ». */
  campusSlug: string;
  headingId?: string;
  /** Dessine les lignes dorées l'une après l'autre, de gauche à droite. */
  animate?: boolean;
}

/** Durée de remplissage d'une ligne (même tempo que le soulignement des liens). */
const LINE_FILL_MS = 550;

/**
 * Bloc « Sessions CALI Classic English 2027 » : page campus et page
 * programme. Composant partagé serveur / client (hooks next-intl, pas d'async).
 */
export function CampusSessions({
  campusSlug,
  headingId = "campus-sessions",
  animate = false,
}: CampusSessionsProps) {
  const t = useTranslations("campusPage");
  const format = useFormatter();
  const dayMonth = (iso: string) =>
    format.dateTime(isoToDate(iso), { day: "numeric", month: "long" });

  return (
    <div className="rounded-3xl bg-navy p-6 text-white md:p-10">
      <h2 id={headingId} className="mb-6 text-title-sm font-extrabold">
        {t("sessionsTitle")}
      </h2>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4">
        {classicSessions2027.map((s, i) => (
          <li key={s.start} className="relative pt-6">
            {/* Rail discret, puis ligne dorée qui le remplit : une ligne après l'autre */}
            {animate && (
              <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-white/12" />
            )}
            <span
              aria-hidden
              className={cn(
                "absolute inset-x-0 top-0 h-[3px] origin-left",
                i % 2 === 0 ? "bg-gold" : "bg-gold-light",
                animate && "animate-draw-line",
              )}
              style={
                animate
                  ? {
                      animationDuration: `${LINE_FILL_MS}ms`,
                      animationDelay: `${i * LINE_FILL_MS}ms`,
                    }
                  : undefined
              }
            />
            <b className="block font-heading text-xl">{dayMonth(s.start)}</b>
            <span className="text-sm text-white/75">
              {t("sessionUntil", { date: dayMonth(s.end) })}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6">
        <span className="text-white/85">
          {t.rich("testPrompt", {
            price: (chunks) => <b className="text-gold-light">{chunks}</b>,
          })}
        </span>
        <ArrowLink
          href={`/inscription/cours?programme=levelTest&campus=${campusSlug}`}
          variant="light"
        >
          {t("testCta")}
        </ArrowLink>
      </div>
    </div>
  );
}
