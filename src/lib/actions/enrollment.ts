"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { OPERATORS } from "@/config/mobile-money";
import { env, isProduction } from "@/env";
import { isLocale, routing } from "@/i18n/routing";
import { normalizeMsisdn } from "@/lib/enrollment";
import { checkPayment, holdSeat, startPayment } from "@/server/learner/enrollment";
import type { EnrollmentResult } from "@/server/learner/enrollment-types";

/**
 * Actions serveur du parcours d'inscription. Elles valident la FORME des données (zod)
 * puis délèguent au service, qui revérifie la session, le level, les places et le prix.
 * Aucun montant ne vient du client.
 */

const id = z.string().min(1).max(200);
const INVALID = { ok: false, error: "invalid" } as const satisfies EnrollmentResult<never>;

const holdSchema = z.object({ programId: id, sessionId: id, campusId: id, slotId: id });

/** Passage Créneau → Paiement : réserve la place pendant 20 minutes. */
export async function holdSeatAction(input: z.input<typeof holdSchema>) {
  const parsed = holdSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  return holdSeat(parsed.data);
}

const paySchema = z.discriminatedUnion("method", [
  z.object({
    method: z.literal("mobile_money"),
    reservationId: id,
    operator: z.enum(OPERATORS),
    msisdn: z.string().max(30),
    locale: z.string().max(5),
  }),
  z.object({ method: z.literal("card"), reservationId: id, locale: z.string().max(5) }),
]);

/** Origine du site pour l'URL de retour de la page carte. */
async function origin(): Promise<string> {
  if (isProduction) return env.NEXT_PUBLIC_SITE_URL;
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

/** « Payer 305 $ » : mobile money (demande sur le téléphone) ou carte (redirection). */
export async function startPaymentAction(input: z.input<typeof paySchema>) {
  const parsed = paySchema.safeParse(input);
  if (!parsed.success) return INVALID;
  const data = parsed.data;
  const locale = isLocale(data.locale) ? data.locale : routing.defaultLocale;
  const base = await origin();
  const returnUrl = (paymentId: string) =>
    `${base}/${locale}/apprenant/inscription/paiement/${encodeURIComponent(paymentId)}?retour=1`;
  if (data.method === "card") {
    return startPayment({ reservationId: data.reservationId, method: "card", returnUrl });
  }
  const msisdn = normalizeMsisdn(data.msisdn);
  if (!msisdn) return INVALID;
  return startPayment({
    reservationId: data.reservationId,
    method: "mobile_money",
    operator: data.operator,
    msisdn,
    returnUrl,
  });
}

/** « Vérifier le paiement » : interroge le prestataire (le webhook reste la référence). */
export async function checkPaymentAction(paymentId: string) {
  if (!id.safeParse(paymentId).success) return INVALID;
  return checkPayment(paymentId);
}
