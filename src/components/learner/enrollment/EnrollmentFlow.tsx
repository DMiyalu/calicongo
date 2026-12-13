"use client";

import { ChevronLeft } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { buttonOutline, buttonPrimary, shellCard } from "@/components/ui/shell-styles";
import type { Operator } from "@/config/mobile-money";
import { useRouter } from "@/i18n/navigation";
import { holdSeatAction, startPaymentAction } from "@/lib/actions/enrollment";
import { flowHref, normalizeMsisdn, STEPS, type Step, stepIndex } from "@/lib/enrollment";
import { cn } from "@/lib/utils";
import type {
  EnrollmentError,
  EnrollmentFlow as Flow,
  PaymentMethod,
  Recap,
} from "@/server/learner/enrollment-types";
import { HoldBanner } from "./HoldBanner";
import { useEnrollLabels } from "./labels";
import { RecapCard } from "./RecapCard";
import { MobileSteps, StepBar } from "./StepBar";
import {
  CampusStep,
  CardInfo,
  MethodChoice,
  NumberField,
  OperatorChoice,
  SessionStep,
  SlotStep,
  StepTitle,
} from "./steps";

type FlowData = Extract<Flow, { kind: "flow" }>;

const ERROR_KEY = {
  full: "errors.full",
  closed: "errors.closed",
  enrolled: "errors.enrolled",
  expired: "errors.expired",
  payment_pending: "errors.payment_pending",
  invalid: "errors.invalid",
  provider: "errors.provider",
  not_found: "errors.other",
  no_level: "errors.other",
  unauthorized: "errors.other",
} as const satisfies Record<EnrollmentError, string>;

/**
 * Parcours d'inscription (client) : sélections, barre d'étapes, réservation, paiement,
 * compte à rebours et expiration. Les données de chaque étape viennent du serveur
 * (la page), rechargées à chaque changement d'étape.
 */
