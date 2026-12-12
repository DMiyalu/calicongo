"use client";

import { useTranslations } from "next-intl";
import { buttonOutline } from "@/components/ui/shell-styles";

/** Erreur des Chats : message sobre et nouvel essai. */
export default function Error({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const t = useTranslations("chats.error");
  return (
    <div role="alert" className="flex max-w-md flex-col items-start gap-3 p-5">
      <div className="flex flex-col gap-1">
        <b className="text-[15px] text-navy">{t("title")}</b>
        <p className="text-sm text-shell-muted">{t("text")}</p>
      </div>
      <button type="button" onClick={() => retry()} className={buttonOutline}>
        {t("retry")}
      </button>
    </div>
  );
}
