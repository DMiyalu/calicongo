import type { MetadataRoute } from "next";
import { site } from "@/content/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/fr/apprenant",
        "/en/apprenant",
        "/fr/formateur",
        "/en/formateur",
        "/fr/entreprise",
        "/en/entreprise",
      ],
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
