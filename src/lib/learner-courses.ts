import type { GradingConfig } from "@/config/grading";
import type {
  ApiAverage,
  Assessment,
  AssessmentKey,
  CourseDetail,
  CourseSummary,
  CourseView,
  CourseWeek,
  WeekDay,
  WeekStatus,
} from "@/server/learner/course-types";
import type { EnrollmentStatus } from "@/server/learner/types";
import { isoToDate } from "./dates";
import { dayKey } from "./learner-home";

/**
 * Règles et formatage de « Mes cours » (docs/04-student-courses/PROMPT.md §6).
 * Fonctions pures, sans accès réseau : le service serveur (src/server/learner/courses.ts)
 * les applique aux données de l'adaptateur. Les règles à confirmer par l'école sont dans
 * src/config/grading.ts et passées en paramètre.
 */

/* --- Choix du cours ----------------------------------------------------------------- */

const STATUS_RANK: Record<EnrollmentStatus, number> = { en_cours: 0, suspendu: 1, acheve: 2 };

/** En cours, puis Suspendu, puis Achevé ; à statut égal, du plus récent au plus ancien. */
export function sortCourses(list: readonly CourseSummary[]): CourseSummary[] {
  return [...list].sort(
    (a, b) =>
      STATUS_RANK[a.status] - STATUS_RANK[b.status] || b.periodStart.localeCompare(a.periodStart),
  );
}

/** Cours par défaut : la première inscription en cours, sinon la plus récente. */
export function defaultCourseId(list: readonly CourseSummary[]): string | null {
  const active = sortCourses(list.filter((c) => c.status === "en_cours"))[0];
  if (active) return active.enrollmentId;
  const recent = [...list].sort((a, b) => b.periodStart.localeCompare(a.periodStart))[0];
  return recent?.enrollmentId ?? null;
}

/* --- Semaines, présence, notes ------------------------------------------------------ */

/** « Terminée » si la fin est passée, « En cours » si aujourd'hui est dedans, sinon « À venir ». */
export function weekStatus(
  week: Pick<CourseWeek, "start" | "end">,
  now: Date,
  timeZone: string,
): WeekStatus {
  const today = dayKey(now, timeZone);
  if (week.end < today) return "done";
  if (week.start <= today) return "current";
  return "upcoming";
}

/**
 * Présence = séances présentes (+ retards si la règle le dit) ÷ séances passées non
 * annulées. Une séance « passée » a une date ≤ aujourd'hui et un état saisi.
 */
export function attendanceRate(
  weeks: readonly Pick<CourseWeek, "sessions">[],
  now: Date,
  timeZone: string,
  lateCountsAsPresent: boolean,
): { rate: number; attended: number; counted: number } | null {
  const today = dayKey(now, timeZone);
  let attended = 0;
  let counted = 0;
  for (const week of weeks) {
    for (const session of week.sessions) {
      const state = session.attendance;
      if (session.date > today || state === "upcoming" || state === "cancelled") continue;
      counted += 1;
      if (state === "present" || (state === "late" && lateCountsAsPresent)) attended += 1;
    }
  }
  if (counted === 0) return null;
  return { rate: Math.round((attended / counted) * 100), attended, counted };
}

/** Arrondi à 0,1. */
function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Moyenne des notes hebdomadaires saisies (les null sont ignorés), arrondie à 0,1. */
export function weeklyMean(values: readonly (number | null)[]): number | null {
  const given = values.filter((v): v is number => v !== null);
  if (given.length === 0) return null;
  return round1(given.reduce((sum, v) => sum + v, 0) / given.length);
}

/** Lettre d'une note sur 100 : la première ligne de l'échelle dont le seuil est atteint. */
export function letterFor(score: number, scale: GradingConfig["scale"]): string {
  const sorted = [...scale].sort((a, b) => b.min - a.min);
  return sorted.find((row) => score >= row.min)?.letter ?? sorted[sorted.length - 1]?.letter ?? "";
}

/**
 * Moyenne du niveau. Celle de l'API est reprise telle quelle. Sinon : moyenne pondérée
 * des évaluations publiées (poids renormalisés), arrondie à l'unité. Finale une fois
 * toutes les évaluations publiées.
 */
export function courseAverage(
  assessments: readonly Assessment[],
  apiAverage: ApiAverage | null | undefined,
  grading: Pick<GradingConfig, "weights" | "scale">,
): { score: number; letter: string; final: boolean } | null {
  if (apiAverage) return { ...apiAverage };
  let total = 0;
  let weights = 0;
  for (const a of assessments) {
    if (!a.published || a.score === null) continue;
    const weight = grading.weights[a.key];
    total += a.score * weight;
    weights += weight;
  }
  if (weights === 0) return null;
  const score = Math.round(total / weights);
  const final = assessments.length > 0 && assessments.every((a) => a.published);
  return { score, letter: letterFor(score, grading.scale), final };
}

/**
 * Avancement : `current` = la semaine en cours ; entre deux semaines, la prochaine ;
 * le total pour un cours achevé ou terminé. `done` = semaines terminées (barre verte).
 */
export function courseProgress(
  statuses: readonly WeekStatus[],
  status: EnrollmentStatus,
): { current: number; done: number; total: number } {
  const total = statuses.length;
  if (status === "acheve") return { current: total, done: total, total };
  const done = statuses.filter((s) => s === "done").length;
  const open = statuses.findIndex((s) => s !== "done");
  return { current: open === -1 ? total : open + 1, done, total };
}

