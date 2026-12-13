import type {
  City,
  Enrollment,
  LearnerNotification,
  LevelGrant,
  Payment,
  Period,
  ProgramInfo,
  Receipt,
  Reservation,
  Weekday,
} from "./enrollment-types";

/**
 * Persistance de l'inscription. Le service (enrollment-service.ts) n'accède aux données
 * QUE par une transaction : `store.transaction(locks, fn)`.
 *
 * - Adaptateur en mémoire (ci-dessous) : verrous par clé (file de promesses), une
 *   transaction à la fois par clé, clés prises dans l'ordre trié (pas d'interblocage).
 * - Futur adaptateur SQL : `BEGIN`, `SELECT … FOR UPDATE` sur les lignes nommées par les
 *   clés (`slot:<id>` → la ligne du créneau, `receipt:<année>` → le compteur), puis
 *   `COMMIT`, ou `ROLLBACK` si `fn` lève une erreur.
 *
 * Dans `fn`, toutes les vérifications précèdent les écritures : une erreur ne laisse
 * aucune écriture partielle.
 */

/* --- Catalogue (lecture seule ici : il est géré par l'Administration) -------------- */

export interface StoredProgram extends ProgramInfo {
  /** Préfixe des canaux de classe : « classic » → « classic-level-3-boston ». */
  channelPrefix: string;
  /** Levels du programme : identifiant → libellé (« Level 3 »). */
  levelLabels: { id: string; label: string }[];
}

export interface StoredSession {
  id: string;
  programId: string;
  start: string;
  end: string;
  weeks: number;
  open: boolean;
}

export interface StoredCampus {
  id: string;
  name: string;
  address: string;
  city: City;
  online?: boolean;
  timeZone: string;
}

export interface StoredSlot {
  id: string;
  sessionId: string;
  campusId: string;
  period: Period;
  days: Weekday[];
  start: string;
  end: string;
  capacity: number;
}

/* --- Transaction ------------------------------------------------------------------- */

export interface EnrollmentTx {
  program(id: string): StoredProgram | null;
  /** Levels accordés à l'apprenant pour ce programme, du plus récent au plus ancien. */
  grants(learnerId: string, programId: string): LevelGrant[];
  sessions(programId: string): StoredSession[];
  session(id: string): StoredSession | null;
  /** Campus qui ont au moins un créneau pour cette session. */
  campusesForSession(sessionId: string): StoredCampus[];
  campus(id: string): StoredCampus | null;
  slots(sessionId: string, campusId: string): StoredSlot[];
  slot(id: string): StoredSlot | null;

  reservation(id: string): Reservation | null;
  /** Réservations `held` (expirées ou non) d'un créneau. */
  heldOnSlot(slotId: string): Reservation[];
  /** Réservation `held` de l'apprenant pour ce programme et cette session. */
  heldFor(learnerId: string, programId: string, sessionId: string): Reservation | null;
  /** Toutes les réservations `held` dont la date limite est passée. */
  heldExpiredAt(now: Date): Reservation[];
  saveReservation(r: Reservation): void;

  payment(id: string): Payment | null;
  paymentByProviderRef(ref: string): Payment | null;
  paymentsOf(reservationId: string): Payment[];
  savePayment(p: Payment): void;

  enrollment(id: string): Enrollment | null;
  enrollmentByPayment(paymentId: string): Enrollment | null;
  enrollmentFor(learnerId: string, programId: string, sessionId: string): Enrollment | null;
  enrollmentsOf(learnerId: string): Enrollment[];
  /** Inscriptions payées (tous statuts) d'un créneau. */
  enrollmentsOnSlot(slotId: string): number;
  saveEnrollment(e: Enrollment): void;

  /** Prochain numéro de la séquence de l'année (à appeler sous le verrou `receipt:<année>`). */
  nextReceiptSequence(year: number): number;
  saveReceipt(r: Receipt): void;
  receiptOf(enrollmentId: string): Receipt | null;

  notify(n: LearnerNotification): void;
  notifications(learnerId: string): LearnerNotification[];
}

