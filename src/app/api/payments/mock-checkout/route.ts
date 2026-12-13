import { isMockProvider } from "@/server/payments";
import { paymentProvider } from "@/server/learner/enrollment";

/**
 * Page de paiement par carte du prestataire de DÉMONSTRATION (la « page hébergée » d'un
 * agrégateur réel). Aucun champ de carte : « Payer » ou « Refuser », puis retour sur le
 * site. N'existe pas avec un vrai prestataire.
 */

const HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function mock() {
  const provider = paymentProvider();
  return isMockProvider(provider) ? provider : null;
}

export function GET(request: Request) {
  const provider = mock();
  const ref = new URL(request.url).searchParams.get("ref") ?? "";
  const tx = provider?.checkout(ref);
  if (!provider || !tx) return new Response("Not found", { status: 404 });
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Paiement par carte (démonstration)</title>
<style>body{font:15px system-ui,sans-serif;color:#323848;display:grid;place-items:center;min-height:100vh;margin:0;background:#f8f9fc}
main{background:#fff;border:1px solid #e1e4ec;border-radius:8px;padding:28px;max-width:380px}
h1{font-size:19px;color:#0d132d;margin:0 0 6px}p{color:#676e80;margin:0 0 18px}
form{display:flex;gap:10px}button{height:38px;padding:0 18px;border-radius:4px;font:600 14px system-ui;cursor:pointer}
.pay{background:#0d132d;color:#fff;border:0}.no{background:#fff;color:#323848;border:1px solid #c9ceda}</style></head>
<body><main><h1>Prestataire de démonstration</h1>
<p>Page de paiement 3-D Secure simulée. Référence ${escape(tx.reference)}.</p>
<form method="post"><input type="hidden" name="ref" value="${escape(ref)}">
<button class="pay" name="issue" value="payer">Payer</button>
<button class="no" name="issue" value="refuser">Refuser</button></form></main></body></html>`;
  return new Response(html, { headers: HEADERS });
}

export async function POST(request: Request) {
  const provider = mock();
  const form = await request.formData();
  const raw = form.get("ref");
  const ref = typeof raw === "string" ? raw : "";
  const approve = form.get("issue") === "payer";
  const returnUrl = provider ? await provider.completeCheckout(ref, approve) : null;
  if (!returnUrl) return new Response("Not found", { status: 404 });
  return new Response(null, { status: 303, headers: { Location: returnUrl } });
}
