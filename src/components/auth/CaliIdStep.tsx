"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent, type ReactNode } from "react";
import { normalizeCaliId } from "@/lib/schemas/identity";
import { cn } from "@/lib/utils";
import { FieldError, FormError, PrimaryButton } from "./AuthPrimitives";
import { fieldClass, hintClass, labelClass } from "./authStyles";

interface CaliIdStepProps {
  value: string;
  onChange: (value: string) => void;
  pending: boolean;
  error: string | null;
  /** Contenu entre l'identifiant et le bouton (case « Rester connecté »). */
  beforeSubmit?: ReactNode;
  onSubmit: () => void;
  onForgot: () => void;
}

/**
 * Connexion : un seul champ, l'identifiant CALI (`CE27-00042`). Minuscules, espaces et
 * tiret oublié sont acceptés ; l'erreur de format s'affiche après la perte du focus.
 */
export function CaliIdStep({
  value,
  onChange,
  pending,
  error,
  beforeSubmit,
  onSubmit,
  onForgot,
}: CaliIdStepProps) {
  const t = useTranslations("authFlow");
  const [touched, setTouched] = useState(false);
  const valid = normalizeCaliId(value) !== null;
  const formatError = touched && value.trim().length > 0 && !valid ? t("caliId.invalid") : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (valid && !pending) onSubmit();
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-[22px]">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor="cali-id" className={labelClass}>
            {t("caliId.label")}
          </label>
          <button
            type="button"
            onClick={onForgot}
            className="u-grow pb-[3px] text-sm font-semibold text-glory [--u-d:0.5s] [--u-h:1.5px] hover:text-navy"
          >
            {t("caliId.forgot")}
          </button>
        </div>
        <input
          id="cali-id"
          type="text"
          autoComplete="username"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={20}
          placeholder={t("caliId.placeholder")}
          aria-invalid={!!formatError}
          aria-describedby="cali-id-hint"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => setTouched(true)}
          className={cn(fieldClass, "font-medium tracking-[0.04em] uppercase")}
        />
        {formatError ? (
          <FieldError id="cali-id-hint">{formatError}</FieldError>
        ) : (
          <p id="cali-id-hint" className={hintClass}>
            {t("caliId.hint")}
          </p>
        )}
      </div>

      {beforeSubmit}
      {error && <FormError>{error}</FormError>}

      <PrimaryButton type="submit" disabled={!valid || pending}>
        {t("sendCode")}
      </PrimaryButton>
    </form>
  );
}
