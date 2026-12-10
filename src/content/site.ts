/** Coordonnées générales du CALI (reprises de calicongo.org et de la maquette). */
export const site = {
  name: "CALI – Congo American Language Institute",
  shortName: "CALI",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://calicongo.org",
  foundingYear: 1962,
  /** Année du copyright (statique : pas de `new Date()` au prérendu). */
  copyrightYear: 2026,
  phones: [
    { display: "081 0 888 838", tel: "+243810888838" },
    { display: "081 0 888 863", tel: "+243810888863" },
  ],
  email: "info@cali.cd",
  /** Conseillers joignables via Mister Zola. */
  whatsapp: { display: "081 0 888 838", href: "https://wa.me/243810888838" },
  /** [À CONFIRMER] : liens des comptes officiels. */
  socials: [
    { id: "facebook", label: "Facebook", href: "#" },
    { id: "instagram", label: "Instagram", href: "#" },
    { id: "youtube", label: "YouTube", href: "#" },
    { id: "tiktok", label: "TikTok", href: "#" },
  ],
} as const;

export type SocialId = (typeof site.socials)[number]["id"];
