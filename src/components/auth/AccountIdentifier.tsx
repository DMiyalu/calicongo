"use client";

import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { introClass, primaryButtonClass, titleClass } from "./authStyles";

type Href = ComponentProps<typeof Link>["href"];

/** Identifiant CALI mis en valeur (lisible, sélectionnable). */
function IdentifierCard({ label, identifier }: { label?: string; identifier: string }) {
  return (
    <div className="rounded-2xl border-[1.5px] border-field bg-mist px-5 py-4">
      {label && <p className="mb-1 text-[13px] font-semibold text-muted">{label}</p>}
      <p className="font-heading text-[30px] leading-tight font-extrabold tracking-[0.04em] text-navy select-all">
        {identifier}
      </p>
    </div>
  );
}

function LinkButton({ href, children }: { href: Href; children: React.ReactNode }) {
  return (
    <Link href={href} className={primaryButtonClass}>
      {children}
      <ArrowRightIcon
        aria-hidden
        className="transition-transform duration-350 group-hover/btn:translate-x-[3px]"
      />
    </Link>
  );
}

const headingClass = cn(titleClass, "mb-2 text-[34px] leading-[1.1] tracking-[-0.025em]");

/** Création de compte avec un contact déjà inscrit : identifiant proposé, aucune session ouverte. */
export function ExistingAccount({
  destination,
  identifier,
  loginHref,
}: {
  destination: string;
  identifier: string;
  loginHref: Href;
}) {
  const t = useTranslations("authFlow.existing");
  return (
    <div className="flex flex-col gap-[22px]">
      <div>
        <h1 tabIndex={-1} className={headingClass}>
          {t("title")}
        </h1>
        <p className={introClass}>
          {t.rich("text", {
            dest: destination,
            b: (chunks) => <b className="whitespace-nowrap text-navy">{chunks}</b>,
          })}
        </p>
      </div>
      <IdentifierCard identifier={identifier} />
      <LinkButton href={loginHref}>{t("cta")}</LinkButton>
    </div>
  );
}

/** Compte créé : l'identifiant CALI s'affiche avant d'entrer dans l'espace. */
export function SignupDone({ identifier, href }: { identifier: string; href: string }) {
  const t = useTranslations("authFlow.done");
  return (
    <div className="flex flex-col gap-[22px]">
      <h1 tabIndex={-1} className={headingClass}>
        {t("title")}
      </h1>
      <IdentifierCard label={t("label")} identifier={identifier} />
      <p className={introClass}>{t("note")}</p>
      <LinkButton href={href}>{t("cta")}</LinkButton>
    </div>
  );
}
