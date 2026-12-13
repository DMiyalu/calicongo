import { getLocale, getTranslations } from "next-intl/server";
import { focusRing } from "@/components/shell/types";
import { shellCard, shellCardHover } from "@/components/ui/shell-styles";
import { enrollmentTone, StatusCell, StatusPill } from "@/components/ui/Status";
import { Link } from "@/i18n/navigation";
import { formatPeriod, placeCampus, placeLine } from "@/lib/learner-home";
import { cn } from "@/lib/utils";
import type { EnrollmentRow, RowStatus } from "@/server/learner/types";

const statusKey: Record<RowStatus, "active" | "paused" | "done" | "pendingAssignment"> = {
  pending_assignment: "pendingAssignment",
  en_cours: "active",
  suspendu: "paused",
  acheve: "done",
};

/** Ouvre Mes cours sur ce programme ; en attente d'affectation, sa confirmation d'inscription. */
function courseHref(row: EnrollmentRow) {
  const id = encodeURIComponent(row.id);
  return row.status === "pending_assignment"
    ? `/apprenant/inscription/confirmation/${id}`
    : `/apprenant/cours/${id}`;
}

/** Pas encore de classe ni de campus attribués : « — ». */
const NONE = "—";

/**
 * « Mes programmes » : tableau de type monday (ordinateur), une carte par ligne (mobile).
 * Chaque ligne est cliquable : un vrai lien, étiré sur toute la ligne, ouvre Mes cours.
 */
export async function EnrollmentsTable({ rows }: { rows: EnrollmentRow[] }) {
  const t = await getTranslations("home");
  const ts = await getTranslations("status");
  const locale = await getLocale();
  const online = t("online");
  const view = rows.map((row) => {
    const pending = row.status === "pending_assignment";
    return {
      ...row,
      pending,
      href: courseHref(row),
      period: formatPeriod(row.periodStart, row.periodEnd, locale),
      statusLabel: ts(statusKey[row.status]),
      openLabel: t("openEnrollment", { program: row.program, level: row.level }),
      // La classe est nommée par sa salle (« Salle Boston »), sinon par son code.
      group: pending
        ? NONE
        : t("classGroup", { room: row.room ?? "none", classCode: row.classCode }),
      campus: pending ? NONE : placeCampus(row.place, online),
      city: pending ? NONE : (row.place.city ?? NONE),
      campusLine: pending ? NONE : placeLine(row.place, online),
      learners: pending ? NONE : String(row.learnersCount),
    };
  });
  const columns = [
    t("col.level"),
    t("col.class"),
    t("col.campus"),
    t("col.city"),
    t("col.period"),
    t("col.learners"),
    t("col.status"),
  ];
  const cell = "h-11 border-r border-b border-shell-line px-2.5 text-center whitespace-nowrap";

  return (
    <>
      <div className={cn(shellCard, "hidden overflow-hidden lg:flex")}>
        <span aria-hidden="true" className="w-1.5 flex-none bg-glory" />
        <div className="min-w-0 flex-1 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="h-9.5 border-r border-b border-shell-line px-2.5 pl-3.5 text-left text-[13px] font-medium text-shell-muted"
                >
                  {t("col.program")}
                </th>
                {columns.map((label, i) => (
                  <th
                    key={label}
                    scope="col"
                    className={cn(
                      "h-9.5 border-b border-shell-line px-2.5 text-center text-[13px] font-medium text-shell-muted",
                      i < columns.length - 1 && "border-r",
                    )}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="[&>tr:last-child>td]:border-b-0">
              {view.map((row) => (
                <tr
                  key={row.id}
                  className="relative transition-colors duration-200 hover:bg-row-hover has-focus-visible:bg-row-hover"
                >
                  <td className={cn(cell, "pl-3.5 text-left font-medium text-navy")}>
                    <Link
                      href={row.href}
                      aria-label={row.openLabel}
                      className={cn(
                        "after:absolute after:inset-0 after:content-[''] focus-visible:outline-none",
                        "focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-glory",
                      )}
                    >
                      {row.program}
                    </Link>
                  </td>
                  <td className={cell}>{row.level}</td>
                  <td className={cell}>{row.group}</td>
                  <td className={cell}>{row.campus}</td>
                  <td className={cell}>{row.city}</td>
                  <td className={cell}>{row.period}</td>
                  <td className={cell}>{row.learners}</td>
                  <StatusCell tone={enrollmentTone[row.status]}>{row.statusLabel}</StatusCell>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ul className="flex flex-col gap-2.5 lg:hidden">
        {view.map((row) => (
          <li key={row.id}>
            <Link
              href={row.href}
              aria-label={`${row.openLabel} · ${row.statusLabel}`}
              className={cn(
                shellCard,
                shellCardHover,
                "relative flex flex-col gap-3 overflow-hidden py-3.5 pr-3.5 pl-4.5",
                focusRing,
              )}
            >
              <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.25 bg-glory" />
              <span className="flex items-start justify-between gap-3">
                <span className="flex min-w-0 flex-col">
                  <b className="font-heading text-lg text-navy">{row.level}</b>
                  <span className="truncate text-[13px] text-shell-muted">{row.program}</span>
                </span>
                <StatusPill tone={enrollmentTone[row.status]}>{row.statusLabel}</StatusPill>
              </span>
              <span className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                {[
                  [t("col.class"), row.group],
                  [t("col.period"), row.period],
                  [t("col.campus"), row.campusLine],
                  [t("col.learners"), row.learners],
                ].map(([label, value]) => (
                  <span key={label} className="flex min-w-0 flex-col">
                    <span className="text-xs text-shell-muted">{label}</span>
                    <b className="text-sm text-shell-ink">{value}</b>
                  </span>
                ))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
