import { getTranslations } from "next-intl/server";
import { OPERATOR_INFO } from "@/config/mobile-money";
import { isLocale, routing } from "@/i18n/routing";
import { elides, formatMoney, sessionMonth } from "@/lib/enrollment";
import { getReceipt } from "@/server/learner/enrollment";
import { receiptPdf } from "@/server/learner/receipt-pdf";

/**
 * Téléchargement protégé du reçu : la session doit être celle de l'apprenant inscrit.
 * Le reçu sera aussi listé dans le futur module Paiements et reçus.
 */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/[locale]/apprenant/inscription/confirmation/[inscriptionId]/recu">,
) {
  const { locale: raw, inscriptionId } = await ctx.params;
  const locale = isLocale(raw) ? raw : routing.defaultLocale;
  const found = await getReceipt(inscriptionId);
  if (!found) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }
  const { receipt, recap } = found;
  const t = await getTranslations({ locale, namespace: "recap" });
  const te = await getTranslations({ locale, namespace: "enroll" });
  const timeZone = recap.campus?.timeZone ?? "Africa/Kinshasa";
  const month = recap.session ? sessionMonth(recap.session.start, locale) : "";
  const method =
    receipt.method === "card"
      ? te("card")
      : receipt.operator
        ? OPERATOR_INFO[receipt.operator].name
        : "";
  const day = (iso: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone }).format(new Date(iso));
  const amount = formatMoney(receipt.amount, locale);

  const pdf = receiptPdf({
    title: t("receiptTitle", { number: receipt.number }),
    subtitle: `${recap.program} · ${recap.level}`,
    lines: [
      { label: t("receiptDate"), value: day(receipt.issuedAt) },
      { label: t("program"), value: recap.program },
      { label: t("level"), value: recap.level },
      {
        label: t("session"),
        value: month ? te("sessionName", { month, elide: elides(month) ? "yes" : "no" }) : "—",
      },
      {
        label: t("campus"),
        value: recap.campus ? `${recap.campus.name}, ${recap.campus.city}` : "—",
      },
      {
        label: t("slot"),
        value: recap.slot
          ? `${recap.slot.days.map((d) => te(`day.${d}`)).join(" · ")}, ${recap.slot.start} – ${recap.slot.end}`
          : "—",
      },
      { label: t("receiptMethod"), value: method },
      { label: t("fees"), value: amount },
    ],
    total: { label: t("total"), value: amount },
    footer: t("receiptFooter"),
  });

  return new Response(new Blob([pdf.slice()], { type: "application/pdf" }), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${receipt.number}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
