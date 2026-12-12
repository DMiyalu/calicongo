"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CodeForm } from "@/components/auth/CodeForm";
import { IdentityForm } from "@/components/auth/IdentityForm";
import { Link } from "@/i18n/navigation";
import { requestCode, verifyLoginCode } from "@/lib/actions/auth";
import type { IdentityValues } from "@/lib/schemas/identity";

/** Récupère `?next=` (posé par le proxy) sans bloquer le rendu statique. */
function NextFromQuery({ onNext }: { onNext: (next: string) => void }) {
  const params = useSearchParams();
  useEffect(() => {
    onNext(params.get("next") ?? "");
  }, [params, onNext]);
  return null;
}

/**
 * Connexion sans mot de passe : SMS ou e-mail, puis code à 6 chiffres.
 * Le serveur choisit l'espace selon le rôle du compte.
 */
export function LoginForm() {
  const t = useTranslations("login");
  const locale = useLocale();
  const [next, setNext] = useState("");
  const [identity, setIdentity] = useState<IdentityValues | null>(null);
  const [codeSent, setCodeSent] = useState(false);

  const signupHref = next ? { pathname: "/inscription", query: { next } } : "/inscription";

  return (
    <>
      <Suspense fallback={null}>
        <NextFromQuery onNext={setNext} />
      </Suspense>

      {identity && codeSent ? (
        <CodeForm
          identity={identity}
          submitLabel={t("submit")}
          note={t("codeNote")}
          onVerify={(code) => verifyLoginCode(locale, code, next)}
          onResend={() => requestCode("login", identity)}
          onEdit={() => setCodeSent(false)}
        />
      ) : (
        <IdentityForm
          defaultValues={identity ?? undefined}
          onSubmit={(values) => requestCode("login", values)}
          onSent={(values) => {
            setIdentity(values);
            setCodeSent(true);
          }}
        />
      )}

      <p className="mt-8 text-center text-small">
        {t("noAccount")}{" "}
        <Link
          href={signupHref}
          className="font-semibold text-navy underline-offset-2 hover:text-bronze hover:underline"
        >
          {t("createAccount")}
        </Link>
      </p>
    </>
  );
}
