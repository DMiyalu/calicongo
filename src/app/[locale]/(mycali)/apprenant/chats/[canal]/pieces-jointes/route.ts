import { MAX_ATTACHMENT_BYTES } from "@/config/chat";
import { CHAT_ERROR_STATUS as STATUS } from "@/server/learner/chat-service";
import { uploadAttachment } from "@/server/learner/chats";

const noStore = { "Cache-Control": "private, no-store" };

/**
 * Envoi PROTÉGÉ d'une pièce jointe dans un canal (multipart, champ `file`). Le service
 * vérifie la session, l'appartenance au canal, le droit de joindre, la taille et le type
 * (annoncé ET reconnu dans les premiers octets). Renvoie la pièce jointe (JSON) à citer
 * ensuite dans `postMessageAction`.
 */
export async function POST(
  request: Request,
  ctx: RouteContext<"/[locale]/apprenant/chats/[canal]/pieces-jointes">,
) {
  const { canal } = await ctx.params;
  // Refus avant de lire le corps s'il est annoncé trop gros (marge pour l'enveloppe multipart).
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_ATTACHMENT_BYTES + 64 * 1024) {
    return Response.json({ error: "too_large" }, { status: 413, headers: noStore });
  }

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return Response.json({ error: "invalid" }, { status: 400, headers: noStore });
  }
  if (!(file instanceof File)) {
    return Response.json({ error: "invalid" }, { status: 400, headers: noStore });
  }

  const result = await uploadAttachment(canal, {
    name: file.name,
    type: file.type,
    size: file.size,
    bytes: async () => new Uint8Array(await file.arrayBuffer()),
  });
  if (!result.ok) {
    return Response.json(
      { error: result.error },
      { status: STATUS[result.error], headers: noStore },
    );
  }
  return Response.json(result.data, { status: 201, headers: noStore });
}
