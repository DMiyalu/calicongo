"use client";

import { useTranslations } from "next-intl";
import type { AuthResult } from "@/lib/actions/auth";

/** Délai lisible : « 45 s », puis en minutes arrondies au-dessus (« 2 min »). */
export function formatDelay(seconds: number): string {
  const s = Math.max(1, Math.ceil(seconds));
  return s < 60 ? `${s} s` : `${Math.ceil(s / 60)} min`;
}

/** Message lisible pour une erreur renvoyée par une action d'authentification. */
export function useAuthError() {
  const t = useTranslations("authFlow.errors");
  return (result: AuthResult | null | undefined) => {
    if (!result?.error) return null;
    if (result.error === "tooMany") {
      return t("tooMany", { time: formatDelay(result.retryAfter ?? 60) });
    }
    return t(result.error);
  };
}
