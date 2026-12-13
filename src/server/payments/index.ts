import { paymentProviderName, paymentWebhookSecret } from "@/env.server";
import { createMockProvider, type MockProvider } from "./mock-provider";
import type { PaymentProvider } from "./provider";

/**
 * Choix du prestataire de paiement (PAYMENT_PROVIDER). Seul le prestataire de
 * démonstration existe : l'agrégateur réel s'ajoutera ici, avec ses variables
 * d'environnement (PAYMENT_API_URL, PAYMENT_API_KEY, PAYMENT_WEBHOOK_SECRET).
 *
 * `deliver` : livraison des webhooks du prestataire de démonstration (même traitement que
 * la route /api/payments/webhook).
 */
export function createPaymentProvider(
  deliver: (body: string, headers: Record<string, string>) => Promise<void>,
): PaymentProvider {
  const name = paymentProviderName();
  if (name === "mock") return createMockProvider({ secret: paymentWebhookSecret, deliver });
  throw new Error(`Prestataire de paiement inconnu : ${name}`);
}

export function isMockProvider(provider: PaymentProvider): provider is MockProvider {
  return "completeCheckout" in provider;
}
