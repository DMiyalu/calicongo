import type { EnrollmentStatus, Place } from "./types";

/**
 * Modèle de données de « Mes cours » (docs/04-student-courses/PROMPT.md §5).
 * Types seuls : importables par les composants client comme par le service serveur.
 * Dates calendaires au format AAAA-MM-JJ, heures de vacation au format HH:mm (fuseau du
 * campus).
 */

export type AttendanceState = "present" | "late" | "absent" | "upcoming" | "cancelled";

export type WeekDay = "mon" | "tue" | "wed" | "thu" | "fri" | "sat";

export type AssessmentKey = "quiz1" | "quiz2" | "presentation" | "final";

/** Une inscription, pour le choix du cours. */
export interface CourseSummary {
  enrollmentId: string;
  program: string;
  /** Nom court affiché dans le choix du cours (« Classic English »). */
  shortProgram: string;
  level: string;
  status: EnrollmentStatus;
  /** Début de la période : tri du plus récent au plus ancien. */
  periodStart: string;
}

export interface CourseWeek {
  number: number;
  start: string;
  end: string;
  finalExam?: boolean;
  sessions: { date: string; attendance: AttendanceState }[];
  /** Note de participation sur 5, null tant qu'elle n'est pas saisie. */
  participation: number | null;
  /** Note des devoirs sur 5, null tant qu'elle n'est pas saisie. */
  homework: number | null;
}

export interface Assessment {
  key: AssessmentKey;
  week: number;
  date: string | null;
  /** Note sur 100. */
  score: number | null;
  letter: string | null;
  published: boolean;
}

export interface ReportCardRef {
  level: string;
  enrollmentId: string;
  endedAt: string;
  finalScore: number;
  finalLetter: string;
  url: string;
}

/** Moyenne fournie par l'API : affichée telle quelle, sans recalcul. */
export interface ApiAverage {
  score: number;
  letter: string;
  final: boolean;
}

export interface CourseDetail {
  enrollmentId: string;
  program: string;
  level: string;
  classCode: string;
  status: EnrollmentStatus;
  suspensionReason?: string;
  trainer: { name: string } | null;
  schedule: { days: WeekDay[]; start: string; end: string };
  place: Place & { meetingUrl?: string };
  room: string | null;
  periodStart: string;
  periodEnd: string;
  /** Fuseau du campus : « Africa/Kinshasa » ou « Africa/Lubumbashi ». */
  timezone: string;
  weeks: CourseWeek[];
  assessments: Assessment[];
  /** Bulletins des niveaux achevés du même programme. */
  reportCards: ReportCardRef[];
  average?: ApiAverage | null;
}

/** Bulletin servi par la route protégée : le fichier, ou une URL signée de courte durée. */
export type ReportCardFile =
  { kind: "pdf"; bytes: Uint8Array; filename: string } | { kind: "redirect"; url: string };

/**
 * Source des données de « Mes cours ». L'adaptateur de démonstration (courses.mock.ts)
 * sera remplacé par un adaptateur du vrai backend, sans toucher aux règles ni à l'affichage.
 */
export interface CourseSource {
  courses(learnerId: string): Promise<CourseSummary[]>;
  /** null si l'inscription n'existe pas ou n'appartient pas à l'apprenant. */
  course(learnerId: string, enrollmentId: string): Promise<CourseDetail | null>;
  reportCard(learnerId: string, enrollmentId: string): Promise<ReportCardFile | null>;
}

/* --- Vue calculée (src/lib/learner-courses.ts) -------------------------------------- */

export type WeekStatus = "done" | "current" | "upcoming";

export interface CourseView {
  detail: CourseDetail;
  weeks: (CourseWeek & { status: WeekStatus })[];
  attendance: { rate: number; attended: number; counted: number } | null;
  participation: number | null;
  homework: number | null;
  average: { score: number; letter: string; final: boolean } | null;
  /** Lettre affichée par évaluation : celle de l'API, sinon celle de l'échelle. */
  assessmentLetters: Partial<Record<AssessmentKey, string>>;
  progress: { current: number; done: number; total: number };
  /** Bulletin du niveau affiché disponible : examen final publié. */
  reportCardReady: boolean;
}
