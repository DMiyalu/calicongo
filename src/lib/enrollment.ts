import { FEW_SEATS_THRESHOLD, RECEIPT_PREFIX } from "@/config/enrollment";
import { COUNTRY_CODE, MSISDN_LOCAL_PATTERN } from "@/config/mobile-money";
import type { Money, Reservation } from "@/server/learner/enrollment-types";

/**
 * Règles et formatage de l'inscription (docs/06-student-enrollment/PROMPT.md §5 et §6).
 * Fonctions pures, sans accès réseau : le service serveur et les composants les partagent.
 */

/* --- Places et réservations -------------------------------------------------------- */

/** La réservation a-t-elle dépassé sa date limite ? (Une réservation à l'instant exact est expirée.) */
export function isExpired(reservation: Pick<Reservation, "expiresAt">, now: Date): boolean {
  return Date.parse(reservation.expiresAt) <= now.getTime();
}

/** Réservation qui retient une place : `held` et non expirée. */
export function isActiveHold(
  reservation: Pick<Reservation, "status" | "expiresAt">,
  now: Date,
): boolean {
  return reservation.status === "held" && !isExpired(reservation, now);
}

/**
 * Places restantes d'un créneau = capacité − inscriptions payées − réservations `held`
 * non expirées. `excludeReservationId` : la réservation que l'apprenant est en train de
 * remplacer ne compte pas contre lui. Jamais négatif.
 */
export function remainingSeats(input: {
  capacity: number;
  paidEnrollments: number;
  holds: readonly Pick<Reservation, "id" | "status" | "expiresAt">[];
  now: Date;
  excludeReservationId?: string | undefined;
}): number {
  const held = input.holds.filter(
    (r) => r.id !== input.excludeReservationId && isActiveHold(r, input.now),
  ).length;
  return Math.max(0, input.capacity - input.paidEnrollments - held);
}

export type Availability = "ok" | "few" | "full";

/** Pastille de disponibilité : complet à 0, « peu de places » jusqu'au seuil inclus. */
export function availability(remaining: number, threshold = FEW_SEATS_THRESHOLD): Availability {
  if (remaining <= 0) return "full";
  return remaining <= threshold ? "few" : "ok";
}

/** Secondes restantes avant `expiresAt` (0 si dépassé). */
export function secondsLeft(expiresAt: string, now: Date): number {
  return Math.max(0, Math.ceil((Date.parse(expiresAt) - now.getTime()) / 1000));
}

/** Compte à rebours « mm:ss ». */
export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/* --- Numéro de mobile money -------------------------------------------------------- */

/** 9 chiffres après +243, sans 0 initial. Les préfixes des opérateurs ne bloquent pas. */
export function isValidMsisdn(local: string): boolean {
  return MSISDN_LOCAL_PATTERN.test(local);
}

/**
 * Partie locale d'un numéro saisi : espaces, tirets et points retirés, puis +243, 00243
 * ou 243 en tête, puis le 0 initial (« 0812345678 » → « 812345678 »). null si invalide.
 */
export function normalizeMsisdn(input: string): string | null {
  let digits = input.replace(/[\s\-.()]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("00243")) digits = digits.slice(5);
  else if (digits.startsWith("243") && digits.length === 12) digits = digits.slice(3);
  if (digits.length === 10 && digits.startsWith("0")) digits = digits.slice(1);
  return isValidMsisdn(digits) ? digits : null;
}

/** Numéro complet E.164 : « +243812345678 ». */
export function toE164(local: string): string {
  return `${COUNTRY_CODE}${local}`;
}

/** Affichage : « 81 234 5678 » (avec l'indicatif si `withCode`). */
export function formatMsisdn(numberOrE164: string, withCode = false): string {
  const local = numberOrE164.startsWith(COUNTRY_CODE)
    ? numberOrE164.slice(COUNTRY_CODE.length)
    : numberOrE164;
  const pretty = `${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5)}`.trim();
  return withCode ? `${COUNTRY_CODE} ${pretty}` : pretty;
}

