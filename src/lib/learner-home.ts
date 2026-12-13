import type {
  ChatFeedItem,
  EnrollmentRow,
  FeedItem,
  LearnerHome,
  NextSession,
  NotificationFeedItem,
  Place,
  ProgramOffer,
  RawEnrollment,
  RowStatus,
} from "@/server/learner/types";
import { isoToDate } from "./dates";

/**
 * Règles et formatage de l'accueil Apprenant (docs/03-layout-student-home/PROMPT.md §5).
 * Fonctions pures, sans accès réseau : le service serveur (src/server/learner/home.ts)
 * les applique aux données de l'adaptateur.
 */

/* --- Règles ------------------------------------------------------------------------ */

const STATUS_RANK: Record<RowStatus, number> = {
  en_cours: 0,
  pending_assignment: 1,
  suspendu: 2,
  acheve: 3,
};

/** En cours, En attente d'affectation, puis Suspendu, puis Achevé ; à statut égal, du plus récent au plus ancien. */
export function sortEnrollments<T extends EnrollmentRow>(rows: readonly T[]): T[] {
  return [...rows].sort(
    (a, b) =>
      STATUS_RANK[a.status] - STATUS_RANK[b.status] || b.periodStart.localeCompare(a.periodStart),
  );
}

/**
 * Séance future la plus proche, tous programmes confondus, parmi les inscriptions en
 * cours. Les séances annulées sont exclues ; une séance en ligne n'a pas de salle.
 */
export function pickNextSession(
  enrollments: readonly RawEnrollment[],
  now: Date,
): NextSession | null {
  let best: {
    enrollment: RawEnrollment;
    start: number;
    slot: RawEnrollment["sessions"][number];
  } | null = null;
  for (const enrollment of enrollments) {
    if (enrollment.status !== "en_cours") continue;
    for (const slot of enrollment.sessions) {
      const start = Date.parse(slot.start);
      if (slot.cancelled || Number.isNaN(start) || start <= now.getTime()) continue;
      if (!best || start < best.start) best = { enrollment, start, slot };
    }
  }
  if (!best) return null;
  const { enrollment: e, slot } = best;
  return {
    enrollmentId: e.id,
    program: e.program,
    level: e.level,
    classCode: e.classCode,
    place: e.place,
    room: e.place.online ? null : slot.room,
    classRoom: e.place.online ? null : e.room,
    start: slot.start,
    end: slot.end,
    timeZone: e.timeZone,
  };
}

/**
 * Fil des annonces : notifications de l'apprenant et dernier message de chaque canal,
 * du plus récent au plus ancien, limité à `limit` éléments. `feedUnread` compte les
 * non-lus de ce fil.
 */
export function buildFeed(
  notifications: readonly NotificationFeedItem[],
  messages: readonly ChatFeedItem[],
  limit = 5,
): { feed: FeedItem[]; feedUnread: number } {
  const feed = [...notifications, ...messages]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, limit);
  return { feed, feedUnread: feed.filter((item) => item.unread).length };
}

function toRow(e: RawEnrollment): EnrollmentRow {
  return {
    id: e.id,
    program: e.program,
    level: e.level,
    classCode: e.classCode,
    room: e.room,
    place: e.place,
    periodStart: e.periodStart,
    periodEnd: e.periodEnd,
    learnersCount: e.learnersCount,
    status: e.status,
  };
}

/** Assemble l'accueil : « inscrit » dès une inscription, quel que soit son statut. */
export function buildLearnerHome(
  input: {
    enrollments: readonly RawEnrollment[];
    notifications: readonly NotificationFeedItem[];
    messages: readonly ChatFeedItem[];
    offers: readonly ProgramOffer[];
  },
  now: Date,
): LearnerHome {
  const unreadNotifications = input.notifications.filter((n) => n.unread).length;
  if (input.enrollments.length === 0) {
    return { state: "sans_programme", programs: [...input.offers], unreadNotifications };
  }
  const sorted = sortEnrollments(input.enrollments);
  const active = sorted.filter((e) => e.status === "en_cours");
  const first = active[0];
  return {
    state: "inscrit",
    nextSession: pickNextSession(input.enrollments, now),
    enrollments: sorted.map(toRow),
    ...buildFeed(input.notifications, input.messages),
    activeCount: active.length,
    unreadNotifications,
    current: first ? { program: first.shortProgram, level: first.level } : null,
  };
}

/* --- Formatage (langue active, fuseau du campus) ------------------------------------ */

/** Fuseau par défaut : Kinshasa (UTC+1). Lubumbashi : « Africa/Lubumbashi » (UTC+2). */
export const DEFAULT_TIME_ZONE = "Africa/Kinshasa";

