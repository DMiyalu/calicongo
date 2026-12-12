"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import type { AuthResult } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";
import { BackArrow, FormError, PrimaryButton } from "./AuthPrimitives";
import { hintClass, introClass, titleClass } from "./authStyles";
import { OTP_LENGTH, OtpBoxes, cleanCode } from "./OtpBoxes";
import { useAuthError } from "./useAuthError";

/** « 0:45 » */
function formatWait(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

interface OtpCredential extends Credential {
  code: string;
}

/**
 * WebOTP (Android / Chrome) : lit le code du SMS reçu, si le navigateur le
 * permet. Sans effet ailleurs.
 */
function useWebOtp(enabled: boolean, onCode: (code: string) => void) {
  useEffect(() => {
    if (!enabled || typeof window === "undefined" || !("OTPCredential" in window)) return;
    const controller = new AbortController();
    navigator.credentials
      .get({ otp: { transport: ["sms"] }, signal: controller.signal } as CredentialRequestOptions)
      .then((credential) => {
        const code = (credential as OtpCredential | null)?.code;
        if (code) onCode(cleanCode(code));
      })
      .catch(() => {
        // Annulé ou refusé : la saisie manuelle reste possible.
      });
    return () => controller.abort();
  }, [enabled, onCode]);
}

interface OtpStepProps {
  /** Canal du code ; null en connexion (SMS ou e-mail, choisi par l'API selon le compte). */
  channel: "sms" | "email" | null;
  destination: string;
  submitLabel: string;
  /** Délai initial avant de pouvoir renvoyer le code (secondes). */
  resendIn: number;
  /** Indicateur d'étapes (création de compte). */
  steps?: ReactNode | undefined;
  onBack: () => void;
  onVerify: (code: string) => Promise<AuthResult>;
  onResend: () => Promise<AuthResult>;
  onVerified?: ((result: AuthResult) => void) | undefined;
}

/** Saisie du code à 6 chiffres, renvoi après le compte à rebours, retour à l'identifiant. */
export function OtpStep({
  channel,
  destination,
  submitLabel,
  resendIn,
  steps,
  onBack,
  onVerify,
  onResend,
  onVerified,
}: OtpStepProps) {
  const t = useTranslations("authFlow.otp");
  const message = useAuthError();
  const [code, setCode] = useState("");
  const [result, setResult] = useState<AuthResult | null>(null);
  const [resent, setResent] = useState(false);
  const [wait, setWait] = useState(resendIn);
  const [pending, startTransition] = useTransition();

  useWebOtp(channel !== "email", setCode);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = () => {
    if (code.length !== OTP_LENGTH) return;
    setResult(null);
    startTransition(async () => {
      const res = await onVerify(code);
      if (res.ok) onVerified?.(res);
      else {
        setResult(res);
        setCode("");
        if (res.retryAfter) setWait(res.retryAfter);
      }
    });
  };

  const resend = () => {
    setResult(null);
    setResent(false);
    startTransition(async () => {
      const res = await onResend();
      if (res.ok) {
        setResent(true);
        setCode("");
        setWait(res.resendIn ?? resendIn);
      } else {
        setResult(res);
        if (res.retryAfter) setWait(res.retryAfter);
      }
    });
  };

  const error = message(result);
  const expired = result?.error === "expired";

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        verify();
      }}
      className="flex flex-col gap-[22px]"
    >
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-muted transition-colors hover:text-navy"
      >
        <BackArrow />
        {channel === null ? t("editId") : channel === "sms" ? t("editPhone") : t("editEmail")}
      </button>

      <div>
        <h1
          tabIndex={-1}
          className={cn(titleClass, "mb-2 text-[34px] leading-[1.1] tracking-[-0.025em]")}
        >
          {t("title")}
        </h1>
        <p className={introClass}>
          {t.rich(channel === null ? "sentLogin" : channel === "sms" ? "sentSms" : "sentEmail", {
            dest: destination,
            b: (chunks) => <b className="whitespace-nowrap text-navy">{chunks}</b>,
          })}
        </p>
      </div>

      {steps}

      <OtpBoxes
        value={code}
        onChange={(next) => {
          setCode(next);
          if (result?.error === "code") setResult(null);
        }}
        label={t("label")}
        invalid={result?.error === "code"}
        describedBy="otp-expiry"
      />

      <p className="-mt-1.5 text-sm text-muted">
        {t("noCode")}{" "}
        {wait > 0 ? (
          <span className="text-placeholder">{t("resendIn", { time: formatWait(wait) })}</span>
        ) : (
          <button
            type="button"
            onClick={resend}
            disabled={pending}
            className="u-grow pb-[3px] font-bold text-glory [--u-d:0.5s] [--u-h:1.5px]"
          >
            {t("resend")}
          </button>
        )}
      </p>

      {error && <FormError>{error}</FormError>}
      {resent && !error && (
        <p role="status" className="text-sm font-medium text-success">
          {t("resent")}
        </p>
      )}

      <PrimaryButton type="submit" disabled={pending || expired || code.length < OTP_LENGTH}>
        {submitLabel}
      </PrimaryButton>

      <p id="otp-expiry" className={cn(hintClass, "leading-[1.55]")}>
        {t("expiry")}
      </p>
    </form>
  );
}
