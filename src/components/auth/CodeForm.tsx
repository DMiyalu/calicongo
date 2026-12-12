"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { OtpInput } from "@/components/forms/OtpInput";
import type { AuthResult } from "@/lib/actions/auth";
import { displayIdentifier, type IdentityValues } from "@/lib/schemas/identity";
import { primaryButton } from "./authStyles";
import { useAuthError } from "./useAuthError";

const RESEND_DELAY = 60;

interface CodeFormProps {
  identity: IdentityValues;
  submitLabel: string;
  note?: string;
  onVerify: (code: string) => Promise<AuthResult>;
  onResend: () => Promise<AuthResult>;
  onEdit: () => void;
  onVerified?: () => void;
}

/** Saisie du code à 6 chiffres, renvoi (après 60 s) et retour à l'identifiant. */
export function CodeForm({
  identity,
  submitLabel,
  note,
  onVerify,
  onResend,
  onEdit,
  onVerified,
}: CodeFormProps) {
  const t = useTranslations("auth");
  const message = useAuthError();
  const [code, setCode] = useState("");
  const [result, setResult] = useState<AuthResult | null>(null);
  const [resent, setResent] = useState(false);
  const [wait, setWait] = useState(RESEND_DELAY);
  const [pending, startTransition] = useTransition();
  const firstDigit = useRef<HTMLDivElement>(null);

  useEffect(() => {
    firstDigit.current?.querySelector("input")?.focus();
  }, []);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = () => {
    if (!/^\d{6}$/.test(code)) {
      setResult({ error: "code" });
      return;
    }
    setResult(null);
    startTransition(async () => {
      const res = await onVerify(code);
      if (res.ok) onVerified?.();
      else {
        setResult(res);
        setCode("");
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
        setWait(RESEND_DELAY);
        setCode("");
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
      className="flex flex-col gap-5"
    >
      <div>
        <p className="text-base">
          {t("codeSentTo", { channel: identity.channel })}{" "}
          <b className="whitespace-nowrap text-navy">{displayIdentifier(identity)}</b>
        </p>
        <button
          type="button"
          onClick={onEdit}
          className="mt-1 text-sm font-semibold text-navy underline underline-offset-2 hover:text-bronze"
        >
          {t("change")}
        </button>
        {note && <p className="mt-2 text-sm text-muted">{note}</p>}
      </div>

      <div ref={firstDigit}>
        <label htmlFor="otp-code" className="mb-2 block text-sm font-semibold">
          {t("codeLabel")}
        </label>
        <OtpInput
          idPrefix="otp-code"
          value={code}
          onChange={setCode}
          invalid={result?.error === "code"}
          describedBy={error ? "otp-error" : "otp-help"}
          digitLabel={(index) => t("codeDigit", { index })}
        />
        <p id="otp-help" className="mt-2 text-sm text-muted">
          {t("codeExpiry")}
        </p>
      </div>

      {error && (
        <p
          id="otp-error"
          role="alert"
          className="rounded-lg bg-danger-soft px-3.5 py-3 text-sm text-danger-ink"
        >
          {error}
        </p>
      )}
      {resent && !error && (
        <p role="status" className="text-sm font-medium text-success">
          {t("resent")}
        </p>
      )}

      <button
        type="submit"
        disabled={pending || expired || code.length < 6}
        className={primaryButton}
      >
        {submitLabel}
      </button>

      <p className="text-center text-sm text-muted">
        {wait > 0 ? (
          t("resendIn", { seconds: wait })
        ) : (
          <button
            type="button"
            onClick={resend}
            disabled={pending}
            className="font-semibold text-navy underline underline-offset-2 hover:text-bronze"
          >
            {t("resend")}
          </button>
        )}
      </p>
    </form>
  );
}
