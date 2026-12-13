import { io } from "next/cache";
import { cookies } from "next/headers";
import { cache } from "react";
import { AUTO_ASSIGN } from "@/config/enrollment";
import { enrollmentDemo } from "@/env.server";
import { readSession, SESSION_COOKIE } from "@/lib/session";
import { createPaymentProvider } from "@/server/payments";
import type { PaymentProvider } from "@/server/payments/provider";
import { joinClassChannel } from "./chats";
import { autoAssign, createEnrollmentService, type FlowParams } from "./enrollment-service";
import { demoEnrollmentStore } from "./enrollment.mock";

/**
 * Service SERVEUR de l'inscription (docs/06-student-enrollment/PROMPT.md). Les règles sont
 * dans ./enrollment-service.ts ; les données viennent d'un `EnrollmentStore`, le paiement
 * d'un `PaymentProvider`.
 *
 * L'API CALI n'expose pas encore les inscriptions ni le paiement : on utilise le store et
 * le prestataire de démonstration. Brancher le vrai backend = un store qui implémente
 * `EnrollmentStore` (transactions SQL), et un adaptateur de l'agrégateur choisi.
 */

/** Apprenant de la requête (le proxy et le layout ont déjà vérifié la session). */
const learnerId = cache(async (): Promise<string | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // readSession lit l'heure (expiration) : à la requête.
  await io();
  const session = readSession(token);
  return session?.role === "apprenant" ? session.sub : null;
});

let provider: PaymentProvider | null = null;

/** Prestataire unique du processus ; ses webhooks de démo passent par le service. */
export function paymentProvider(): PaymentProvider {
  provider ??= createPaymentProvider(async (body, headers) => {
    await service.handleWebhook(
      new Request("http://localhost/api/payments/webhook", { method: "POST", body, headers }),
    );
  });
  return provider;
}

const service = createEnrollmentService({
  currentUser: learnerId,
  store: demoEnrollmentStore(() => enrollmentDemo() === "level_granted"),
  provider: paymentProvider,
  autoAssignEnabled: AUTO_ASSIGN,
  autoAssign,
  joinClassChannel: ({ learnerId: id, ...channel }) => joinClassChannel(id, channel),
});

type Service = typeof service;

/** Parcours d'une requête : `cache` le partage entre la page et le slot @heading. */
export const getEnrollmentFlow = cache(
  (programId: string, sessionId?: string, city?: string, campusId?: string, slotId?: string) =>
    service.getFlow({ programId, sessionId, city, campusId, slotId } satisfies FlowParams),
);
export const getPayment = cache((paymentId: string) => service.getPayment(paymentId));
export const getConfirmation = cache((enrollmentId: string) =>
  service.getConfirmation(enrollmentId),
);
export const holdSeat: Service["holdSeat"] = (...a) => service.holdSeat(...a);
export const startPayment: Service["startPayment"] = (...a) => service.startPayment(...a);
export const paymentStatus: Service["paymentStatus"] = (...a) => service.paymentStatus(...a);
export const checkPayment: Service["checkPayment"] = (...a) => service.checkPayment(...a);
export const getReceipt: Service["getReceipt"] = (...a) => service.getReceipt(...a);
export const handlePaymentWebhook: Service["handleWebhook"] = (...a) => service.handleWebhook(...a);
/** Point d'entrée de l'affectation (espace Administration, répartition automatique). */
export const assignEnrollment: Service["assignEnrollment"] = (...a) =>
  service.assignEnrollment(...a);
export const expireHolds: Service["expireHolds"] = () => service.expireHolds();

/** Inscriptions et notifications de l'apprenant connecté, pour l'accueil. */
export async function enrollmentHomeData() {
  const id = await learnerId();
  if (!id) return { enrollments: [], notifications: [] };
  const [enrollments, notifications] = await Promise.all([
    service.learnerEnrollments(id),
    service.learnerNotifications(id),
  ]);
  return { enrollments, notifications };
}
