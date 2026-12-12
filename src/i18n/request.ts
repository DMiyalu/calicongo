import type { Messages } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import { isLocale, routing } from "./routing";

/**
 * La locale vient du segment racine `[locale]` (next/root-params), ce qui garde
 * les pages publiques statiques. Une locale explicite (route API) a la priorité.
 */
export default getRequestConfig(async ({ locale: explicit }) => {
  const candidate = explicit ?? (await rootLocale());
  const locale = isLocale(candidate) ? candidate : routing.defaultLocale;
  return {
    locale,
    messages: ((await import(`../../messages/${locale}.json`)) as { default: Messages }).default,
    timeZone: "Africa/Kinshasa",
  };
});
