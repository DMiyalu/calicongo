import type { Metadata } from "next";
import { site } from "@/content/site";
import { routing, type Locale } from "@/i18n/routing";

/** Canonique et alternatives hreflang pour un chemin (sans préfixe de langue). */
export function alternates(locale: Locale, path = ""): Metadata["alternates"] {
  const languages = Object.fromEntries(routing.locales.map((l) => [l, `/${l}${path}`]));
  return {
    canonical: `/${locale}${path}`,
    languages: { ...languages, "x-default": `/${routing.defaultLocale}${path}` },
  };
}

export function pageMetadata({
  locale,
  path = "",
  title,
  description,
  image = "/images/photos/students.jpg",
}: {
  locale: Locale;
  path?: string;
  title: string;
  description?: string;
  image?: string;
}): Metadata {
  return {
    title,
    description,
    alternates: alternates(locale, path),
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: locale === "fr" ? "fr_CD" : "en_US",
      url: `/${locale}${path}`,
      title,
      description,
      images: [{ url: image, width: 1200, height: 800 }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
