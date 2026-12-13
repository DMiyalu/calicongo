import { CLASSIC_LEVEL_PRICE_USD, CLASSIC_PROGRAM } from "@/config/pricing";
import type { LearnerHomeDemo } from "@/env.server";
import type {
  ChatFeedItem,
  LearnerHomeSource,
  NotificationFeedItem,
  ProgramOffer,
  RawEnrollment,
} from "./types";

/**
 * Adaptateur de DÉMONSTRATION de l'accueil Apprenant : les données des maquettes
 * (docs/03-layout-student-home/design/). Les séances et les annonces sont placées
 * autour de l'heure courante, pour que la démo reste vraie quel que soit le jour.
 * À remplacer par un adaptateur du vrai backend qui implémente `LearnerHomeSource`.
 */

const KINSHASA = "Africa/Kinshasa";
/** Kinshasa est en UTC+1, sans heure d'été. */
const KINSHASA_OFFSET_H = 1;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Instant ISO du jour `today + dayOffset` à hh:mm, heure de Kinshasa. */
function kinshasaAt(now: Date, dayOffset: number, hours: number, minutes: number): string {
  const local = new Date(now.getTime() + KINSHASA_OFFSET_H * HOUR);
  return new Date(
    Date.UTC(
      local.getUTCFullYear(),
      local.getUTCMonth(),
      local.getUTCDate() + dayOffset,
      hours - KINSHASA_OFFSET_H,
      minutes,
    ),
  ).toISOString();
}

/** Nombre de jours jusqu'au prochain lundi (jamais aujourd'hui). */
function daysToMonday(now: Date): number {
  const weekday = new Date(now.getTime() + KINSHASA_OFFSET_H * HOUR).getUTCDay();
  return (1 - weekday + 7) % 7 || 7;
}

function enrollments(now: Date): RawEnrollment[] {
  const monday = daysToMonday(now);
  return [
    {
      id: "insc-classic-2a",
      program: "CALI Classic English",
      shortProgram: "Classic",
      level: "Level 2",
      classCode: "2A",
      room: "San Pedro",
      place: { campus: "Gombe", city: "Kinshasa" },
      periodStart: "2026-09-07",
      periodEnd: "2026-11-13",
      learnersCount: 20,
      status: "acheve",
      timeZone: KINSHASA,
      sessions: [],
    },
    {
      id: "insc-powerenglish-2",
      program: "PowerEnglish",
      shortProgram: "PowerEnglish",
      level: "Niveau 2",
      classCode: "PE-2A",
      room: null,
      place: { campus: "Zoom", city: null, online: true },
      periodStart: "2026-11-30",
      periodEnd: "2027-02-06",
      learnersCount: 12,
      status: "suspendu",
      timeZone: KINSHASA,
      // Inscription suspendue : cette séance plus proche n'est pas « ma prochaine séance ».
      sessions: [
        {
          start: kinshasaAt(now, 1, 18, 0),
          end: kinshasaAt(now, 1, 19, 30),
          room: null,
          cancelled: false,
        },
      ],
    },
    {
      id: "insc-classic-3b",
      program: "CALI Classic English",
      shortProgram: "Classic",
      level: "Level 3",
      classCode: "3B",
      room: "Boston",
      place: { campus: "Gombe", city: "Kinshasa" },
      periodStart: "2026-11-23",
      periodEnd: "2027-01-30",
      learnersCount: 18,
      status: "en_cours",
      timeZone: KINSHASA,
      sessions: [
        // Séance annulée : exclue.
        {
          start: kinshasaAt(now, 1, 8, 0),
          end: kinshasaAt(now, 1, 9, 50),
          room: "Boston",
          cancelled: true,
        },
        {
          start: kinshasaAt(now, monday, 8, 0),
          end: kinshasaAt(now, monday, 9, 50),
          room: "Boston",
          cancelled: false,
        },
        {
          start: kinshasaAt(now, monday + 2, 8, 0),
          end: kinshasaAt(now, monday + 2, 9, 50),
          room: "Boston",
          cancelled: false,
        },
      ],
    },
  ];
}

function notifications(now: Date): NotificationFeedItem[] {
  return [
    {
      kind: "notification",
      id: "notif-salle-3b",
      source: "Salle Boston",
      text: "Changement de salle : votre séance de lundi aura lieu exceptionnellement en salle Chicago.",
      href: "/apprenant/cours/insc-classic-3b",
      at: new Date(now.getTime() - 0.4 * HOUR).toISOString(),
      unread: true,
    },
    {
      kind: "notification",
      id: "notif-recu-pe",
      source: "Paiements",
      text: "Votre reçu de paiement PowerEnglish est disponible.",
      href: "/apprenant/paiements",
      at: new Date(now.getTime() - 2 * DAY).toISOString(),
      unread: false,
    },
  ];
}

