/**
 * Les 5 campus. Les textes traduisibles (repère, présentation) sont dans
 * messages/{fr,en}.json, sous `campuses.items.<id>`.
 *
 * PHOTOS PROVISOIRES : `cardImage` et `heroImage` doivent être remplacées par
 * une photo de la cour de chaque campus.
 */
export const campusIds = ["gombe", "limete", "binzaPigeon", "kinkole", "lubumbashi"] as const;
export type CampusId = (typeof campusIds)[number];

export interface Campus {
  id: CampusId;
  slug: string;
  name: string;
  /** Ville affichée sur la page du campus. */
  city: string;
  /** Ville ou province affichée sur la carte de la landing. */
  region: string;
  address: string;
  phone: { display: string; tel: string };
  cardImage: string;
  cardPosition: string;
  heroImage: string;
  hasPowerEnglish: boolean;
  /** [À CONFIRMER] : coordonnées GPS pour la carte et le lien « Itinéraire ». */
  geo?: { lat: number; lng: number };
}

const phone863 = { display: "081 0 888 863", tel: "+243810888863" };

export const campuses: Campus[] = [
  {
    id: "gombe",
    slug: "gombe",
    name: "Gombe",
    city: "Kinshasa",
    region: "Kinshasa",
    address: "81 bis, avenue Goma, Gombe",
    phone: phone863,
    cardImage: "/images/campus/celebration.jpg",
    cardPosition: "center",
    heroImage: "/images/photos/students.jpg",
    hasPowerEnglish: true,
  },
  {
    id: "limete",
    slug: "limete",
    name: "Limete",
    city: "Kinshasa",
    region: "Kinshasa",
    address: "3, avenue Saint Christophe, Limete FUNA",
    phone: { display: "081 0 888 838", tel: "+243810888838" },
    cardImage: "/images/campus/kids.jpg",
    cardPosition: "center",
    heroImage: "/images/photos/classic.jpg",
    hasPowerEnglish: true,
  },
  {
    id: "binzaPigeon",
    slug: "binza-pigeon",
    name: "Binza Pigeon",
    city: "Kinshasa",
    region: "Kinshasa",
    address: "41, avenue Kananga, Binza Pigeon",
    phone: phone863,
    cardImage: "/images/photos/online.jpg",
    cardPosition: "30% center",
    heroImage: "/images/campus/grads2.jpg",
    hasPowerEnglish: true,
  },
  {
    id: "kinkole",
    slug: "kinkole",
    name: "Kinkole",
    city: "Kinshasa",
    region: "Kinshasa",
    address: "2, avenue Mpongo, Kinkole Pêcheur, Nsele",
    phone: phone863,
    cardImage: "/images/campus/grads2.jpg",
    cardPosition: "center",
    heroImage: "/images/campus/celebration.jpg",
    hasPowerEnglish: true,
  },
  {
    id: "lubumbashi",
    slug: "lubumbashi",
    name: "Lubumbashi",
    city: "Lubumbashi",
    region: "Haut-Katanga",
    address: "Avenue Tabora / Mama Yemo",
    phone: { display: "090 46 56 991", tel: "+243904656991" },
    cardImage: "/images/photos/power.jpg",
    cardPosition: "center",
    heroImage: "/images/photos/partners.jpg",
    hasPowerEnglish: true,
  },
];

export function getCampus(slug: string): Campus | undefined {
  return campuses.find((c) => c.slug === slug);
}
