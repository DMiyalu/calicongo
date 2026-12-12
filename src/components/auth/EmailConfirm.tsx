"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { Link } from "@/i18n/navigation";
import { confirmEmail, type AuthResult } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";
import { FormError, PrimaryButton } from "./AuthPrimitives";
import { introClass, primaryButtonClass, titleClass } from "./authStyles";
import { useAuthError } from "./useAuthError";

/** Jeton du lien `…/connexion/email#token=…` (le fragment n'est jamais envoyé au serveur). */
function tokenFromHash(hash: string): string | null {
  const value = new URLSearchParams(hash.replace(/^#/, "")).get("token");
  return value?.trim() ? value.trim() : null;
}

/**
 * Confirmation d'une nouvelle adresse e-mail. Le jeton est lu dans le fragment puis
 * effacé de la barre d'adresse ; il ne sert qu'une fois, donc l'appel part au clic
 * (pas dans un effet, que React exécute deux fois en développement).
 */
export function EmailConfirm() {
  const t = useTranslations("authFlow.emailConfirm");
  const message = useAuthError();
  const token = useRef<string | null>(null);
  const [state, setState] = useState<"reading" | "ready" | "missing" | "done">("reading");
  const [result, setResult] = useState<AuthResult | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const found = tokenFromHash(window.location.hash);
    if (found) {
      token.current = found;
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    // Second passage (développement) : le fragment est déjà effacé, le jeton est gardé.
    setState(token.current ? "ready" : "missing");
  }, []);

  const confirm = () => {
    const value = token.current;
    if (!value) return;
    setResult(null);
    startTransition(async () => {
      const res = await confirmEmail(value);
      if (res.ok) {
        token.current = null;
        setState("done");
      } else setResult(res);
    });
  };

  const heading = cn(titleClass, "mb-2 text-[34px] leading-[1.1] tracking-[-0.025em]");
  const error = state === "missing" ? t("missing") : message(result);
  const used = result?.error === "linkExpired";

  return (
    <div className="flex flex-col gap-[22px]">
      <div>
        <h1 tabIndex={-1} className={heading}>
          {state === "done" ? t("doneTitle") : t("title")}
        </h1>
        <p role={state === "done" ? "status" : undefined} className={introClass}>
          {state === "done" ? t("done") : t("intro")}
        </p>
      </div>

      {error && <FormError>{error}</FormError>}

      {state === "done" || state === "missing" || used ? (
        <Link href="/connexion" className={primaryButtonClass}>
          {t("toLogin")}
        </Link>
      ) : (
        <PrimaryButton type="button" onClick={confirm} disabled={state !== "ready" || pending}>
          {t("submit")}
        </PrimaryButton>
      )}
    </div>
  );
}
