import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { routing } from "@/i18n/routing";
import { scriptedReply } from "@/lib/zola/scripted";
import { zolaIntents, type ZolaReply } from "@/lib/zola/types";

const bodySchema = z.object({
  locale: z.enum(routing.locales),
  message: z.string().trim().min(1).max(500),
  intent: z.enum(zolaIntents).optional(),
  history: z
    .array(z.object({ from: z.enum(["bot", "me"]), text: z.string().max(2000) }))
    .max(30)
    .default([]),
});

/**
 * Point d'entrée serveur de Mister Zola.
 * Aujourd'hui : réponses scriptées. Demain : appeler ici le modèle d'IA avec une
 * clé lue dans process.env (jamais exposée au client), en gardant `ZolaReply`.
 */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Requête invalide" }, { status: 400 });
  }
  const { locale, message, intent } = parsed.data;
  const t = await getTranslations({ locale, namespace: "zola" });
  const reply: ZolaReply = scriptedReply(
    {
      prog: t("replies.prog"),
      camp: t("replies.camp"),
      test: t("replies.test"),
      human: t("replies.human"),
      fallback: t("replies.fallback"),
    },
    message,
    intent,
  );
  return Response.json(reply);
}
