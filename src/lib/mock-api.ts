/**
 * API FACTICE de l'espace myCALI. Les écrans définitifs seront refaits d'après
 * l'ancienne plateforme ; seules les formes de données (types) sont à garder.
 */
export interface LearnerDashboard {
  firstName: string;
  initials: string;
  program: string;
  level: number;
  slot: string;
  nextClass: { time: string; unit: string; room: string; teacher: string };
  week: { current: number; total: number };
  attendance: { present: number; total: number };
  average: number;
  streakDays: number;
  practice: { title: string; meta: string };
  todo: { title: string; meta: string; kind: "homework" | "test" | "payment" | "practice" }[];
  grades: { name: string; date: string; score: string }[];
  teacherComment: string;
}

const learner: LearnerDashboard = {
  firstName: "Grâce",
  initials: "GM",
  program: "CALI Classic English",
  level: 3,
  slot: "Vacation du soir",
  nextClass: {
    time: "17 h 00 – 18 h 50",
    unit: "Life 3 · Unit 6 « Journeys »",
    room: "Salle 204",
    teacher: "Mrs. [ENSEIGNANTE]",
  },
  week: { current: 6, total: 10 },
  attendance: { present: 23, total: 25 },
  average: 78,
  streakDays: 12,
  practice: {
    title: "Vocabulaire : les transports",
    meta: "10 mots de l’unité 6 · environ 5 min · fonctionne hors ligne",
  },
  todo: [
    { title: "Workbook Unit 6, exercices 1 à 4", meta: "À rendre jeudi", kind: "homework" },
    { title: "Quiz de mi-session", meta: "En ligne · 20 min · avant vendredi", kind: "test" },
    { title: "Réinscription niveau 4", meta: "Avant le [DATE]", kind: "payment" },
    { title: "Conversation avec Pépé : voyages", meta: "10 min · recommandé", kind: "practice" },
  ],
  grades: [
    { name: "Test unité 5", date: "[DATE]", score: "82 / 100" },
    { name: "Test unité 4", date: "[DATE]", score: "75 / 100" },
    { name: "Expression orale", date: "[DATE]", score: "16 / 20" },
    { name: "Test unité 3", date: "[DATE]", score: "77 / 100" },
  ],
  teacherComment: "Très bonne participation orale ; travaillez le passé simple à l’écrit.",
};

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchLearnerDashboard(): Promise<LearnerDashboard> {
  await delay(250);
  return learner;
}

export const queryKeys = {
  learnerDashboard: ["mycali", "learner", "dashboard"] as const,
};
