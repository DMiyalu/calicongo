import { randomUUID } from "node:crypto";
import { HOLD_MINUTES } from "@/config/enrollment";
import { OPERATORS, type Operator } from "@/config/mobile-money";
import { levelPriceCents } from "@/config/pricing";
import {
  classChannelSlug,
  isActiveHold,
  isValidMsisdn,
  receiptNumber,
  remainingSeats,
  toE164,
} from "@/lib/enrollment";
import type { PaymentEvent, PaymentProvider } from "@/server/payments/provider";
import {
  type EnrollmentStore,
  type EnrollmentTx,
  lockKey,
  type StoredSlot,
} from "./enrollment-store";
import type {
  CampusOption,
  ConfirmationView,
  Enrollment,
  EnrollmentFlow,
  EnrollmentResult,
  FlowChoices,
  LevelGrant,
  Payment,
  PaymentMethod,
  PaymentStatusView,
  PaymentSummary,
  PaymentView,
  Recap,
  Receipt,
  Reservation,
  ReservationView,
  SlotOption,
} from "./enrollment-types";

/**
 * Règles SERVEUR de l'inscription (docs/06-student-enrollment/PROMPT.md §4 à §7),
 * indépendantes de Next : level accordé, places, réservation de 20 min, paiement,
 * webhook, reçu, affectation. Chaque fonction revérifie la session et la propriété des
 * données ; le client n'envoie jamais de montant.
 *
 * Concurrence : toute écriture sur une réservation (et ses paiements, son inscription) se
 * fait sous le verrou de SON créneau (`slot:<id>`). Les lectures sans verrou traitent une
 * réservation `held` dépassée comme expirée ; elle passe à `expired` à la prochaine
 * transaction sur son créneau (vérification paresseuse) ou via `expireHolds()`.
 */

export interface EnrollmentDeps {
  /** Apprenant connecté, ou null. */
  currentUser: () => Promise<string | null>;
  store: EnrollmentStore;
  provider: () => PaymentProvider;
  now?: () => Date;
  newId?: () => string;
  /** AUTO_ASSIGN (src/config/enrollment.ts). */
  autoAssignEnabled?: boolean;
  /** Stratégie de répartition automatique : null laisse l'inscription en attente. */
  autoAssign?: (enrollment: Enrollment) => Promise<{ classId: string; roomName: string } | null>;
  /** Ajout de l'apprenant au canal de sa classe (module 05). */
  joinClassChannel?: (input: {
    learnerId: string;
    slug: string;
    program: string;
    level: string;
    room: string;
    campus: string;
    city: string;
    timeZone: string;
  }) => Promise<void>;
}

/** Stratégie par défaut : non implémentée, l'inscription reste en attente d'affectation. */
export function autoAssign(_enrollment: Enrollment): Promise<null> {
  return Promise.resolve(null);
}

const ok = <T>(data: T): EnrollmentResult<T> => ({ ok: true, data });
const fail = <T>(
  error: Exclude<EnrollmentResult<T>, { ok: true }>["error"],
): EnrollmentResult<T> => ({ ok: false, error });

const HOLD_MS = HOLD_MINUTES * 60 * 1000;

export type PaymentOutcome =
  | { outcome: "unknown" }
  | { outcome: "noop"; enrollmentId: string | null }
  | { outcome: "failed" }
  | { outcome: "enrolled"; enrollmentId: string }
  | { outcome: "refund" };

export interface FlowParams {
  programId: string;
  sessionId?: string | null | undefined;
  city?: string | null | undefined;
  campusId?: string | null | undefined;
  slotId?: string | null | undefined;
}

/** Année du reçu, dans le fuseau du campus. */
function yearIn(date: Date, timeZone: string): number {
  return Number(new Intl.DateTimeFormat("en-CA", { year: "numeric", timeZone }).format(date));
}

function summary(p: Payment): PaymentSummary {
  return {
    id: p.id,
    method: p.method,
    operator: p.operator,
    msisdn: p.msisdn,
    status: p.status,
    failureReason: p.failureReason,
    refund: p.refund,
  };
}