export interface EnrollmentStore {
  transaction<T>(locks: readonly string[], fn: (tx: EnrollmentTx) => T | Promise<T>): Promise<T>;
}

export const lockKey = {
  slot: (id: string) => `slot:${id}`,
  reservation: (id: string) => `reservation:${id}`,
  receipt: (year: number) => `receipt:${year}`,
};

/* --- Adaptateur en mémoire --------------------------------------------------------- */

export interface MemoryData {
  programs: StoredProgram[];
  sessions: StoredSession[];
  campuses: StoredCampus[];
  slots: StoredSlot[];
  grants: LevelGrant[];
  /** Levels accordés à tout apprenant qui n'en a pas (démo : un compte = Grâce). */
  grantFor?: ((learnerId: string, programId: string) => LevelGrant | null) | undefined;
  reservations: Map<string, Reservation>;
  payments: Map<string, Payment>;
  enrollments: Map<string, Enrollment>;
  receipts: Map<string, Receipt>;
  receiptCounters: Map<number, number>;
  notifications: LearnerNotification[];
}

export function emptyMemoryData(): MemoryData {
  return {
    programs: [],
    sessions: [],
    campuses: [],
    slots: [],
    grants: [],
    reservations: new Map(),
    payments: new Map(),
    enrollments: new Map(),
    receipts: new Map(),
    receiptCounters: new Map(),
    notifications: [],
  };
}

const clone = <T>(value: T): T => structuredClone(value);

/** Écritures d'une transaction, appliquées seulement si elle réussit. */
interface WriteBuffer {
  reservations: Map<string, Reservation>;
  payments: Map<string, Payment>;
  enrollments: Map<string, Enrollment>;
  receipts: Map<string, Receipt>;
  receiptCounters: Map<number, number>;
  notifications: LearnerNotification[];
}

function emptyBuffer(): WriteBuffer {
  return {
    reservations: new Map(),
    payments: new Map(),
    enrollments: new Map(),
    receipts: new Map(),
    receiptCounters: new Map(),
    notifications: [],
  };
}

/** Vue fusionnée : les écritures de la transaction masquent les données validées. */
function merged<V>(base: Map<string, V>, overlay: Map<string, V>): V[] {
  return [...new Map([...base, ...overlay]).values()];
}

