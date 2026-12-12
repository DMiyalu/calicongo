import type { LearnerHomeDemo } from "@/env.server";
import { dayKey } from "@/lib/learner-home";
import type {
  Assessment,
  AttendanceState,
  CourseDetail,
  CourseSource,
  CourseSummary,
  CourseWeek,
  ReportCardFile,
  WeekDay,
} from "./course-types";

/**
 * Adaptateur de DÉMONSTRATION de « Mes cours » : les données des maquettes
 * (docs/04-student-courses/design/), aux dates fixes de l'accueil (mêmes identifiants
 * d'inscription que home.mock.ts). Comme le ferait le backend, les séances pas encore
 * passées sont « à venir », les notes des semaines non terminées et les évaluations
 * futures ne sont pas publiées : la démo suit le vrai jour.
 * À remplacer par un adaptateur du vrai backend qui implémente `CourseSource`.
 */

const KINSHASA = "Africa/Kinshasa";

/** AAAA-MM-JJ + n jours. */
function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const DAY_OFFSET: Record<WeekDay, number> = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5 };

interface WeekSeed {
  /** Lundi de la semaine. */
  monday: string;
  /** Dernier jour de cours (par défaut : le dernier jour de la vacation). */
  end?: string;
  days?: WeekDay[];
  attendance?: AttendanceState[];
  participation?: number | null;
  homework?: number | null;
  finalExam?: boolean;
}

function buildWeeks(days: WeekDay[], seeds: WeekSeed[]): CourseWeek[] {
  return seeds.map((seed, i) => {
    const weekDays = seed.days ?? days;
    const last = weekDays[weekDays.length - 1] ?? "fri";
    return {
      number: i + 1,
      start: seed.monday,
      end: seed.end ?? addDays(seed.monday, DAY_OFFSET[last]),
      ...(seed.finalExam ? { finalExam: true } : {}),
      sessions: weekDays.map((day, j) => ({
        date: addDays(seed.monday, DAY_OFFSET[day]),
        attendance: seed.attendance?.[j] ?? "upcoming",
      })),
      participation: seed.participation ?? null,
      homework: seed.homework ?? null,
    };
  });
}

/** Dix lundis consécutifs à partir de `first`. */
function mondays(first: string, count = 10): string[] {
  return Array.from({ length: count }, (_, i) => addDays(first, i * 7));
}

const P = "present";
const L = "late";
const A = "absent";

/* --- CALI Classic English · Level 3 · Salle Boston, classe 3B (en cours) ---------------------------- */

const classic3bDays: WeekDay[] = ["mon", "wed", "fri"];
const classic3bMondays = mondays("2026-11-23");

const classic3b: CourseDetail = {
  enrollmentId: "insc-classic-3b",
  program: "CALI Classic English",
  level: "Level 3",
  classCode: "3B",
  status: "en_cours",
  trainer: { name: "Mr. [NOM]" },
  schedule: { days: classic3bDays, start: "08:00", end: "09:50" },
  place: { campus: "Gombe", city: "Kinshasa" },
  room: "Boston",
  periodStart: "2026-11-23",
  periodEnd: "2027-01-30",
  timezone: KINSHASA,
  weeks: buildWeeks(
    classic3bDays,
    classic3bMondays.map((monday, i): WeekSeed => {
      switch (i) {
        case 0:
          return { monday, attendance: [P, P, P], participation: 4, homework: 4.5 };
        case 1:
          return { monday, attendance: [P, L, P], participation: 3.5, homework: 4 };
        case 2:
          return { monday, attendance: [P, P, A], participation: 4, homework: 4.5 };
        case 3:
          return { monday, attendance: [P] };
        case 4:
          // Fermeture du campus le 24 décembre : la semaine s'arrête le mercredi.
          return { monday, days: ["mon", "wed"] };
        case 9:
          return { monday, end: "2027-01-30", finalExam: true };
        default:
          return { monday };
      }
    }),
  ),
  assessments: [
    { key: "quiz1", week: 3, date: "2026-12-11", score: 84, letter: "B", published: true },
    { key: "quiz2", week: 6, date: "2027-01-01", score: null, letter: null, published: false },
    {
      key: "presentation",
      week: 8,
      date: "2027-01-15",
      score: null,
      letter: null,
      published: false,
    },
    { key: "final", week: 10, date: "2027-01-30", score: null, letter: null, published: false },
  ],
  reportCards: [
    {
      level: "Level 2",
      enrollmentId: "insc-classic-2a",
      endedAt: "2026-11-13",
      finalScore: 91,
      finalLetter: "A",
      url: "/apprenant/cours/insc-classic-2a/bulletin",
    },
  ],
};

/* --- PowerEnglish · Niveau 2 (suspendu, en ligne) --------------------------------------- */

const peDays: WeekDay[] = ["tue", "thu"];

const powerEnglish: CourseDetail = {
  enrollmentId: "insc-powerenglish-2",
  program: "PowerEnglish",
  level: "Niveau 2",
  classCode: "PE-2A",
  status: "suspendu",
  suspensionReason: "reprise prévue le lundi 11 janvier.",
  trainer: { name: "Mme [NOM]" },
  schedule: { days: peDays, start: "18:00", end: "19:30" },
  place: { campus: "Zoom", city: null, online: true, meetingUrl: "https://zoom.us/j/0000000000" },
  room: null,
  periodStart: "2026-11-30",
  periodEnd: "2027-02-06",
  timezone: KINSHASA,
  weeks: buildWeeks(
    peDays,
    mondays("2026-11-30").map((monday, i): WeekSeed => {
      if (i === 0) return { monday, attendance: [P, P], participation: 4, homework: 3.5 };
      if (i === 1) return { monday, attendance: [P, "cancelled"], participation: 3.5 };
      if (i === 9) return { monday, end: "2027-02-06", finalExam: true };
      return { monday };
    }),
  ),
  assessments: [
    { key: "quiz1", week: 3, date: null, score: null, letter: null, published: false },
    { key: "quiz2", week: 6, date: null, score: null, letter: null, published: false },
    { key: "presentation", week: 8, date: null, score: null, letter: null, published: false },
    { key: "final", week: 10, date: null, score: null, letter: null, published: false },
  ],
  reportCards: [],
};

