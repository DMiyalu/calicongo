/**
 * Modèle de données de l'inscription à un programme (docs/06-student-enrollment/PROMPT.md §6).
 * Types seuls : importables par les composants client comme par le service serveur.
 * Montants en CENTS ; dates de session AAAA-MM-JJ ; instants ISO 8601 ; heures 'HH:mm'
 * dans le fuseau du campus.
 */

import type { Operator } from "@/config/mobile-money";

export type { Operator };

export interface Money {
  /** En cents : 30 500 = 305 $. */
  amount: number;
  currency: "USD";
}

export type Period = "morning" | "afternoon" | "evening";
export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat";
export type City = "Kinshasa" | "Lubumbashi" | (string & {});

export interface ProgramInfo {
  id: string;
  name: string;
  /** Nom court (« Classic English ») : header mobile. */
  shortName: string;
  /** Faits affichés sous le level : « 8 niveaux : Foundation, puis Level 1 à 7 · 10 semaines ». */
  levels: number;
  firstLevel: string;
  lastLevel: string;
  weeksPerLevel: number;
}

export interface SessionOption {
  id: string;
  start: string;
  end: string;
  weeks: number;
  /** Inscriptions ouvertes. */
  open: boolean;
}

/** Tout ce qu'il faut pour l'étape 1. */
export interface EnrollmentOffer {
  program: ProgramInfo;
  grantedLevel: { id: string; label: string; grantedAt: string } | null;
  sessions: SessionOption[];
  /** 305 USD par niveau pour Classic English (src/config/pricing.ts). */
  price: Money;
}

export interface CampusOption {
  id: string;
  /** « Gombe » : affiché « Campus de Gombe ». */
  name: string;
  address: string;
  city: City;
  online?: boolean;
  /** Places restantes, tous créneaux de la session confondus. */
  remaining: number;
  /** Fuseau du campus (« Africa/Kinshasa ») : dates et heures. */
  timeZone: string;
}

export interface SlotOption {
  id: string;
  period: Period;
  days: Weekday[];
  start: string;
  end: string;
  remaining: number;
}

export type ReservationStatus = "held" | "paid" | "expired" | "cancelled";

export interface Reservation {
  id: string;
  learnerId: string;
  programId: string;
  sessionId: string;
  levelId: string;
  campusId: string;
  slotId: string;
  price: Money;
  createdAt: string;
  expiresAt: string;
  status: ReservationStatus;
}

export type PaymentMethod = "mobile_money" | "card";
export type PaymentStatus = "pending" | "succeeded" | "failed" | "expired";

export interface Payment {
  id: string;
  reservationId: string;
  learnerId: string;
  method: PaymentMethod;
  operator?: Operator | undefined;
  /** +243XXXXXXXXX */
  msisdn?: string | undefined;
  amount: Money;
  status: PaymentStatus;
  providerRef?: string | undefined;
  failureReason?: string | undefined;
  /** Paiement reçu sans place disponible : à rembourser par l'administration. */
  refund?: "to_refund" | undefined;
  createdAt: string;
  updatedAt: string;
}

export type EnrollmentStatus = "pending_assignment" | "en_cours" | "suspendu" | "acheve";

export interface Enrollment {
  id: string;
  learnerId: string;
  programId: string;
  levelId: string;
  sessionId: string;
  campusId: string;
  slotId: string;
  paymentId: string;
  receiptNumber: string;
  status: EnrollmentStatus;
  classId: string | null;
  roomName: string | null;
  createdAt: string;
}

/** Level accordé par l'administration après le test de niveau. */
export interface LevelGrant {
  id: string;
  learnerId: string;
  programId: string;
  levelId: string;
  /** « Level 3 ». */
  label: string;
  grantedAt: string;
}

export interface Receipt {
  number: string;
  enrollmentId: string;
  paymentId: string;
  learnerId: string;
  amount: Money;
  method: PaymentMethod;
  operator?: Operator | undefined;
  issuedAt: string;
}

/** Notification destinée à l'apprenant (fil de l'accueil, cloche). */
export interface LearnerNotification {
  id: string;
  learnerId: string;
  kind: "enrollment_confirmed" | "refund_pending" | "enrollment_assigned";
  /** Texte en français (comme les notifications du backend). */
  text: string;
  href: string;
  at: string;
  unread: boolean;
}

/* --- Vues renvoyées aux pages ------------------------------------------------------ */

/** Choix du parcours, tels que lus dans l'URL ou dans la réservation. */
export interface FlowChoices {
  sessionId: string | null;
  city: string | null;
  campusId: string | null;
  slotId: string | null;
}

export interface PaymentSummary {
  id: string;
  method: PaymentMethod;
  operator?: Operator | undefined;
  msisdn?: string | undefined;
  status: PaymentStatus;
  failureReason?: string | undefined;
  refund?: "to_refund" | undefined;
}

export interface ReservationView {
  id: string;
  sessionId: string;
  campusId: string;
  slotId: string;
  expiresAt: string;
  /** Dernier paiement de la réservation (refusé, en attente…). */
  payment: PaymentSummary | null;
}

/** Récapitulatif : « — » tant qu'un choix n'est pas fait. */
export interface Recap {
  program: string;
  /** Nom court (« Classic English ») : header mobile. */
  shortProgram: string;
  level: string;
  session: SessionOption | null;
  campus: { name: string; city: string; timeZone: string } | null;
  slot: SlotOption | null;
  price: Money;
}

export type EnrollmentFlow =
  | { kind: "not_found" }
  | { kind: "no_level"; program: ProgramInfo }
  | { kind: "enrolled"; enrollmentId: string }
  | {
      kind: "flow";
      offer: EnrollmentOffer & { grantedLevel: NonNullable<EnrollmentOffer["grantedLevel"]> };
      choices: FlowChoices;
      /** Villes qui ont un campus ouvert pour ce programme et cette session. */
      cities: string[];
      /** Campus de toutes les villes (le sélecteur de ville filtre côté client). */
      campuses: CampusOption[];
      /** Créneaux du campus choisi. */
      slots: SlotOption[];
      /** Réservation en cours, non expirée. */
      reservation: ReservationView | null;
      recap: Recap;
    };

export interface PaymentView {
  payment: PaymentSummary & { amount: Money };
  reservation: { id: string; status: ReservationStatus; expiresAt: string };
  programId: string;
  sessionId: string;
  enrollmentId: string | null;
  recap: Recap;
}

export interface ConfirmationView {
  enrollment: Pick<Enrollment, "id" | "status" | "classId" | "roomName" | "receiptNumber">;
  payment: PaymentSummary & { amount: Money };
  /** Canal de la classe une fois l'affectation faite. */
  channelSlug: string | null;
  recap: Recap;
}

/** État lu par la page d'attente (polling). */
export interface PaymentStatusView {
  status: PaymentStatus;
  enrollmentId: string | null;
  failureReason?: string | undefined;
  refund?: "to_refund" | undefined;
  expiresAt: string;
}

export type EnrollmentError =
  | "unauthorized"
  | "invalid"
  | "not_found"
  | "no_level"
  | "closed"
  | "full"
  | "enrolled"
  | "expired"
  | "payment_pending"
  | "provider";

export type EnrollmentResult<T> = { ok: true; data: T } | { ok: false; error: EnrollmentError };
