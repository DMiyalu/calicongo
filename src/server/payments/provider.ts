import type { Money, Operator } from "@/server/learner/enrollment-types";

/**
 * Interface du prestataire de paiement (agrégateur mobile money + carte Visa). L'agrégateur
 * réel n'est pas encore choisi : son API sera isolée dans un adaptateur qui implémente
 * cette interface (docs/06-student-enrollment/PROMPT.md §6). Aucune donnée de carte ne
 * transite par CALI : la carte se paie sur la page hébergée du prestataire (3-D Secure).
 */

/** Statut d'une transaction chez le prestataire. */
export type ProviderStatus = "pending" | "succeeded" | "failed";

/** Événement de paiement, venu d'un webhook vérifié ou d'une interrogation du statut. */
export interface PaymentEvent {
  /** Identifiant de la transaction chez le prestataire. */
  providerRef: string;
  /** Notre référence (id de la réservation). */
  reference: string;
  status: Exclude<ProviderStatus, "pending">;
  /** Motif du refus, tel que donné par le prestataire. */
  reason?: string | undefined;
}

export interface PaymentProvider {
  /** Envoie la demande de paiement sur le téléphone (l'apprenant valide avec son PIN). */
  initMobileMoney(input: {
    operator: Operator;
    /** E.164 : +243XXXXXXXXX */
    msisdn: string;
    amount: Money;
    reference: string;
  }): Promise<{ providerRef: string }>;
  /** Crée la page de paiement par carte ; l'apprenant y est redirigé. */
  initCard(input: {
    amount: Money;
    reference: string;
    returnUrl: string;
  }): Promise<{ providerRef: string; redirectUrl: string }>;
  getStatus(providerRef: string): Promise<{ status: ProviderStatus; reason?: string | undefined }>;
  /** Vérifie la signature du webhook ; l'événement, ou null s'il n'est pas authentique. */
  verifyWebhook(request: Request): Promise<PaymentEvent | null>;
}
