import { fileKind } from "@/lib/chats";
import { CHAT_ERROR_STATUS } from "@/server/learner/chat-service";
import { getAttachment } from "@/server/learner/chats";

const noStore = { "Cache-Control": "private, no-store" };

/** Nom de fichier pour l'en-tête Content-Disposition (ASCII + forme encodée RFC 5987). */
function disposition(kind: "inline" | "attachment", name: string): string {
  const ascii = name.normalize("NFD").replace(/[^\w.\- ]/g, "_");
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

/**
 * Téléchargement PROTÉGÉ d'une pièce jointe : la session doit être celle d'un membre du
 * canal, et la pièce jointe doit appartenir à ce canal. Renvoie le fichier, ou redirige
 * vers l'URL signée de courte durée fournie par le backend. Les images s'affichent en
 * ligne (vignettes) ; les autres fichiers se téléchargent.
 */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/[locale]/apprenant/chats/[canal]/pieces-jointes/[piece]">,
) {
  const { canal, piece } = await ctx.params;
  const result = await getAttachment(canal, piece);
  if (!result.ok) {
    return new Response(null, { status: CHAT_ERROR_STATUS[result.error], headers: noStore });
  }
  const { meta, file } = result.data;
  if (file.kind === "redirect") {
    return new Response(null, { status: 302, headers: { Location: file.url, ...noStore } });
  }
  const inline = fileKind(meta.mimeType) === "image";
  return new Response(new Blob([file.bytes.slice()], { type: meta.mimeType }), {
    headers: {
      "Content-Type": meta.mimeType,
      "Content-Disposition": disposition(inline ? "inline" : "attachment", meta.name),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; sandbox",
      ...noStore,
    },
  });
}
