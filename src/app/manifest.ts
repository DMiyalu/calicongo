import type { MetadataRoute } from "next";

/** PWA : myCALI s'installe sur l'écran d'accueil du téléphone. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "myCALI – Congo American Language Institute",
    short_name: "myCALI",
    description: "Cours, horaires, progression et paiements des apprenants du CALI.",
    start_url: "/fr/apprenant",
    scope: "/",
    display: "standalone",
    background_color: "#0d132d",
    theme_color: "#0d132d",
    lang: "fr",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
