/**
 * Programmes du CALI. Les textes (nom, description, points…) sont dans
 * messages/{fr,en}.json, sous `programs.items.<id>`.
 */
import { campusIds, type CampusId } from "./campuses";

export const programIds = ["classic", "power", "online", "toefl", "partners"] as const;
export type ProgramId = (typeof programIds)[number];

export interface Program {
  id: ProgramId;
  slug: string;
  image: string;
  imagePosition: string;
  /** Pastille de marque : texte… */
  brand?: string;
  /** …ou logo (blanc, fond sombre uniquement). */
  logo?: { src: string; width: number; height: number };
  /** Date ISO de la prochaine session ; sinon le texte `date` des messages. */
  nextDate?: string;
  /** Programme proposé à l'inscription en ligne (id de `registrationPrograms`). */
  registration?: "classic" | "power";
  /** Campus où suivre le programme ([À CONFIRMER] pour Online et TOEFL). */
  campusIds: CampusId[];
}

export const programs: Program[] = [
  {
    id: "classic",
    slug: "cali-classic-english",
    image: "/images/photos/classic.jpg",
    imagePosition: "center",
    brand: "CALI",
    nextDate: "2027-01-11",
    registration: "classic",
    campusIds: [...campusIds],
  },
  {
    id: "power",
    slug: "powerenglish",
    image: "/images/photos/power.jpg",
    imagePosition: "center 30%",
    logo: { src: "/images/brand/powerenglish-logo.png", width: 600, height: 105 },
    registration: "power",
    campusIds: [...campusIds],
  },
  {
    id: "online",
    slug: "cali-online-universities",
    image: "/images/photos/online.jpg",
    imagePosition: "center 30%",
    brand: "ASU · edX",
    campusIds: [], // [À CONFIRMER] : campus équipés du laboratoire informatique
  },
  {
    id: "toefl",
    slug: "toefl-gre",
    image: "/images/photos/toefl.jpg",
    imagePosition: "center 25%",
    brand: "ETS",
    nextDate: "2026-12-19",
    campusIds: [], // [À CONFIRMER] : adresse du centre de tests ETS
  },
  {
    id: "partners",
    slug: "cali-partner-schools",
    image: "/images/photos/partners.jpg",
    imagePosition: "center 30%",
    brand: "NG Learning",
    campusIds: [],
  },
];

/** Programme du référentiel statique : erreur explicite (au build) s'il manque. */
export function requireProgram(id: ProgramId): Program {
  const program = programs.find((p) => p.id === id);
  if (!program) throw new Error(`Programme introuvable : ${id}`);
  return program;
}

export function getProgram(slug: string): Program | undefined {
  return programs.find((p) => p.slug === slug);
}

export function programHref(id: ProgramId): `/programmes/${string}` {
  const program = programs.find((p) => p.id === id);
  return `/programmes/${program?.slug ?? ""}`;
}