export function createEnrollmentService(deps: EnrollmentDeps) {
  const now = deps.now ?? (() => new Date());
  const newId = deps.newId ?? (() => randomUUID());
  const { store } = deps;

  /* --- Lectures communes ----------------------------------------------------------- */

  /** Dernier level accordé pour ce programme qui n'a pas encore d'inscription payée. */
  function currentGrant(tx: EnrollmentTx, learnerId: string, programId: string): LevelGrant | null {
    const paid = new Set(
      tx
        .enrollmentsOf(learnerId)
        .filter((e) => e.programId === programId)
        .map((e) => e.levelId),
    );
    return tx.grants(learnerId, programId).find((g) => !paid.has(g.levelId)) ?? null;
  }

  function levelLabel(tx: EnrollmentTx, programId: string, levelId: string): string {
    return tx.program(programId)?.levelLabels.find((l) => l.id === levelId)?.label ?? levelId;
  }

  function slotRemaining(tx: EnrollmentTx, slot: StoredSlot, excludeId?: string): number {
    return remainingSeats({
      capacity: slot.capacity,
      paidEnrollments: tx.enrollmentsOnSlot(slot.id),
      holds: tx.heldOnSlot(slot.id),
      now: now(),
      excludeReservationId: excludeId,
    });
  }

  function slotOption(tx: EnrollmentTx, slot: StoredSlot, excludeId?: string): SlotOption {
    return {
      id: slot.id,
      period: slot.period,
      days: slot.days,
      start: slot.start,
      end: slot.end,
      remaining: slotRemaining(tx, slot, excludeId),
    };
  }

  function campusOptions(tx: EnrollmentTx, sessionId: string, excludeId?: string): CampusOption[] {
    return tx.campusesForSession(sessionId).map((c) => ({
      id: c.id,
      name: c.name,
      address: c.address,
      city: c.city,
      ...(c.online ? { online: true } : {}),
      timeZone: c.timeZone,
      remaining: tx
        .slots(sessionId, c.id)
        .reduce((sum, slot) => sum + slotRemaining(tx, slot, excludeId), 0),
    }));
  }

  function recapOf(
    tx: EnrollmentTx,
    programId: string,
    levelId: string,
    choices: { sessionId: string | null; campusId: string | null; slotId: string | null },
    excludeId?: string,
  ): Recap {
    const program = tx.program(programId);
    const session = choices.sessionId ? tx.session(choices.sessionId) : null;
    const campus = choices.campusId ? tx.campus(choices.campusId) : null;
    const slot = choices.slotId ? tx.slot(choices.slotId) : null;
    return {
      program: program?.name ?? programId,
      shortProgram: program?.shortName ?? programId,
      level: levelLabel(tx, programId, levelId),
      session: session
        ? {
            id: session.id,
            start: session.start,
            end: session.end,
            weeks: session.weeks,
            open: session.open,
          }
        : null,
      campus: campus ? { name: campus.name, city: campus.city, timeZone: campus.timeZone } : null,
      slot: slot ? slotOption(tx, slot, excludeId) : null,
      price: { amount: levelPriceCents(programId) ?? 0, currency: "USD" },
    };
  }

  function reservationView(tx: EnrollmentTx, r: Reservation): ReservationView {
    const last = tx.paymentsOf(r.id).at(-1);
    return {
      id: r.id,
      sessionId: r.sessionId,
      campusId: r.campusId,
      slotId: r.slotId,
      expiresAt: r.expiresAt,
      payment: last ? summary(last) : null,
    };
  }

  /** Passe à `expired` les réservations dépassées d'un créneau (sous son verrou). */
  function expireSlot(tx: EnrollmentTx, slotId: string) {
    for (const r of tx.heldOnSlot(slotId)) {
      if (!isActiveHold(r, now())) tx.saveReservation({ ...r, status: "expired" });
    }
  }

  async function ownedReservation(learnerId: string, reservationId: string) {
    const r = await store.transaction([], (tx) => tx.reservation(reservationId));
    return r && r.learnerId === learnerId ? r : null;
  }

  /* --- Événement de paiement (webhook, vérification, retour carte) ------------------ */

  async function applyPaymentEvent(event: PaymentEvent): Promise<PaymentOutcome> {
    const found = await store.transaction([], (tx) => {
      const byRef = tx.paymentByProviderRef(event.providerRef);
      // Webhook arrivé avant l'enregistrement de providerRef : paiement en attente de la réservation.
      const payment =
        byRef ??
        tx
          .paymentsOf(event.reference)
          .filter((p) => p.status === "pending" && !p.providerRef)
          .at(-1) ??
        null;
      const reservation = payment ? tx.reservation(payment.reservationId) : null;
      const campus = reservation ? tx.campus(reservation.campusId) : null;
      return payment && reservation ? { paymentId: payment.id, reservation, campus } : null;
    });
    if (!found) return { outcome: "unknown" };

    const year = yearIn(now(), found.campus?.timeZone ?? "Africa/Kinshasa");
    const result = await store.transaction(
      [lockKey.slot(found.reservation.slotId), lockKey.receipt(year)],
      (tx): { outcome: PaymentOutcome; enrollment: Enrollment | null } => {
        const payment = tx.payment(found.paymentId);
        const r = tx.reservation(found.reservation.id);
        if (!payment || !r) return { outcome: { outcome: "unknown" }, enrollment: null };
        const at = now().toISOString();

        // Rejeu : déjà traité.
        const already = tx.enrollmentByPayment(payment.id);
        if (payment.status === "succeeded" || already) {
          return {
            outcome: { outcome: "noop", enrollmentId: already?.id ?? null },
            enrollment: null,
          };
        }

        if (event.status === "failed") {
          if (payment.status === "failed") {
            return { outcome: { outcome: "noop", enrollmentId: null }, enrollment: null };
          }
          tx.savePayment({
            ...payment,
            status: "failed",
            providerRef: payment.providerRef ?? event.providerRef,
            failureReason: event.reason,
            updatedAt: at,
          });
          return { outcome: { outcome: "failed" }, enrollment: null };
        }

        // Paiement réussi : l'argent est reçu, quel que soit l'état de la réservation.
        const paid: Payment = {
          ...payment,
          status: "succeeded",
          providerRef: payment.providerRef ?? event.providerRef,
          updatedAt: at,
        };
        const program = tx.program(r.programId);
        const level = levelLabel(tx, r.programId, r.levelId);
        const slot = tx.slot(r.slotId);
        const seatFree =
          isActiveHold(r, now()) || (slot ? slotRemaining(tx, slot, r.id) > 0 : false);
        const duplicate = tx.enrollmentFor(r.learnerId, r.programId, r.sessionId);

        if (duplicate || !seatFree) {
          tx.savePayment({ ...paid, refund: "to_refund" });
          if (r.status === "held") tx.saveReservation({ ...r, status: "expired" });
          tx.notify({
            id: `notif-${newId()}`,
            learnerId: r.learnerId,
            kind: "refund_pending",
            text: duplicate
              ? `Paiement reçu en double pour ${program?.name ?? ""}, ${level}. L’administration va vous rembourser.`
              : `Paiement reçu, mais votre place a été libérée entre-temps et le créneau est complet. L’administration va vous rembourser ou vous proposer un autre créneau.`,
            href: "/apprenant/paiements",
            at,
            unread: true,
          });
          return { outcome: { outcome: "refund" }, enrollment: null };
        }

        const number = receiptNumber(year, tx.nextReceiptSequence(year));
        const enrollment: Enrollment = {
          id: `insc-${newId()}`,
          learnerId: r.learnerId,
          programId: r.programId,
          levelId: r.levelId,
          sessionId: r.sessionId,
          campusId: r.campusId,
          slotId: r.slotId,
          paymentId: payment.id,
          receiptNumber: number,
          status: "pending_assignment",
          classId: null,
          roomName: null,
          createdAt: at,
        };
        const receipt: Receipt = {
          number,
          enrollmentId: enrollment.id,
          paymentId: payment.id,
          learnerId: r.learnerId,
          amount: payment.amount,
          method: payment.method,
          operator: payment.operator,
          issuedAt: at,
        };
        tx.savePayment(paid);
        tx.saveReservation({ ...r, status: "paid" });
        tx.saveEnrollment(enrollment);
        tx.saveReceipt(receipt);
        tx.notify({
          id: `notif-${newId()}`,
          learnerId: r.learnerId,
          kind: "enrollment_confirmed",
          text: `Inscription confirmée : ${program?.name ?? ""}, ${level}. Reçu n° ${number}. Vous serez affecté à une classe et une salle.`,
          href: `/apprenant/inscription/confirmation/${enrollment.id}`,
          at,
          unread: true,
        });
        return { outcome: { outcome: "enrolled", enrollmentId: enrollment.id }, enrollment };
      },
    );

    if (result.enrollment && deps.autoAssignEnabled) {
      const assignment = await (deps.autoAssign ?? autoAssign)(result.enrollment);
      if (assignment) await assignEnrollment(result.enrollment.id, assignment);
    }
    return result.outcome;
  }

  /* --- Affectation (§7) --------------------------------------------------------- */

  /**
   * Affecte une inscription payée à une classe et une salle : appelée par l'espace
   * Administration ou par la répartition automatique. L'inscription passe `en_cours`,
   * l'apprenant rejoint le canal `programme-level-salle` et reçoit une notification.
   */
  async function assignEnrollment(
    enrollmentId: string,
    input: { classId: string; roomName: string },
  ): Promise<EnrollmentResult<Enrollment>> {
    const current = await store.transaction([], (tx) => tx.enrollment(enrollmentId));
    if (!current) return fail("not_found");
    const done = await store.transaction([lockKey.slot(current.slotId)], (tx) => {
      const e = tx.enrollment(enrollmentId);
      if (!e) return null;
      const program = tx.program(e.programId);
      const campus = tx.campus(e.campusId);
      const level = levelLabel(tx, e.programId, e.levelId);
      const updated: Enrollment = {
        ...e,
        status: "en_cours",
        classId: input.classId,
        roomName: input.roomName,
      };
      tx.saveEnrollment(updated);
      tx.notify({
        id: `notif-${newId()}`,
        learnerId: e.learnerId,
        kind: "enrollment_assigned",
        text: `Vous êtes affecté à la salle ${input.roomName} (${program?.name ?? ""}, ${level}). Le canal de votre classe est disponible dans Chats.`,
        href: "/apprenant/chats",
        at: now().toISOString(),
        unread: true,
      });
      return { updated, program, campus, level };
    });
    if (!done) return fail("not_found");
    const { updated, program, campus, level } = done;
    if (program && deps.joinClassChannel) {
      await deps.joinClassChannel({
        learnerId: updated.learnerId,
        slug: classChannelSlug(program.channelPrefix, level, input.roomName),
        program: program.shortName,
        level,
        room: input.roomName,
        campus: campus?.name ?? "",
        city: campus?.city ?? "",
        timeZone: campus?.timeZone ?? "Africa/Kinshasa",
      });
    }
    return ok(updated);
  }

  /** État du paiement pour la page d'attente (lecture seule : le webhook fait foi). */
  async function paymentStatus(paymentId: string): Promise<EnrollmentResult<PaymentStatusView>> {
    const learnerId = await deps.currentUser();
    if (!learnerId) return fail("unauthorized");
    return store.transaction([], (tx) => {
      const p = tx.payment(paymentId);
      const r = p ? tx.reservation(p.reservationId) : null;
      if (!p || !r || p.learnerId !== learnerId) return fail<PaymentStatusView>("not_found");
      return ok({
        status: p.status,
        enrollmentId: tx.enrollmentByPayment(p.id)?.id ?? null,
        failureReason: p.failureReason,
        refund: p.refund,
        expiresAt: r.expiresAt,
      });
    });
  }

  /* --- API du service ------------------------------------------------------------ */

  return {
    /** Tout le parcours pour les choix de l'URL (données des étapes, côté serveur). */
    async getFlow(params: FlowParams): Promise<EnrollmentFlow> {
      const learnerId = await deps.currentUser();
      if (!learnerId) return { kind: "not_found" };
      return store.transaction([], (tx): EnrollmentFlow => {
        const program = tx.program(params.programId);
        if (!program) return { kind: "not_found" };
        const { channelPrefix: _c, levelLabels: _l, ...programInfo } = program;

        const sessions = tx.sessions(program.id).filter((s) => s.open);
        // Déjà inscrit à cette session : la confirmation existante.
        const asked = params.sessionId ?? null;
        const existing = asked ? tx.enrollmentFor(learnerId, program.id, asked) : null;
        if (existing) return { kind: "enrolled", enrollmentId: existing.id };

        const grant = currentGrant(tx, learnerId, program.id);
        if (!grant) return { kind: "no_level", program: programInfo };

        // Réservation en cours, non expirée (la plus récente des sessions ouvertes).
        const hold =
          sessions
            .map((s) => tx.heldFor(learnerId, program.id, s.id))
            .find((r): r is Reservation => !!r && isActiveHold(r, now())) ?? null;
        const exclude = hold?.id;

        const explicit = !!(params.city || params.campusId || params.slotId);
        const fromHold = hold && !explicit && (!asked || asked === hold.sessionId);

        const sessionId =
          (fromHold ? hold.sessionId : null) ??
          sessions.find((s) => s.id === asked)?.id ??
          sessions[0]?.id ??
          null;

        const allCampuses = sessionId ? campusOptions(tx, sessionId, exclude) : [];
        // Seules les villes qui ont un campus pour ce programme et cette session.
        const cities = [...new Set(allCampuses.map((c) => c.city))];
        const wantedCampus = fromHold ? hold.campusId : (params.campusId ?? null);
        const campusCity = allCampuses.find((c) => c.id === wantedCampus)?.city ?? null;
        const city =
          (fromHold ? campusCity : null) ??
          cities.find((c) => c === params.city) ??
          campusCity ??
          cities[0] ??
          null;
        const campus =
          allCampuses.find((c) => c.id === wantedCampus && c.city === city && c.remaining > 0) ??
          null;

        const slots =
          sessionId && campus
            ? tx.slots(sessionId, campus.id).map((s) => slotOption(tx, s, exclude))
            : [];
        const wantedSlot = fromHold ? hold.slotId : (params.slotId ?? null);
        const slot = slots.find((s) => s.id === wantedSlot && s.remaining > 0) ?? null;

        const choices: FlowChoices = {
          sessionId,
          city,
          campusId: campus?.id ?? null,
          slotId: slot?.id ?? null,
        };
        return {
          kind: "flow",
          offer: {
            program: programInfo,
            grantedLevel: { id: grant.levelId, label: grant.label, grantedAt: grant.grantedAt },
            sessions: sessions.map((s) => ({
              id: s.id,
              start: s.start,
              end: s.end,
              weeks: s.weeks,
              open: s.open,
            })),
            price: { amount: levelPriceCents(program.id) ?? 0, currency: "USD" },
          },
          choices,
          cities,
          campuses: allCampuses,
          slots,
          reservation: hold ? reservationView(tx, hold) : null,
          recap: recapOf(tx, program.id, grant.levelId, choices, exclude),
        };
      });
    },

    /**
     * Réserve la place du créneau pendant HOLD_MINUTES (passage Créneau → Paiement), dans
     * une transaction verrouillée sur le créneau : pas de surréservation. Une nouvelle
     * réservation remplace l'ancienne (même apprenant, programme et session).
     */
    async holdSeat(input: {
      programId: string;
      sessionId: string;
      campusId: string;
      slotId: string;
    }): Promise<EnrollmentResult<ReservationView>> {
      const learnerId = await deps.currentUser();
      if (!learnerId) return fail("unauthorized");

      // La réservation à remplacer peut être sur un autre créneau : on verrouille les deux.
      for (let attempt = 0; attempt < 3; attempt++) {
        const previous = await store.transaction([], (tx) =>
          tx.heldFor(learnerId, input.programId, input.sessionId),
        );
        const locks = [lockKey.slot(input.slotId)];
        if (previous) locks.push(lockKey.slot(previous.slotId));

        const result = await store.transaction(
          locks,
          (tx): EnrollmentResult<ReservationView> | "retry" => {
            const old = tx.heldFor(learnerId, input.programId, input.sessionId);
            if (old && old.id !== previous?.id) return "retry";

            const program = tx.program(input.programId);
            const session = tx.session(input.sessionId);
            const slot = tx.slot(input.slotId);
            if (!program || !session || session.programId !== program.id) return fail("invalid");
            if (!slot || slot.sessionId !== session.id || slot.campusId !== input.campusId) {
              return fail("invalid");
            }
            if (!session.open) return fail("closed");
            if (tx.enrollmentFor(learnerId, program.id, session.id)) return fail("enrolled");
            const grant = currentGrant(tx, learnerId, program.id);
            if (!grant) return fail("no_level");
            const price = levelPriceCents(program.id);
            if (price === null) return fail("invalid");

            expireSlot(tx, slot.id);
            if (old && old.slotId !== slot.id) expireSlot(tx, old.slotId);
            const active = old && isActiveHold(old, now()) ? old : null;

            // Paiement lancé : la réservation ne se remplace plus.
            if (active && tx.paymentsOf(active.id).some((p) => p.status === "pending")) {
              return fail("payment_pending");
            }
            // Même créneau, toujours gardé : on reprend la réservation telle quelle.
            if (active && active.slotId === slot.id) return ok(reservationView(tx, active));

            if (slotRemaining(tx, slot, active?.id) <= 0) return fail("full");

            if (active) tx.saveReservation({ ...active, status: "cancelled" });
            const at = now();
            const reservation: Reservation = {
              id: `resa-${newId()}`,
              learnerId,
              programId: program.id,
              sessionId: session.id,
              levelId: grant.levelId,
              campusId: input.campusId,
              slotId: slot.id,
              price: { amount: price, currency: "USD" },
              createdAt: at.toISOString(),
              expiresAt: new Date(at.getTime() + HOLD_MS).toISOString(),
              status: "held",
            };
            tx.saveReservation(reservation);
            return ok(reservationView(tx, reservation));
          },
        );
        if (result !== "retry") return result;
      }
      return fail("invalid");
    },

    /**
     * Lance le paiement d'une réservation gardée. Une seule `Payment` `pending` par
     * réservation : un double envoi renvoie la même ; un autre moyen remplace l'ancienne.
     * La référence envoyée au prestataire est l'id de la réservation.
     */
    async startPayment(input: {
      reservationId: string;
      method: PaymentMethod;
      operator?: Operator | undefined;
      /** 9 chiffres, sans +243 ni 0 initial. */
      msisdn?: string | undefined;
      returnUrl: (paymentId: string) => string;
    }): Promise<EnrollmentResult<{ paymentId: string; redirectUrl: string | null }>> {
      const learnerId = await deps.currentUser();
      if (!learnerId) return fail("unauthorized");
      const mobile = input.method === "mobile_money";
      if (mobile) {
        if (!input.operator || !OPERATORS.includes(input.operator)) return fail("invalid");
        if (!input.msisdn || !isValidMsisdn(input.msisdn)) return fail("invalid");
      }
      const msisdn = mobile && input.msisdn ? toE164(input.msisdn) : undefined;
      const operator = mobile ? input.operator : undefined;

      const r0 = await ownedReservation(learnerId, input.reservationId);
      if (!r0) return fail("not_found");

      const created = await store.transaction(
        [lockKey.slot(r0.slotId)],
        (tx): EnrollmentResult<{ payment: Payment; reused: boolean }> => {
          const r = tx.reservation(r0.id);
          if (!r || !isActiveHold(r, now())) {
            expireSlot(tx, r0.slotId);
            return fail("expired");
          }
          const at = now().toISOString();
          const pending = tx.paymentsOf(r.id).filter((p) => p.status === "pending");
          const same = pending.find(
            (p) => p.method === input.method && p.operator === operator && p.msisdn === msisdn,
          );
          // Double clic sur « Payer » en mobile money : la demande déjà envoyée.
          if (same && mobile) return ok({ payment: same, reused: true });
          for (const p of pending) tx.savePayment({ ...p, status: "expired", updatedAt: at });
          const payment: Payment = {
            id: `pay-${newId()}`,
            reservationId: r.id,
            learnerId,
            method: input.method,
            operator,
            msisdn,
            amount: r.price,
            status: "pending",
            createdAt: at,
            updatedAt: at,
          };
          tx.savePayment(payment);
          return ok({ payment, reused: false });
        },
      );
      if (!created.ok) return created;
      const { payment, reused } = created.data;
      if (reused) return ok({ paymentId: payment.id, redirectUrl: null });

      // Appel au prestataire HORS verrou (réseau) ; le paiement existe déjà, en attente.
      let providerRef: string;
      let redirectUrl: string | null = null;
      try {
        if (mobile && operator && msisdn) {
          ({ providerRef } = await deps.provider().initMobileMoney({
            operator,
            msisdn,
            amount: payment.amount,
            reference: payment.reservationId,
          }));
        } else {
          const card = await deps.provider().initCard({
            amount: payment.amount,
            reference: payment.reservationId,
            returnUrl: input.returnUrl(payment.id),
          });
          providerRef = card.providerRef;
          redirectUrl = card.redirectUrl;
        }
      } catch {
        await store.transaction([lockKey.slot(r0.slotId)], (tx) => {
          const p = tx.payment(payment.id);
          if (p?.status === "pending") {
            tx.savePayment({
              ...p,
              status: "failed",
              failureReason: undefined,
              updatedAt: now().toISOString(),
            });
          }
        });
        return fail("provider");
      }
      await store.transaction([lockKey.slot(r0.slotId)], (tx) => {
        const p = tx.payment(payment.id);
        if (p && !p.providerRef) tx.savePayment({ ...p, providerRef });
      });
      return ok({ paymentId: payment.id, redirectUrl });
    },

    paymentStatus,

    /**
     * « Vérifier le paiement » et retour de la page carte : interroge le prestataire et
     * applique son statut par le même chemin que le webhook (rejouable).
     */
    async checkPayment(paymentId: string): Promise<EnrollmentResult<PaymentStatusView>> {
      const learnerId = await deps.currentUser();
      if (!learnerId) return fail("unauthorized");
      const p = await store.transaction([], (tx) => tx.payment(paymentId));
      if (!p || p.learnerId !== learnerId) return fail("not_found");
      if (p.status === "pending" && p.providerRef) {
        try {
          const status = await deps.provider().getStatus(p.providerRef);
          if (status.status !== "pending") {
            await applyPaymentEvent({
              providerRef: p.providerRef,
              reference: p.reservationId,
              status: status.status,
              reason: status.reason,
            });
          }
        } catch {
          // Prestataire indisponible : on garde l'état connu, le webhook fera foi.
        }
      }
      return paymentStatus(paymentId);
    },

    /** Page d'attente : le paiement, sa réservation et le récapitulatif. */
    async getPayment(paymentId: string): Promise<PaymentView | null> {
      const learnerId = await deps.currentUser();
      if (!learnerId) return null;
      return store.transaction([], (tx) => {
        const p = tx.payment(paymentId);
        const r = p ? tx.reservation(p.reservationId) : null;
        if (!p || !r || p.learnerId !== learnerId) return null;
        return {
          payment: { ...summary(p), amount: p.amount },
          reservation: { id: r.id, status: r.status, expiresAt: r.expiresAt },
          programId: r.programId,
          sessionId: r.sessionId,
          enrollmentId: tx.enrollmentByPayment(p.id)?.id ?? null,
          recap: recapOf(tx, r.programId, r.levelId, r, r.id),
        };
      });
    },

    /** Confirmation d'une inscription de l'apprenant connecté. */
    async getConfirmation(enrollmentId: string): Promise<ConfirmationView | null> {
      const learnerId = await deps.currentUser();
      if (!learnerId) return null;
      return store.transaction([], (tx) => {
        const e = tx.enrollment(enrollmentId);
        const p = e ? tx.payment(e.paymentId) : null;
        if (!e || !p || e.learnerId !== learnerId) return null;
        const program = tx.program(e.programId);
        const level = levelLabel(tx, e.programId, e.levelId);
        return {
          enrollment: {
            id: e.id,
            status: e.status,
            classId: e.classId,
            roomName: e.roomName,
            receiptNumber: e.receiptNumber,
          },
          payment: { ...summary(p), amount: p.amount },
          channelSlug:
            program && e.roomName
              ? classChannelSlug(program.channelPrefix, level, e.roomName)
              : null,
          recap: recapOf(tx, e.programId, e.levelId, e),
        };
      });
    },

    /** Reçu d'une inscription de l'apprenant connecté (téléchargement protégé). */
    async getReceipt(enrollmentId: string): Promise<{ receipt: Receipt; recap: Recap } | null> {
      const learnerId = await deps.currentUser();
      if (!learnerId) return null;
      return store.transaction([], (tx) => {
        const e = tx.enrollment(enrollmentId);
        const receipt = e ? tx.receiptOf(e.id) : null;
        if (!e || !receipt || e.learnerId !== learnerId) return null;
        return { receipt, recap: recapOf(tx, e.programId, e.levelId, e) };
      });
    },

    /** Webhook du prestataire : 401 si la signature est fausse, sinon 200 (rejouable). */
    async handleWebhook(request: Request): Promise<{ status: number; outcome?: PaymentOutcome }> {
      const event = await deps.provider().verifyWebhook(request);
      if (!event) return { status: 401 };
      return { status: 200, outcome: await applyPaymentEvent(event) };
    },

    applyPaymentEvent,
    assignEnrollment,

    /** Tâche périodique (facultative) : expire les réservations dépassées, créneau par créneau. */
    async expireHolds(): Promise<number> {
      const due = await store.transaction([], (tx) => tx.heldExpiredAt(now()));
      let count = 0;
      for (const slotId of new Set(due.map((r) => r.slotId))) {
        count += await store.transaction([lockKey.slot(slotId)], (tx) => {
          const stale = tx.heldOnSlot(slotId).filter((r) => !isActiveHold(r, now()));
          expireSlot(tx, slotId);
          return stale.length;
        });
      }
      return count;
    },

    /** Inscriptions de l'apprenant (accueil) et notifications. */
    async learnerEnrollments(learnerId: string) {
      return store.transaction([], (tx) =>
        tx.enrollmentsOf(learnerId).map((e) => {
          const program = tx.program(e.programId);
          const session = tx.session(e.sessionId);
          const campus = tx.campus(e.campusId);
          return {
            enrollment: e,
            program: program?.name ?? e.programId,
            shortProgram: program?.shortName ?? e.programId,
            level: levelLabel(tx, e.programId, e.levelId),
            periodStart: session?.start ?? "",
            periodEnd: session?.end ?? "",
            campus: campus?.name ?? "",
            city: campus?.city ?? null,
            timeZone: campus?.timeZone ?? "Africa/Kinshasa",
          };
        }),
      );
    },

    async learnerNotifications(learnerId: string) {
      return store.transaction([], (tx) => tx.notifications(learnerId));
    },
  };
}

export type EnrollmentService = ReturnType<typeof createEnrollmentService>;
