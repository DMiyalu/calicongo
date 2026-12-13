import { paymentStatus } from "@/server/learner/enrollment";

const STATUS: Record<string, number> = { unauthorized: 401, not_found: 404 };

/**
 * Statut d'un paiement de l'apprenant connecté, interrogé toutes les 3 s par la page
 * d'attente. Lecture seule : c'est le webhook qui fait avancer le paiement.
 */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/payments/[paymentId]/status">,
) {
  const { paymentId } = await ctx.params;
  const result = await paymentStatus(paymentId);
  if (!result.ok) {
    return Response.json(
      { error: result.error },
      { status: STATUS[result.error] ?? 400, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  return Response.json(result.data, { headers: { "Cache-Control": "private, no-store" } });
}