function memoryTx(data: MemoryData, w: WriteBuffer): EnrollmentTx {
  const reservations = () => merged(data.reservations, w.reservations);
  const payments = () => merged(data.payments, w.payments);
  const enrollments = () => merged(data.enrollments, w.enrollments);
  const receipts = () => merged(data.receipts, w.receipts);
  return {
    program: (id) => clone(data.programs.find((p) => p.id === id) ?? null),
    grants(learnerId, programId) {
      const own = data.grants.filter((g) => g.learnerId === learnerId && g.programId === programId);
      const fallback = own.length === 0 ? data.grantFor?.(learnerId, programId) : null;
      return clone(
        (fallback ? [fallback] : own).sort((a, b) => b.grantedAt.localeCompare(a.grantedAt)),
      );
    },
    sessions: (programId) =>
      clone(
        data.sessions
          .filter((s) => s.programId === programId)
          .sort((a, b) => a.start.localeCompare(b.start)),
      ),
    session: (id) => clone(data.sessions.find((s) => s.id === id) ?? null),
    campusesForSession(sessionId) {
      const ids = new Set(
        data.slots.filter((s) => s.sessionId === sessionId).map((s) => s.campusId),
      );
      return clone(data.campuses.filter((c) => ids.has(c.id)));
    },
    campus: (id) => clone(data.campuses.find((c) => c.id === id) ?? null),
    slots: (sessionId, campusId) =>
      clone(
        data.slots
          .filter((s) => s.sessionId === sessionId && s.campusId === campusId)
          .sort((a, b) => a.start.localeCompare(b.start)),
      ),
    slot: (id) => clone(data.slots.find((s) => s.id === id) ?? null),

    reservation: (id) => clone(w.reservations.get(id) ?? data.reservations.get(id) ?? null),
    heldOnSlot: (slotId) =>
      clone(reservations().filter((r) => r.slotId === slotId && r.status === "held")),
    heldFor: (learnerId, programId, sessionId) =>
      clone(
        reservations().find(
          (r) =>
            r.learnerId === learnerId &&
            r.programId === programId &&
            r.sessionId === sessionId &&
            r.status === "held",
        ) ?? null,
      ),
    heldExpiredAt: (now) =>
      clone(
        reservations().filter(
          (r) => r.status === "held" && Date.parse(r.expiresAt) <= now.getTime(),
        ),
      ),
    saveReservation: (r) => void w.reservations.set(r.id, clone(r)),

    payment: (id) => clone(w.payments.get(id) ?? data.payments.get(id) ?? null),
    paymentByProviderRef: (ref) => clone(payments().find((p) => p.providerRef === ref) ?? null),
    paymentsOf: (reservationId) =>
      clone(
        payments()
          .filter((p) => p.reservationId === reservationId)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      ),
    savePayment: (p) => void w.payments.set(p.id, clone(p)),

    enrollment: (id) => clone(w.enrollments.get(id) ?? data.enrollments.get(id) ?? null),
    enrollmentByPayment: (paymentId) =>
      clone(enrollments().find((e) => e.paymentId === paymentId) ?? null),
    enrollmentFor: (learnerId, programId, sessionId) =>
      clone(
        enrollments().find(
          (e) =>
            e.learnerId === learnerId && e.programId === programId && e.sessionId === sessionId,
        ) ?? null,
      ),
    enrollmentsOf: (learnerId) => clone(enrollments().filter((e) => e.learnerId === learnerId)),
    enrollmentsOnSlot: (slotId) => enrollments().filter((e) => e.slotId === slotId).length,
    saveEnrollment: (e) => void w.enrollments.set(e.id, clone(e)),

    nextReceiptSequence(year) {
      const next = (w.receiptCounters.get(year) ?? data.receiptCounters.get(year) ?? 0) + 1;
      w.receiptCounters.set(year, next);
      return next;
    },
    saveReceipt: (r) => void w.receipts.set(r.number, clone(r)),
    receiptOf: (enrollmentId) =>
      clone(receipts().find((r) => r.enrollmentId === enrollmentId) ?? null),

    notify: (n) => void w.notifications.push(clone(n)),
    notifications: (learnerId) =>
      clone([...data.notifications, ...w.notifications].filter((n) => n.learnerId === learnerId)),
  };
}

/** Verrous par clé : chaque clé est une file de promesses. */
function createLocks() {
  const tails = new Map<string, Promise<void>>();
  return async function acquire(keys: readonly string[]): Promise<() => void> {
    const sorted = [...new Set(keys)].sort();
    const releases: (() => void)[] = [];
    for (const key of sorted) {
      const previous = tails.get(key) ?? Promise.resolve();
      let release!: () => void;
      const current = new Promise<void>((resolve) => {
        release = resolve;
      });
      const tail = previous.then(() => current);
      tails.set(key, tail);
      await previous;
      releases.push(() => {
        release();
        if (tails.get(key) === tail) tails.delete(key);
      });
    }
    return () => releases.reverse().forEach((r) => r());
  };
}

/**
 * Store en mémoire. Les écritures d'une transaction vont dans un tampon, appliqué
 * seulement si elle réussit : une erreur n'écrit rien.
 */
export function createMemoryEnrollmentStore(data: MemoryData): EnrollmentStore {
  const acquire = createLocks();
  return {
    async transaction(locks, fn) {
      const release = await acquire(locks);
      try {
        const buffer = emptyBuffer();
        const result = await fn(memoryTx(data, buffer));
        for (const [k, v] of buffer.reservations) data.reservations.set(k, v);
        for (const [k, v] of buffer.payments) data.payments.set(k, v);
        for (const [k, v] of buffer.enrollments) data.enrollments.set(k, v);
        for (const [k, v] of buffer.receipts) data.receipts.set(k, v);
        for (const [k, v] of buffer.receiptCounters) data.receiptCounters.set(k, v);
        data.notifications.push(...buffer.notifications);
        return result;
      } finally {
        release();
      }
    },
  };
}