/** Assemble la vue d'un cours : un seul objet, partagé par les deux onglets. */
export function buildCourseView(
  detail: CourseDetail,
  now: Date,
  grading: GradingConfig,
): CourseView {
  const tz = detail.timezone;
  const weeks = detail.weeks.map((week) => ({ ...week, status: weekStatus(week, now, tz) }));
  const assessmentLetters: Partial<Record<AssessmentKey, string>> = {};
  for (const a of detail.assessments) {
    if (!a.published || a.score === null) continue;
    assessmentLetters[a.key] = a.letter ?? letterFor(a.score, grading.scale);
  }
  return {
    detail,
    weeks,
    attendance: attendanceRate(detail.weeks, now, tz, grading.lateCountsAsPresent),
    participation: weeklyMean(detail.weeks.map((w) => w.participation)),
    homework: weeklyMean(detail.weeks.map((w) => w.homework)),
    average: courseAverage(detail.assessments, detail.average, grading),
    assessmentLetters,
    progress: courseProgress(
      weeks.map((w) => w.status),
      detail.status,
    ),
    reportCardReady: detail.assessments.some((a) => a.key === "final" && a.published),
  };
}

/* --- Formatage (langue active) ------------------------------------------------------ */

function capitalize(text: string, locale: string): string {
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

/** Nombre décimal selon la langue : « 3,8 » en français, « 3.8 » en anglais. */
export function formatDecimal(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);
}

/** « 4,5 / 5 », « 84 / 100 ». */
export function formatScore(value: number, locale: string, max = 5): string {
  return `${formatDecimal(value, locale)} / ${max}`;
}

/** « 90 % » / « 90% ». */
export function formatPercent(rate: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "percent" }).format(rate / 100);
}

const fmt = (locale: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });

/** Le 1er du mois en français : « 1er janv. ». */
function withOrdinal(text: string, isoDay: string, locale: string): string {
  if (!locale.startsWith("fr") || !isoDay.endsWith("-01")) return text;
  return text.replace(/(^|\s)1(?=\s|$)/, (_, space: string) => `${space}1er`);
}

/** Date courte : « 11 déc. », « 1er janv. » / « Dec 11 ». */
export function formatShortDate(isoDay: string, locale: string): string {
  const text = fmt(locale, { day: "numeric", month: "short" }).format(isoToDate(isoDay));
  return withOrdinal(text, isoDay, locale);
}

/** Dates d'une semaine : « 23 – 27 nov. », « 30 nov. – 4 déc. » / « Nov 23 – 27 ». */
export function formatDayRange(start: string, end: string, locale: string): string {
  if (start.slice(0, 7) !== end.slice(0, 7)) {
    return `${formatShortDate(start, locale)} – ${formatShortDate(end, locale)}`;
  }
  const dayOnly = (iso: string) =>
    withOrdinal(fmt(locale, { day: "numeric" }).format(isoToDate(iso)), iso, locale);
  // Ordre jour-mois (français) ou mois-jour (anglais), lu dans le format de la langue.
  const parts = fmt(locale, { day: "numeric", month: "short" }).formatToParts(isoToDate(start));
  const monthFirst =
    parts.findIndex((p) => p.type === "month") < parts.findIndex((p) => p.type === "day");
  return monthFirst
    ? `${formatShortDate(start, locale)} – ${dayOnly(end)}`
    : `${dayOnly(start)} – ${formatShortDate(end, locale)}`;
}

/** Un lundi de référence (23 nov. 2026) : libellés des jours de la semaine. */
const WEEKDAY_REF: Record<WeekDay, string> = {
  mon: "2026-11-23",
  tue: "2026-11-24",
  wed: "2026-11-25",
  thu: "2026-11-26",
  fri: "2026-11-27",
  sat: "2026-11-28",
};

/** Jour abrégé sans point : « Lun », « Mon ». */
export function shortWeekday(day: WeekDay, locale: string): string {
  const text = fmt(locale, { weekday: "short" }).format(isoToDate(WEEKDAY_REF[day]));
  return capitalize(text.replace(/\.$/, ""), locale);
}

/** Heure de vacation HH:mm : « 08:00 » en français, « 08:00 AM » en anglais. */
export function formatClock(hhmm: string, locale: string): string {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  return fmt(locale, { hour: "2-digit", minute: "2-digit" }).format(
    new Date(Date.UTC(2026, 0, 1, h, m)),
  );
}

/** Horaire de la vacation : « Lun · Mer · Ven · 08:00 – 09:50 ». */
export function formatSchedule(schedule: CourseDetail["schedule"], locale: string): string {
  const days = schedule.days.map((d) => shortWeekday(d, locale)).join(" · ");
  return `${days} · ${formatClock(schedule.start, locale)} – ${formatClock(schedule.end, locale)}`;
}

/** Jours des séances, en minuscules : « lun · mer · ven » (en-tête de colonne). */
export function formatScheduleDays(days: readonly WeekDay[], locale: string): string {
  return days.map((d) => shortWeekday(d, locale).toLocaleLowerCase(locale)).join(" · ");
}

/** Initiale du jour d'une séance : L, M, V (français) ; M, W, F (anglais). */
export function dayInitial(isoDay: string, locale: string): string {
  return fmt(locale, { weekday: "narrow" }).format(isoToDate(isoDay)).toLocaleUpperCase(locale);
}

/** Jour complet d'une séance : « Mercredi 2 déc. » / « Wednesday, Dec 2 ». */
export function formatSessionDay(isoDay: string, locale: string): string {
  const text = fmt(locale, { weekday: "long", day: "numeric", month: "short" }).format(
    isoToDate(isoDay),
  );
  return capitalize(withOrdinal(text, isoDay, locale), locale);
}
