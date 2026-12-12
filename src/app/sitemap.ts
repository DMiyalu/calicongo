import type { MetadataRoute } from "next";
import { campuses } from "@/content/campuses";
import { programs } from "@/content/programs";
import { site } from "@/content/site";
import { routing } from "@/i18n/routing";

/** Pages publiques, dans chaque langue, avec leurs alternatives hreflang. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "",
    "/programmes",
    ...programs.map((p) => `/programmes/${p.slug}`),
    ...campuses.map((c) => `/campus/${c.slug}`),
    "/creer-un-compte",
    "/connexion",
  ];
  return paths.flatMap((path) =>
    routing.locales.map((locale) => ({
      url: `${site.url}/${locale}${path}`,
      changeFrequency: "weekly" as const,
      priority:
        path === "" ? 1 : path.startsWith("/campus") || path.startsWith("/programmes") ? 0.8 : 0.5,
      alternates: {
        languages: Object.fromEntries(routing.locales.map((l) => [l, `${site.url}/${l}${path}`])),
      },
    })),
  );
}
