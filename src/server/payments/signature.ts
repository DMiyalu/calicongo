import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signature des webhooks de paiement : HMAC-SHA256 de `<horodatage>.<corps brut>`, dans
 * l'en-tête `x-cali-signature: t=<secondes>,v1=<hex>`. L'horodatage limite le rejeu
 * (tolérance de 5 min). Utilisée par le prestataire de démonstration ; un vrai
 * prestataire vérifie SA signature dans son adaptateur (`verifyWebhook`).
 */
export const SIGNATURE_HEADER = "x-cali-signature";
export const SIGNATURE_TOLERANCE_S = 5 * 60;

function mac(secret: string, timestamp: number, body: string): string {
  return createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

export function signPayload(secret: string, body: string, now = new Date()): string {
  const t = Math.floor(now.getTime() / 1000);
  return `t=${t},v1=${mac(secret, t, body)}`;
}

/** Vraie si la signature correspond au corps et que l'horodatage est récent. */
export function verifySignature(
  secret: string,
  body: string,
  header: string | null,
  now = new Date(),
): boolean {
  if (!header || header.length > 300) return false;
  const parts = new Map(
    header.split(",").map((part) => {
      const i = part.indexOf("=");
      return [part.slice(0, i).trim(), part.slice(i + 1).trim()] as const;
    }),
  );
  const t = Number(parts.get("t"));
  const given = parts.get("v1") ?? "";
  if (!Number.isInteger(t) || !/^[0-9a-f]{64}$/.test(given)) return false;
  if (Math.abs(now.getTime() / 1000 - t) > SIGNATURE_TOLERANCE_S) return false;
  const expected = Buffer.from(mac(secret, t, body), "hex");
  return timingSafeEqual(expected, Buffer.from(given, "hex"));
}
