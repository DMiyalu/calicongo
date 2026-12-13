import { handlePaymentWebhook } from "@/server/learner/enrollment";

/**
 * Webhook du prestataire de paiement. Vérifie la signature (401 sinon), puis met à jour le
 * paiement ; en cas de succès : inscription `pending_assignment`, reçu, notification.
 * Rejouable sans effet en double : le prestataire peut renvoyer le même événement.
 */
export async function POST(request: Request) {
  const { status } = await handlePaymentWebhook(request);
  return new Response(null, { status, headers: { "Cache-Control": "no-store" } });
}
