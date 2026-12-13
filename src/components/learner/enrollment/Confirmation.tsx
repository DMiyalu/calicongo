"use client";

import { Check, Download } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { StatusPill } from "@/components/ui/Status";
import { buttonOutline, buttonPrimary, shellCard } from "@/components/ui/shell-styles";
import { OPERATOR_INFO } from "@/config/mobile-money";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { ConfirmationView } from "@/server/learner/enrollment-types";
import { useEnrollLabels } from "./labels";

/**
 * Inscription confirmée : reçu, puis « En attente d'affectation » (ou la classe, la salle
 * et le canal si l'affectation est déjà faite), « Télécharger le reçu » et « Retour à l'accueil ».
 */
export function Confirmation({ view }: { view: ConfirmationView }) {
  const t = useTranslations("enroll");
  const l = useEnrollLabels();
  const locale = useLocale();
  const { enrollment, payment } = view;
  const method =
    payment.method === "card"
      ? t("card")
      : payment.operator
        ? OPERATOR_INFO[payment.operator].name
        : "";
  const assigned = enrollment.status !== "pending_assignment";
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2.5 pt-3 max-lg:items-start lg:items-center lg:text-center">
        <span
          aria-hidden="true"
          className="inline-flex size-14 items-center justify-center rounded-full bg-step-done text-white"
        >
          <Check size={30} strokeWidth={2.6} />
        </span>
        <h2 className="font-heading text-[22px] font-bold text-navy">{t("confirmed")}</h2>
        <p className="max-w-130 text-sm leading-[1.55] text-shell-muted">
          {t("paidBy", { amount: l.money(payment.amount), method })}{" "}
          {t("receipt", { number: enrollment.receiptNumber })}
        </p>
      </div>

      <div
        className={cn(
          shellCard,
          "flex flex-col gap-3 px-4.5 py-4 lg:flex-row lg:items-start lg:gap-4",
        )}
      >
        {assigned ? (
          <>
            <StatusPill tone="active" className="self-start text-xs">
              {enrollment.roomName}
            </StatusPill>
            <p className="flex-1 text-sm leading-[1.55] text-shell-ink">
              {t("assignedText", {
                room: enrollment.roomName ?? "",
                classId: enrollment.classId ?? "",
              })}{" "}
              {view.channelSlug ? (
                <Link
                  href={`/apprenant/chats/${encodeURIComponent(view.channelSlug)}`}
                  className="font-semibold text-glory hover:underline"
                >
                  {t("openChannel", { channel: view.channelSlug })}
                </Link>
              ) : null}
            </p>
          </>
        ) : (
          <>
            <StatusPill tone="pendingAssignment" className="self-start px-2.5 py-1 text-xs">
              {t("pendingAssignment")}
            </StatusPill>
            <p className="flex-1 text-sm leading-[1.55] text-shell-ink">{t("pendingText")}</p>
          </>
        )}
      </div>

      <div className="flex flex-col gap-2.5 lg:flex-row lg:justify-center">
        {/* Route protégée : un lien de téléchargement, pas une navigation de l'application. */}
        <a
          href={`/${locale}/apprenant/inscription/confirmation/${encodeURIComponent(enrollment.id)}/recu`}
          download
          className={buttonOutline}
        >
          <Download size={17} strokeWidth={1.9} aria-hidden="true" />
          {t("downloadReceipt")}
        </a>
        <Link href="/apprenant" className={buttonPrimary}>
          {t("backHome")}
        </Link>
      </div>
    </div>
  );
}