export function EnrollmentFlow({ flow, step }: { flow: FlowData; step: Step }) {
  const t = useTranslations("enroll");
  const tp = useTranslations("pay");
  const l = useEnrollLabels();
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const { offer, choices, reservation } = flow;
  const programId = offer.program.id;

  const [sessionId, setSessionId] = useState(choices.sessionId);
  const [city, setCity] = useState(choices.city);
  const [campusId, setCampusId] = useState(choices.campusId);
  const [slotId, setSlotId] = useState(choices.slotId);
  const [method, setMethod] = useState<PaymentMethod>(
    reservation?.payment?.method ?? "mobile_money",
  );
  const [operator, setOperator] = useState<Operator>(reservation?.payment?.operator ?? "mpesa");
  const [number, setNumber] = useState("");
  const [numberError, setNumberError] = useState(false);
  const [error, setError] = useState<EnrollmentError | "choose" | null>(null);
  const [expired, setExpired] = useState(false);

  const lastPayment = reservation?.payment ?? null;
  const locked = lastPayment?.status === "pending";
  const failed = lastPayment?.status === "failed" ? lastPayment : null;

  // Récapitulatif à jour des sélections en cours (avant même de continuer).
  const session = offer.sessions.find((s) => s.id === sessionId) ?? null;
  const campus = flow.campuses.find((c) => c.id === campusId) ?? null;
  const slot =
    campusId === choices.campusId ? (flow.slots.find((s) => s.id === slotId) ?? null) : null;
  const recap: Recap = {
    ...flow.recap,
    session,
    campus: campus ? { name: campus.name, city: campus.city, timeZone: campus.timeZone } : null,
    slot: step === "session" || step === "campus" ? null : slot,
  };
  if (step === "session") recap.campus = null;

  const go = (next: Step, over: Partial<typeof choices> = {}) =>
    router.push(flowHref(programId, next, { sessionId, city, campusId, slotId, ...over }));

  const fail = (e: EnrollmentError) => {
    setError(e);
    if (e === "full" || e === "expired") router.refresh();
  };

  function hold(then: () => void) {
    if (!sessionId || !campusId || !slotId) return setError("choose");
    startTransition(async () => {
      const result = await holdSeatAction({ programId, sessionId, campusId, slotId });
      if (result.ok) then();
      else fail(result.error);
    });
  }

  function pay() {
    if (!reservation) return setError("expired");
    let msisdn = "";
    if (method === "mobile_money") {
      const local = normalizeMsisdn(number);
      if (!local) return setNumberError(true);
      msisdn = local;
    }
    setNumberError(false);
    startTransition(async () => {
      const result =
        method === "mobile_money"
          ? await startPaymentAction({
              method,
              reservationId: reservation.id,
              operator,
              msisdn,
              locale,
            })
          : await startPaymentAction({ method, reservationId: reservation.id, locale });
      if (!result.ok) return fail(result.error);
      if (result.data.redirectUrl) window.location.assign(result.data.redirectUrl);
      else
        router.push(`/apprenant/inscription/paiement/${encodeURIComponent(result.data.paymentId)}`);
    });
  }

  function next() {
    setError(null);
    if (step === "session") return sessionId ? go("campus") : setError("choose");
    if (step === "campus") return campusId ? go("creneau") : setError("choose");
    if (step === "creneau") return hold(() => go("paiement"));
    pay();
  }

  function back() {
    setError(null);
    const i = stepIndex(step);
    if (i > 0) go(STEPS[i - 1] as Step);
  }

  /** « Reprendre » après expiration : refait la réservation si la place est libre. */
  function resume() {
    if (!sessionId || !campusId || !slotId) return;
    startTransition(async () => {
      const result = await holdSeatAction({ programId, sessionId, campusId, slotId });
      setExpired(false);
      if (result.ok) router.refresh();
      else {
        setError(result.error === "full" ? "full" : result.error);
        go("creneau", { slotId: null });
      }
    });
  }

  const price = l.money(offer.price);
  const nextLabel =
    step !== "paiement"
      ? t("continue")
      : method === "mobile_money"
        ? tp("payAmount", { amount: price })
        : tp("payByCard", { amount: price });
  const errorText = error ? (error === "choose" ? t("chooseFirst") : t(ERROR_KEY[error])) : null;

  return (
    <div className="flex flex-col gap-5">
      <MobileSteps current={step} />
      <StepBar current={step} locked={locked} onSelect={(s) => go(s)} />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section
          aria-busy={pending || undefined}
          className={cn(
            "flex animate-[rise_0.45s_ease_both] flex-col gap-5.5 lg:p-6",
            "lg:rounded-shell-card lg:border lg:border-shell-line lg:bg-surface",
          )}
        >
          {step === "session" ? (
            <SessionStep
              offer={offer}
              value={sessionId}
              onChange={(v) => {
                setSessionId(v);
                setError(null);
              }}
            />
          ) : null}

          {step === "campus" ? (
            <CampusStep
              cities={flow.cities}
              campuses={flow.campuses}
              city={city}
              campusId={campusId}
              onCity={(c) => {
                // Changer de ville efface le campus et le créneau choisis.
                setCity(c);
                setCampusId(null);
                setSlotId(null);
              }}
              onCampus={(id) => {
                setCampusId(id);
                setSlotId(null);
                setError(null);
              }}
            />
          ) : null}

          {step === "creneau" && campus && session ? (
            <SlotStep
              campusName={campus.name}
              sessionMonth={l.sessionMonth(session)}
              slots={flow.slots}
              value={slotId}
              onChange={(id) => {
                setSlotId(id);
                setError(null);
              }}
            />
          ) : null}

          {step === "paiement" && reservation ? (
            <div className="flex flex-col gap-4.5">
              <StepTitle title={tp("title")} sub={tp("sub", { amount: price })} />
              {failed ? (
                <div
                  role="alert"
                  className="flex flex-col gap-2.5 rounded-shell-item bg-danger-soft px-3.5 py-3 text-[13px] text-danger-ink lg:flex-row lg:items-center lg:justify-between"
                >
                  <span>
                    {failed.failureReason
                      ? tp("failedReason", { reason: failed.failureReason })
                      : tp("failed")}
                  </span>
                  <button
                    type="button"
                    onClick={pay}
                    disabled={pending}
                    className={cn(buttonOutline, "h-8 self-start px-3 text-[13px]")}
                  >
                    {tp("retry")}
                  </button>
                </div>
              ) : null}
              <HoldBanner expiresAt={reservation.expiresAt} onExpire={() => setExpired(true)} />
              <MethodChoice value={method} onChange={setMethod} />
              {method === "mobile_money" ? (
                <>
                  <OperatorChoice value={operator} onChange={setOperator} />
                  <NumberField
                    operator={operator}
                    value={number}
                    error={numberError}
                    onChange={(v) => {
                      setNumber(v);
                      setNumberError(false);
                    }}
                  />
                </>
              ) : (
                <CardInfo />
              )}
            </div>
          ) : null}

          {errorText ? (
            <p role="alert" className="text-sm font-medium text-error">
              {errorText}
            </p>
          ) : null}

          {/* Actions (ordinateur) ; sur mobile, la barre fixe en bas. */}
          <div className="hidden items-center justify-between border-t border-shell-line pt-4.5 lg:flex">
            {step !== "session" ? (
              <button type="button" onClick={back} className={buttonOutline}>
                <ChevronLeft size={16} strokeWidth={1.9} aria-hidden="true" />
                {t("back")}
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={next}
              disabled={pending}
              className={cn(buttonPrimary, "min-w-37.5 disabled:opacity-70")}
            >
              {nextLabel}
            </button>
          </div>
        </section>

        <RecapCard recap={recap} />
      </div>

      <MobileActionBar total={price} label={nextLabel} onClick={next} disabled={pending} />

      <Dialog open={expired} onOpenChange={() => {}}>
        <DialogContent
          showCloseButton={false}
          className="max-w-100 gap-3 rounded-shell-card border-shell-line bg-surface p-6"
        >
          <DialogTitle className="font-heading text-lg font-bold text-navy">
            {tp("expiredTitle")}
          </DialogTitle>
          <DialogDescription className="text-sm leading-normal text-shell-muted">
            {tp("expiredText")}
          </DialogDescription>
          <button
            type="button"
            onClick={resume}
            disabled={pending}
            className={cn(buttonPrimary, "mt-2 self-end")}
          >
            {tp("resume")}
          </button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Barre fixe du parcours sur mobile : « Total 305 $ » et le bouton principal. */
export function MobileActionBar({
  total,
  label,
  onClick,
  disabled,
}: {
  total: string;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  const t = useTranslations("recap");
  return (
    <div
      className={cn(
        shellCard,
        "fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 rounded-none border-x-0 border-b-0 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] lg:hidden",
      )}
    >
      <span className="flex flex-none flex-col">
        <span className="text-xs text-shell-muted">{t("total")}</span>
        <b className="font-heading text-xl text-navy">{total}</b>
      </span>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={cn(buttonPrimary, "h-11 flex-1 text-[15px] disabled:opacity-70")}
      >
        {label}
      </button>
    </div>
  );
}