/* --- Montants, reçus, canaux --------------------------------------------------------- */

/** « 305 $ » (fr), « $305 » (en) : USD, sans décimales quand le montant est rond. */
export function formatMoney(money: Money, locale: string): string {
  const value = money.amount / 100;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: money.currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export const usd = (dollars: number): Money => ({
  amount: Math.round(dollars * 100),
  currency: "USD",
});

/** Numéro de reçu séquentiel par année : CALI-2026-04821. */
export function receiptNumber(year: number, sequence: number): string {
  return `${RECEIPT_PREFIX}-${year}-${String(sequence).padStart(5, "0")}`;
}

function slug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Canal d'une classe, règle `programme-level-salle` : « classic-level-3-boston ». */
export function classChannelSlug(programSlug: string, level: string, room: string): string {
  return [programSlug, level, room].map(slug).filter(Boolean).join("-");
}

/* --- Parcours ------------------------------------------------------------------------ */

export const STEPS = ["session", "campus", "creneau", "paiement"] as const;
export type Step = (typeof STEPS)[number];

/** Étape lue dans l'URL (`?etape=`), « session » par défaut. */
export function parseStep(value: string | null | undefined): Step {
  return STEPS.find((s) => s === value) ?? "session";
}

export function stepIndex(step: Step): number {
  return STEPS.indexOf(step);
}

/**
 * Étape réellement affichable selon les choix faits : on ne saute pas une étape dont le
 * choix manque (URL modifiée à la main, place perdue…).
 */
export function reachableStep(
  wanted: Step,
  done: { session: boolean; campus: boolean; slot: boolean; reservation: boolean },
): Step {
  const ok: Record<Step, boolean> = {
    session: true,
    campus: done.session,
    creneau: done.session && done.campus,
    paiement: done.session && done.campus && done.slot && done.reservation,
  };
  for (let i = stepIndex(wanted); i > 0; i--) {
    const step = STEPS[i] as Step;
    if (ok[step]) return step;
  }
  return "session";
}

/** Mois d'une session, pour « Session de février 2027 » et le récapitulatif. */
export function sessionMonth(start: string, locale: string): string {
  const [y, m] = start.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, 1)));
}

/**
 * Dates d'une session : « 8 févr. – 17 avr. 2027 ». Rendu par le serveur puis le
 * navigateur : les versions d'ICU de Node et de Chrome n'utilisent pas les mêmes espaces
 * (fines ou insécables) autour du tiret de `formatRange`, d'où l'erreur d'hydratation. On les
 * ramène toutes à une espace simple.
 */
export function formatSessionDates(start: string, end: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
    .formatRange(new Date(`${start}T00:00:00Z`), new Date(`${end}T00:00:00Z`))
    .replace(/[\u00a0\u2009\u202f]/g, " ");
}

/** Le français élide « de » devant une voyelle : « Session d’avril 2027 ». */
export function elides(word: string): boolean {
  return /^[aeiouàâéèêîïôûœ]/i.test(word);
}

/**
 * URL d'une étape du parcours (sans locale) : l'étape et les choix sont dans l'URL, pour
 * que le Retour du navigateur ramène à l'étape précédente.
 */
export function flowHref(
  programId: string,
  step: Step,
  choices: {
    sessionId?: string | null;
    city?: string | null;
    campusId?: string | null;
    slotId?: string | null;
  } = {},
): string {
  const q = new URLSearchParams({ programme: programId });
  if (choices.sessionId) q.set("session", choices.sessionId);
  if (step !== "session" && choices.city) q.set("ville", choices.city);
  if ((step === "creneau" || step === "paiement") && choices.campusId) {
    q.set("campus", choices.campusId);
  }
  if (step === "paiement" && choices.slotId) q.set("creneau", choices.slotId);
  q.set("etape", step);
  return `/apprenant/inscription?${q.toString()}`;
}
