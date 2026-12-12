"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState, useTransition, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { IdentifierField } from "@/components/forms/IdentifierField";
import type { AuthResult } from "@/lib/actions/auth";
import { identityDefaults, identitySchema, type IdentityValues } from "@/lib/schemas/identity";
import { primaryButton } from "./authStyles";
import { useAuthError } from "./useAuthError";

interface IdentityFormProps {
  defaultValues?: IdentityValues | undefined;
  /** Champs affichés avant l'identifiant (ex. choix du profil à l'inscription). */
  before?: ReactNode;
  onSubmit: (values: IdentityValues) => Promise<AuthResult>;
  onSent: (values: IdentityValues) => void;
}

/** Saisie de l'identifiant et demande du code. */
export function IdentityForm({ defaultValues, before, onSubmit, onSent }: IdentityFormProps) {
  const t = useTranslations("auth");
  const message = useAuthError();
  const [result, setResult] = useState<AuthResult | null>(null);
  const [pending, startTransition] = useTransition();

  const form = useForm<IdentityValues>({
    resolver: zodResolver(identitySchema),
    defaultValues: defaultValues ?? identityDefaults,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  const submit = form.handleSubmit((values) => {
    setResult(null);
    startTransition(async () => {
      const res = await onSubmit(values);
      if (res.ok) onSent(values);
      else setResult(res);
    });
  });

  const error = message(result);

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-6">
      {before}
      <IdentifierField form={form} />
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-3 text-sm text-danger-ink">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className={primaryButton}>
        {t("sendCode")}
      </button>
    </form>
  );
}
