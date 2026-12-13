import { getLocale, getTranslations } from "next-intl/server";
import { elides, sessionMonth } from "@/lib/enrollment";
import type { Recap } from "@/server/learner/enrollment-types";

/**
 * Sous-titres du header des pages d'inscription : « CALI Classic English · Level 3 ·
 * Session de février 2027 » (ordinateur) et « Classic English · Level 3 » (mobile).
 */
export async function enrollHeading(
  recap: Pick<Recap, "program" | "shortProgram" | "level" | "session">,
) {
  const t = await getTranslations("enroll");
  const locale = await getLocale();
  const parts = [recap.program, recap.level];
  if (recap.session) {
    const month = sessionMonth(recap.session.start, locale);
    parts.push(t("sessionName", { month, elide: elides(month) ? "yes" : "no" }));
  }
  return {
    title: t("title"),
    subtitle: parts.join(" · "),
    short: `${recap.shortProgram} · ${recap.level}`,
  };
}