/* --- CALI Classic English · Level 2 · Salle San Pedro, classe 2A (achevé) -------------------------------- */

const classic2a: CourseDetail = {
  enrollmentId: "insc-classic-2a",
  program: "CALI Classic English",
  level: "Level 2",
  classCode: "2A",
  status: "acheve",
  trainer: { name: "Mr. [NOM]" },
  schedule: { days: classic3bDays, start: "08:00", end: "09:50" },
  place: { campus: "Gombe", city: "Kinshasa" },
  room: "San Pedro",
  periodStart: "2026-09-07",
  periodEnd: "2026-11-13",
  timezone: KINSHASA,
  weeks: buildWeeks(
    classic3bDays,
    mondays("2026-09-07").map((monday, i): WeekSeed => ({
      monday,
      attendance: i === 4 ? [P, A, P] : i === 7 ? [L, P, P] : [P, P, P],
      participation: [4, 4.5, 4, 4.5, 4, 5, 4.5, 4, 4.5, 5][i] ?? null,
      homework: [4.5, 4, 5, 4.5, 4.5, 4, 5, 4.5, 4, 5][i] ?? null,
      ...(i === 9 ? { finalExam: true } : {}),
    })),
  ),
  assessments: [
    { key: "quiz1", week: 3, date: "2026-09-25", score: 88, letter: "B", published: true },
    { key: "quiz2", week: 6, date: "2026-10-16", score: 92, letter: "A", published: true },
    { key: "presentation", week: 8, date: "2026-10-30", score: 90, letter: "A", published: true },
    { key: "final", week: 10, date: "2026-11-13", score: 94, letter: "A", published: true },
  ],
  reportCards: [],
  average: { score: 91, letter: "A", final: true },
};

const DETAILS = [classic3b, powerEnglish, classic2a];

const SHORT_PROGRAM: Record<string, string> = {
  "CALI Classic English": "Classic English",
  PowerEnglish: "PowerEnglish",
};

/** Ce que le backend publierait au jour `today` : rien de futur n'est saisi. */
function asOf(detail: CourseDetail, now: Date): CourseDetail {
  const today = dayKey(now, detail.timezone);
  return {
    ...detail,
    weeks: detail.weeks.map((week) => {
      const finished = week.end < today;
      return {
        ...week,
        sessions: week.sessions.map((s) =>
          s.date > today && s.attendance !== "cancelled" ? { ...s, attendance: "upcoming" } : s,
        ),
        participation: finished ? week.participation : null,
        homework: finished ? week.homework : null,
      };
    }),
    assessments: detail.assessments.map((a): Assessment =>
      a.date !== null && a.date > today ? { ...a, score: null, letter: null, published: false } : a,
    ),
  };
}

function summary(detail: CourseDetail): CourseSummary {
  return {
    enrollmentId: detail.enrollmentId,
    program: detail.program,
    shortProgram: SHORT_PROGRAM[detail.program] ?? detail.program,
    level: detail.level,
    status: detail.status,
    periodStart: detail.periodStart,
  };
}

/* --- PDF d'exemple ---------------------------------------------------------------------- */

/** Texte PDF : seuls les caractères ASCII imprimables, parenthèses échappées. */
function pdfText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[^\x20-\x7e]/g, "")
    .replace(/[\\()]/g, (c) => `\\${c}`);
}

/** PDF minimal valide (une page, police standard) : bulletin de démonstration. */
export function samplePdf(lines: readonly string[]): Uint8Array {
  const content = [
    "BT /F1 18 Tf 72 760 Td",
    ...lines.map((line, i) => `${i === 0 ? "" : "0 -28 Td "}(${pdfText(line)}) Tj`),
    "ET",
  ].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

/** Source de démonstration : `sans_programme` = aucune inscription. */
export function demoCourseSource(
  scenario: LearnerHomeDemo,
  now: () => Date = () => new Date(),
): CourseSource {
  const enrolled = scenario === "inscrit";
  const find = (id: string) => (enrolled ? DETAILS.find((d) => d.enrollmentId === id) : undefined);
  return {
    courses: () => Promise.resolve(enrolled ? DETAILS.map(summary) : []),
    course: (_learnerId, id) => {
      const detail = find(id);
      return Promise.resolve(detail ? asOf(detail, now()) : null);
    },
    reportCard: (_learnerId, id) => {
      const detail = find(id);
      if (!detail) return Promise.resolve(null);
      const file: ReportCardFile = {
        kind: "pdf",
        filename: `bulletin-${detail.program}-${detail.level}`
          .toLowerCase()
          .normalize("NFD")
          .replace(/[^a-z0-9]+/g, "-")
          .concat(".pdf"),
        bytes: samplePdf([
          "Bulletin de demonstration",
          `${detail.program} - ${detail.level} - ${detail.room ? `Salle ${detail.room}` : `Classe ${detail.classCode}`}`,
          "Document d'exemple : le vrai bulletin est fourni par le backend CALI.",
        ]),
      };
      return Promise.resolve(file);
    },
  };
}
