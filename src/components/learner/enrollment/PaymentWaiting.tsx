"use client";

import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { buttonOutline, buttonPrimary } from "@/components/ui/shell-styles";
import { POLL_INTERVAL_MS, POLL_MAX_MS } from "@/config/enrollment";
import { OPERATOR_INFO } from "@/config/mobile-money";
import { useRouter } from "@/i18n/navigation";
import { checkPaymentAction } from "@/lib/actions/enrollment";
import { formatMsisdn } from "@/lib/enrollment";
import { cn } from "@/lib/utils";
import type { PaymentStatusView, PaymentView } from "@/server/learner/enrollment-types";
import { HoldBanner } from "./HoldBanner";
import { useEnrollLabels } from "./labels";

/**
 * Attente de la confirmation du paiement (mobile money, ou retour de la page carte).
 * Interroge le statut toutes les 3 s pendant 2 min, puis s'arrête : le webhook reste la
 * source de vérité. Passe seule à la confirmation, ou revient au paiement en cas d'échec.
 */
export function PaymentWaiting({
  view,
  retryHref,
  isReturn,
}: {
  view: PaymentView;
  /** Étape Paiement du parcours, avec les choix (échec ou changement de moyen). */
  retryHref: string;
  /** Retour de la page carte : on vérifie tout de suite auprès du prestataire. */
  isReturn: boolean;
}) {
  const t = useTranslations("pay");
  const l = useEnrollLabels();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [refund, setRefund] = useState(view.payment.refund === "to_refund");
  const [stopped, setStopped] = useState(false);
  const done = useRef(false);
  const { payment } = view;

  const handle = useCallback(
    (s: PaymentStatusView) => {
      if (done.current) return;
      if (s.enrollmentId) {
        done.current = true;
        router.replace(`/apprenant/inscription/confirmation/${encodeURIComponent(s.enrollmentId)}`);
      } else if (s.refund === "to_refund") {
        done.current = true;
        setRefund(true);
      } else if (s.status === "failed" || s.status === "expired") {
        done.current = true;
        router.replace(retryHref);
      }
    },
    [retryHref, router],
  );

  const check = useCallback(() => {
    startTransition(async () => {
      const result = await checkPaymentAction(payment.id);
      if (result.ok) handle(result.data);
    });
  }, [handle, payment.id]);

  useEffect(() => {
    if (isReturn) check();
  }, [isReturn, check]);

  useEffect(() => {
    const started = Date.now();
    let timer = 0;
    const poll = async () => {
      if (done.current) return;
      if (Date.now() - started >= POLL_MAX_MS) return setStopped(true);
      try {
        const res = await fetch(`/api/payments/${encodeURIComponent(payment.id)}/status`, {
          cache: "no-store",
        });
        if (res.ok) handle((await res.json()) as PaymentStatusView);
      } catch {
        // Réseau coupé : on réessaie au prochain tour.
      }
      timer = window.setTimeout(() => void poll(), POLL_INTERVAL_MS);
    };
    timer = window.setTimeout(() => void poll(), POLL_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [handle, payment.id]);

  if (refund) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 py-9 text-center">
        <h2 className="font-heading text-xl font-bold text-navy">{t("refundTitle")}</h2>
        <p className="max-w-110 text-sm leading-normal text-shell-muted">{t("refundText")}</p>
      </div>
    );
  }

  const mobile = payment.method === "mobile_money";
  const operator = payment.operator ? OPERATOR_INFO[payment.operator].name : "";
  return (
    <div className="flex flex-col items-center gap-3.5 px-2 py-9 text-center lg:px-6">
      <span
        aria-hidden="true"
        className="inline-flex size-14 items-center justify-center rounded-full bg-nav-hover text-glory"
      >
        <LoaderCircle size={28} strokeWidth={2} className="animate-spin" />
      </span>
      <h2 className="font-heading text-xl font-bold text-navy">
        {mobile ? t("waitTitle") : t("cardWaitTitle")}
      </h2>
      <p className="max-w-110 text-sm leading-[1.55] text-shell-muted">
        {mobile
          ? t.rich("waitText", {
              amount: l.money(payment.amount),
              number: payment.msisdn ? formatMsisdn(payment.msisdn, true) : "",
              operator,
              b: (chunks) => <b className="text-navy">{chunks}</b>,
            })
          : t("cardWaitText")}
      </p>
      <HoldBanner expiresAt={view.reservation.expiresAt} className="text-left" />
      {stopped ? (
        <p role="status" className="max-w-110 text-[13px] text-shell-ink">
          {t("stillWaiting")}
        </p>
      ) : null}
      <div className="flex flex-col items-center gap-2.5 lg:flex-row">
        <button
          type="button"
          onClick={check}
          disabled={pending}
          className={cn(buttonPrimary, "disabled:opacity-70")}
        >
          {t("check")}
        </button>
        <button type="button" onClick={() => router.push(retryHref)} className={buttonOutline}>
          {t("change")}
        </button>
      </div>
      {mobile ? <span className="text-xs text-shell-muted">{t("notReceived")}</span> : null}
    </div>
  );
}