/** Fuseau de l'apprenant (date du jour, heures du fil) : celui de sa prochaine séance. */
export function learnerTimeZone(home: LearnerHome): string {
  return home.state === "inscrit" && home.nextSession
    ? home.nextSession.timeZone
    : DEFAULT_TIME_ZONE;
}

function capitalize(text: string, locale: string): string {
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

/** Jour calendaire (AAAA-MM-JJ) d'un instant dans un fuseau. */
export function dayKey(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** « 08:00 » (24 h en français, « 08:00 AM » en anglais). */
export function formatTime(iso: string, locale: string, timeZone: string): string {
  return new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone }).format(
    new Date(iso),
  );
}

/** « 08:00 – 09:50 ». */
export function formatTimeRange(
  start: string,
  end: string,
  locale: string,
  timeZone: string,
): string {
  return `${formatTime(start, locale, timeZone)} – ${formatTime(end, locale, timeZone)}`;
}

/** « Lundi 14 décembre » / « Monday, December 14 ». */
export function formatLongDay(date: Date | string, locale: string, timeZone: string): string {
  const value = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone,
  }).format(new Date(date));
  return capitalize(value, locale);
}

/** Tuile de date : « LUN. » / « 14 » / « DÉC. ». */
export function dateTile(
  iso: string,
  locale: string,
  timeZone: string,
): { weekday: string; day: string; month: string } {
  const date = new Date(iso);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(date);
  return {
    weekday: part({ weekday: "short" }).toLocaleUpperCase(locale),
    day: part({ day: "numeric" }),
    month: part({ month: "short" }).toLocaleUpperCase(locale),
  };
}

/** Date calendaire (AAAA-MM-JJ) courte : « 23 nov. ». */
function shortDate(isoDay: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(isoToDate(isoDay));
}

/** Période d'une session : « 23 nov. – 30 janv. », sans l'année. */
export function formatPeriod(start: string, end: string, locale: string): string {
  return `${shortDate(start, locale)} – ${shortDate(end, locale)}`;
}

/** Date de test : « Samedi 19 déc. ». */
export function formatTestDate(isoDay: string, locale: string): string {
  const value = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(isoToDate(isoDay));
  return capitalize(value, locale);
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * Heure relative du fil : l'heure le jour même (« 10:42 »), « Hier », le jour abrégé
 * dans la semaine (« Jeu. »), puis la date courte (« 5 déc. »).
 */
export function formatRelative(iso: string, now: Date, locale: string, timeZone: string): string {
  const date = new Date(iso);
  const day = dayKey(date, timeZone);
  if (day === dayKey(now, timeZone)) return formatTime(iso, locale, timeZone);
  if (day === dayKey(new Date(now.getTime() - DAY), timeZone)) {
    const yesterday = new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-1, "day");
    return capitalize(yesterday, locale);
  }
  if (now.getTime() - date.getTime() < 6 * DAY) {
    const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone }).format(date);
    return capitalize(weekday, locale);
  }
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone }).format(date);
}

/** Campus d'une ligne : le campus, ou « En ligne (Zoom) ». */
export function placeCampus(place: Place, onlineLabel: string): string {
  return place.online ? onlineLabel : place.campus;
}

/** « Gombe · Kinshasa », ou « En ligne (Zoom) ». */
export function placeLine(place: Place, onlineLabel: string): string {
  if (place.online) return onlineLabel;
  return place.city ? `${place.campus} · ${place.city}` : place.campus;
}

/**
 * Campus et villes d'une offre, groupés par ville dans l'ordre reçu :
 * « Gombe, Limete, Pigeon, Kinkole (Kinshasa) · Lubumbashi · En ligne via Zoom ».
 * Un campus qui porte le nom de sa ville n'est cité qu'une fois.
 */
export function formatPlaces(places: readonly Place[], onlineLabel: string): string {
  const groups = new Map<string, string[]>();
  let online = false;
  for (const place of places) {
    if (place.online) {
      online = true;
      continue;
    }
    const city = place.city ?? "";
    const campuses = groups.get(city) ?? [];
    campuses.push(place.campus);
    groups.set(city, campuses);
  }
  const parts = [...groups].map(([city, campuses]) => {
    if (!city) return campuses.join(", ");
    if (campuses.length === 1 && campuses[0] === city) return city;
    return `${campuses.join(", ")} (${city})`;
  });
  if (online) parts.push(onlineLabel);
  return parts.join(" · ");
}

/** Montant des frais, ou « [PRIX] » tant que l'école ne l'a pas fixé. */
export function formatAmount(amount: number | null, locale: string): string {
  return amount === null ? "[PRIX]" : new Intl.NumberFormat(locale).format(amount);
}
