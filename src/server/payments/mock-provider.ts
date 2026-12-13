import { randomUUID } from "node:crypto";
import type { PaymentEvent, PaymentProvider, ProviderStatus } from "./provider";
import { SIGNATURE_HEADER, signPayload, verifySignature } from "./signature";

/**
 * Prestataire de DÉMONSTRATION. Il se comporte comme un agrégateur :
 * - mobile money : la demande est confirmée au bout de `MOCK_CONFIRM_MS` ; un numéro qui
 *   finit par 000 est refusé (« Solde insuffisant ») et un numéro qui finit par 999 ne
 *   répond jamais (pour voir l'arrêt de l'attente) ;
 * - carte : page hébergée /api/payments/mock-checkout (« Payer » ou « Refuser »).
 * Chaque issue est envoyée en WEBHOOK SIGNÉ à `deliver`, qui suit le même chemin que la
 * route /api/payments/webhook (signature comprise).
 */
export const MOCK_CONFIRM_MS = 6_000;
export const MOCK_CHECKOUT_PATH = "/api/payments/mock-checkout";

type Outcome = "success" | "fail" | "never";

interface MockTransaction {
  providerRef: string;
  reference: string;
  kind: "mobile_money" | "card";
  outcome: Outcome;
  createdAt: number;
  returnUrl?: string | undefined;
  status: ProviderStatus;
  reason?: string | undefined;
}

export interface MockProvider extends PaymentProvider {
  /** Issue de la page de carte : l'URL de retour, ou null si la transaction est inconnue. */
  completeCheckout(providerRef: string, approve: boolean): Promise<string | null>;
  checkout(providerRef: string): { reference: string; status: ProviderStatus } | null;
}

const KEY = Symbol.for("cali.payments.mock-transactions");

function transactions(): Map<string, MockTransaction> {
  const holder = globalThis as typeof globalThis & { [KEY]?: Map<string, MockTransaction> };
  holder[KEY] ??= new Map();
  return holder[KEY];
}

export const DECLINED_REASON = "Solde insuffisant";

export function createMockProvider(options: {
  secret: () => string;
  /** Livraison du webhook signé (corps brut + en-têtes). */
  deliver: (body: string, headers: Record<string, string>) => Promise<void>;
  now?: () => Date;
  confirmMs?: number;
}): MockProvider {
  const now = options.now ?? (() => new Date());
  const confirmMs = options.confirmMs ?? MOCK_CONFIRM_MS;

  async function settle(tx: MockTransaction, status: "succeeded" | "failed", reason?: string) {
    if (tx.status !== "pending") return;
    tx.status = status;
    tx.reason = reason;
    const event: PaymentEvent = {
      providerRef: tx.providerRef,
      reference: tx.reference,
      status,
      reason,
    };
    const body = JSON.stringify(event);
    try {
      await options.deliver(body, {
        "content-type": "application/json",
        [SIGNATURE_HEADER]: signPayload(options.secret(), body, now()),
      });
    } catch {
      // Webhook perdu : « Vérifier le paiement » (getStatus) rattrape l'état.
    }
  }

  function due(tx: MockTransaction): boolean {
    return tx.kind === "mobile_money" && now().getTime() - tx.createdAt >= confirmMs;
  }

  async function resolveDue(tx: MockTransaction) {
    if (tx.status !== "pending" || !due(tx)) return;
    if (tx.outcome === "success") await settle(tx, "succeeded");
    else if (tx.outcome === "fail") await settle(tx, "failed", DECLINED_REASON);
  }

  return {
    initMobileMoney({ msisdn, reference }) {
      const outcome: Outcome = msisdn.endsWith("000")
        ? "fail"
        : msisdn.endsWith("999")
          ? "never"
          : "success";
      const tx: MockTransaction = {
        providerRef: `mock_${randomUUID()}`,
        reference,
        kind: "mobile_money",
        outcome,
        createdAt: now().getTime(),
        status: "pending",
      };
      transactions().set(tx.providerRef, tx);
      if (outcome !== "never") {
        const timer = setTimeout(() => void resolveDue(tx), confirmMs);
        timer.unref?.();
      }
      return Promise.resolve({ providerRef: tx.providerRef });
    },

    initCard({ reference, returnUrl }) {
      const tx: MockTransaction = {
        providerRef: `mock_${randomUUID()}`,
        reference,
        kind: "card",
        outcome: "never",
        createdAt: now().getTime(),
        returnUrl,
        status: "pending",
      };
      transactions().set(tx.providerRef, tx);
      return Promise.resolve({
        providerRef: tx.providerRef,
        redirectUrl: `${MOCK_CHECKOUT_PATH}?ref=${encodeURIComponent(tx.providerRef)}`,
      });
    },

    async getStatus(providerRef) {
      const tx = transactions().get(providerRef);
      if (!tx) return { status: "failed", reason: "Transaction inconnue" };
      await resolveDue(tx);
      return { status: tx.status, reason: tx.reason };
    },

    async verifyWebhook(request) {
      const body = await request.text();
      if (body.length > 10_000) return null;
      if (!verifySignature(options.secret(), body, request.headers.get(SIGNATURE_HEADER), now())) {
        return null;
      }
      try {
        const event = JSON.parse(body) as Partial<PaymentEvent>;
        if (
          typeof event.providerRef !== "string" ||
          typeof event.reference !== "string" ||
          (event.status !== "succeeded" && event.status !== "failed")
        ) {
          return null;
        }
        return {
          providerRef: event.providerRef,
          reference: event.reference,
          status: event.status,
          reason: typeof event.reason === "string" ? event.reason.slice(0, 200) : undefined,
        };
      } catch {
        return null;
      }
    },

    checkout(providerRef) {
      const tx = transactions().get(providerRef);
      return tx && tx.kind === "card" ? { reference: tx.reference, status: tx.status } : null;
    },

    async completeCheckout(providerRef, approve) {
      const tx = transactions().get(providerRef);
      if (!tx || tx.kind !== "card") return null;
      if (approve) await settle(tx, "succeeded");
      else await settle(tx, "failed", "Paiement annulé sur la page de la carte");
      return tx.returnUrl ?? null;
    },
  };
}
