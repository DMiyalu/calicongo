"use client";

import { useTranslations } from "next-intl";
import { buttonOutline } from "@/components/ui/shell-styles";

/** Erreur de chargement de l'accueil : message sobre et nouvel essai. */
export default function Error({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const t = useTranslations("mycali");
  return (
    <div role="alert" className="flex max-w-md flex-col items-start gap-3">
      <div className="flex flex-col gap-1">
        <b className="text-[15px] text-navy">{t("homeError.title")}</b>
        <p className="text-sm text-shell-muted">{t("homeError.text")}</p>
      </div>
      <button type="button" onClick={() => retry()} className={buttonOutline}>
        {t("homeError.retry")}
      </button>
    </div>
  );
}
