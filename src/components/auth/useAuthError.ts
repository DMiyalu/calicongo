"use client";

import { useTranslations } from "next-intl";
import type { AuthResult } from "@/lib/actions/auth";

/** Message lisible pour une erreur renvoyée par une action d'authentification. */
export function useAuthError() {
  const t = useTranslations("auth");
  return (result: AuthResult | null | undefined) => {
    if (!result?.error) return null;
    if (result.error === "rateLimited") {
      return t("errors.rateLimited", { seconds: result.retryAfter ?? 60 });
    }
    return t(`errors.${result.error}`);
  };
}
