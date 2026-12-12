import { chatEvents } from "@/server/learner/chats";

/** Commentaire SSE envoyé régulièrement : garde la connexion ouverte derrière les proxys. */
const HEARTBEAT_MS = 25_000;

/**
 * Flux TEMPS RÉEL des Chats (Server-Sent Events). La session et l'appartenance aux canaux
 * sont vérifiées par le service ; seuls les événements des canaux de l'apprenant partent.
 * Le client (src/components/learner/chats/realtime.ts) se reconnecte seul et resynchronise
 * la page à la reconnexion.
 */
export async function GET(request: Request) {
  const controller = new AbortController();
  request.signal.addEventListener("abort", () => controller.abort(), { once: true });

  const result = await chatEvents(controller.signal);
  if (!result.ok) {
    return new Response(null, {
      status: result.error === "unauthorized" ? 401 : 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  }

  const encoder = new TextEncoder();
  const iterator = result.data[Symbol.asyncIterator]();
  let heartbeat: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream<Uint8Array>({
    start(sink) {
      sink.enqueue(encoder.encode("retry: 3000\n\n"));
      heartbeat = setInterval(() => {
        try {
          sink.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          clearInterval(heartbeat);
        }
      }, HEARTBEAT_MS);
    },
    async pull(sink) {
      const next = await iterator.next();
      if (next.done) {
        clearInterval(heartbeat);
        sink.close();
        return;
      }
      sink.enqueue(encoder.encode(`data: ${JSON.stringify(next.value)}\n\n`));
    },
    async cancel() {
      clearInterval(heartbeat);
      controller.abort();
      await iterator.return?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "private, no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