function channelLastMessages(now: Date): ChatFeedItem[] {
  return [
    {
      kind: "chat",
      id: "msg-general-fermeture",
      channelId: "general",
      channelName: "#général",
      author: { name: "Administration CALI", initials: "CA", role: "admin" },
      text: "Le campus de Gombe sera fermé le 24 décembre. Reprise des cours le lundi 28.",
      at: kinshasaAt(now, -1, 15, 30),
      unread: true,
    },
    {
      kind: "chat",
      id: "msg-classe-3b-quiz",
      channelId: "classic-level-3-boston",
      channelName: "#classic-level-3-boston",
      author: { name: "Mr. [NOM]", initials: "MR", role: "formateur" },
      text: "Quiz 2 vendredi : révisez l’unité 6. Bon week-end à tous !",
      at: new Date(now.getTime() - 0.7 * HOUR).toISOString(),
      unread: false,
    },
  ];
}

/** Nombres en toutes lettres (descriptions de l'API, en français). */
const WORDS = [
  "zéro",
  "un",
  "deux",
  "trois",
  "quatre",
  "cinq",
  "six",
  "sept",
  "huit",
  "neuf",
  "dix",
  "onze",
  "douze",
];
const word = (n: number) => WORDS[n] ?? String(n);
const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** « Huit niveaux, de Foundation au Level 7. Dix semaines par niveau. » (src/config/pricing.ts) */
function classicDescription(): string {
  const { levels, firstLevel, lastLevel, weeksPerLevel } = CLASSIC_PROGRAM;
  return `${capitalized(word(levels))} niveaux, de ${firstLevel} au ${lastLevel}. ${capitalized(word(weeksPerLevel))} semaines par niveau.`;
}

const offers: ProgramOffer[] = [
  {
    id: "cali-classic-english",
    name: "CALI Classic English",
    description: classicDescription(),
    imageUrl: null,
    places: [
      { campus: "Gombe", city: "Kinshasa" },
      { campus: "Limete", city: "Kinshasa" },
      { campus: "Pigeon", city: "Kinshasa" },
      { campus: "Kinkole", city: "Kinshasa" },
      { campus: "Lubumbashi", city: "Lubumbashi" },
    ],
    kind: "cours",
    current: {
      id: "classic-2026-11",
      start: "2026-11-23",
      end: "2027-01-30",
      registrationOpen: false,
    },
    next: { id: "classic-2027-02", start: "2027-02-08", end: "2027-04-17", registrationOpen: true },
    fees: [
      { label: "perLevel", amount: CLASSIC_LEVEL_PRICE_USD, currency: "USD" },
      { label: "levelTest", amount: 10, currency: "USD" },
    ],
    detailsUrl: "/programmes/cali-classic-english",
  },
  {
    id: "powerenglish",
    name: "PowerEnglish",
    description: "L’anglais professionnel, sur campus ou en ligne.",
    imageUrl: null,
    places: [
      { campus: "Gombe", city: "Kinshasa" },
      { campus: "Zoom", city: null, online: true },
    ],
    kind: "cours",
    current: { id: "pe-2026-11", start: "2026-11-30", end: "2027-02-06", registrationOpen: false },
    next: { id: "pe-2027-02", start: "2027-02-15", end: "2027-04-25", registrationOpen: true },
    fees: [{ label: "perSession", amount: null, currency: "USD" }],
    detailsUrl: "/programmes/powerenglish",
  },
  {
    id: "toefl-gre",
    name: "TOEFL & GRE",
    description: "Centre de test agréé, avec préparation chez nos écoles partenaires.",
    imageUrl: null,
    places: [{ campus: "[CAMPUS]", city: "Kinshasa" }],
    kind: "test",
    current: { id: "toefl-2026-12-19", start: "2026-12-19", registrationOpen: false, full: true },
    next: { id: "toefl-2027-01-16", start: "2027-01-16", registrationOpen: true },
    fees: [{ label: "perTest", amount: null, currency: "USD" }],
    detailsUrl: "/programmes/toefl-gre",
  },
];

/** Source de démonstration : `sans_programme` = aucune inscription ni annonce. */
export function demoLearnerHomeSource(
  scenario: LearnerHomeDemo,
  now: () => Date = () => new Date(),
): LearnerHomeSource {
  const enrolled = scenario === "inscrit";
  return {
    enrollments: () => Promise.resolve(enrolled ? enrollments(now()) : []),
    notifications: () => Promise.resolve(enrolled ? notifications(now()) : []),
    channelLastMessages: () => Promise.resolve(enrolled ? channelLastMessages(now()) : []),
    publishedOffers: () => Promise.resolve(offers),
  };
}
