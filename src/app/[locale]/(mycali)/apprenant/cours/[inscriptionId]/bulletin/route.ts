import { getReportCard } from "@/server/learner/courses";

const STATUS = { unauthorized: 401, not_found: 404, locked: 403 } as const;

/**
 * Téléchargement protégé du bulletin d'une inscription : la session doit être celle de
 * l'apprenant à qui appartient l'inscription, et l'examen final doit être publié. Renvoie
 * le PDF fourni par le backend, ou redirige vers son URL signée de courte durée.
 */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/[locale]/apprenant/cours/[inscriptionId]/bulletin">,
) {
  const { inscriptionId } = await ctx.params;
  const result = await getReportCard(inscriptionId);
  if (!result.ok) {
    return new Response(null, {
      status: STATUS[result.reason],
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  const { file } = result;
  if (file.kind === "redirect") {
    return new Response(null, {
      status: 302,
      headers: { Location: file.url, "Cache-Control": "private, no-store" },
    });
  }
  return new Response(new Blob([file.bytes.slice()], { type: "application/pdf" }), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${file.filename.replace(/[^\w.-]/g, "_")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
