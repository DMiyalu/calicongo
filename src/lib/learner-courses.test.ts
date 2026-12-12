import { describe, expect, it } from "vitest";
import { GRADING, type GradingConfig } from "@/config/grading";
import type { Assessment, CourseSummary, CourseWeek } from "@/server/learner/course-types";
import { demoCourseSource, samplePdf } from "@/server/learner/courses.mock";
import {
  attendanceRate,
  buildCourseView,
  courseAverage,
  courseProgress,
  dayInitial,
  defaultCourseId,
  formatDayRange,
  formatDecimal,
  formatPercent,
  formatSchedule,
  formatScheduleDays,
  formatScore,
  formatSessionDay,
  formatShortDate,
  letterFor,
  sortCourses,
  weekStatus,
  weeklyMean,
} from "./learner-courses";

const KIN = "Africa/Kinshasa";
const LUB = "Africa/Lubumbashi";
// Samedi 12 décembre 2026, 11:30 à Kinshasa (entre la semaine 3 et la semaine 4).
const SAT_12 = new Date("2026-12-12T10:30:00Z");
// Mardi 15 décembre 2026, 10:00 à Kinshasa (semaine 4, comme les captures).
const TUE_15 = new Date("2026-12-15T09:00:00Z");

function summary(overrides: Partial<CourseSummary>): CourseSummary {
  return {
    enrollmentId: "e",
    program: "CALI Classic English",
    shortProgram: "Classic English",
    level: "Level 3",
    status: "en_cours",
    periodStart: "2026-11-23",
    ...overrides,
  };
}

function week(overrides: Partial<CourseWeek>): CourseWeek {
  return {
    number: 1,
    start: "2026-12-14",
    end: "2026-12-18",
    sessions: [],
    participation: null,
    homework: null,
    ...overrides,
  };
}

function assessment(overrides: Partial<Assessment> & Pick<Assessment, "key">): Assessment {
  return { week: 1, date: null, score: null, letter: null, published: false, ...overrides };
}

describe("choix du cours", () => {
  const list = [
    summary({ enrollmentId: "done-old", status: "acheve", periodStart: "2026-01-05" }),
    summary({ enrollmentId: "done-new", status: "acheve", periodStart: "2026-09-07" }),
    summary({ enrollmentId: "paused", status: "suspendu", periodStart: "2026-11-30" }),
    summary({ enrollmentId: "active", status: "en_cours", periodStart: "2026-11-23" }),
  ];

  it("trie En cours, Suspendu, Achevé, puis du plus récent au plus ancien", () => {
    expect(sortCourses(list).map((c) => c.enrollmentId)).toEqual([
      "active",
      "paused",
      "done-new",
      "done-old",
    ]);
  });

  it("ouvre la première inscription en cours, sinon la plus récente", () => {
    expect(defaultCourseId(list)).toBe("active");
    expect(defaultCourseId(list.filter((c) => c.status !== "en_cours"))).toBe("paused");
    expect(defaultCourseId([])).toBeNull();
  });
});

describe("weekStatus", () => {
  const w = { start: "2026-12-14", end: "2026-12-18" };

  it("donne Terminée, En cours ou À venir selon le jour du campus", () => {
    expect(weekStatus(w, new Date("2026-12-19T09:00:00Z"), KIN)).toBe("done");
    expect(weekStatus(w, TUE_15, KIN)).toBe("current");
    expect(weekStatus(w, new Date("2026-12-14T00:30:00Z"), KIN)).toBe("current");
    expect(weekStatus(w, SAT_12, KIN)).toBe("upcoming");
  });

  it("suit le fuseau du campus (Lubumbashi = UTC+2)", () => {
    // 13 déc. 22:30 UTC : encore dimanche à Kinshasa, déjà lundi 14 à Lubumbashi.
    const late = new Date("2026-12-13T22:30:00Z");
    expect(weekStatus(w, late, KIN)).toBe("upcoming");
    expect(weekStatus(w, late, LUB)).toBe("current");
  });
});

describe("attendanceRate", () => {
  const weeks = [
    week({
      sessions: [
        { date: "2026-12-07", attendance: "present" },
        { date: "2026-12-09", attendance: "late" },
        { date: "2026-12-11", attendance: "absent" },
      ],
    }),
    week({
      sessions: [
        { date: "2026-12-14", attendance: "present" },
        { date: "2026-12-16", attendance: "cancelled" },
        { date: "2026-12-18", attendance: "upcoming" },
      ],
    }),
  ];

  it("compte les retards comme présences si la règle le dit", () => {
    expect(attendanceRate(weeks, TUE_15, KIN, true)).toEqual({
      rate: 75,
      attended: 3,
      counted: 4,
    });
    expect(attendanceRate(weeks, TUE_15, KIN, false)).toEqual({
      rate: 50,
      attended: 2,
      counted: 4,
    });
  });

  it("ignore les séances futures, même saisies, et renvoie null sans séance passée", () => {
    expect(attendanceRate(weeks, SAT_12, KIN, true)?.counted).toBe(3);
    expect(attendanceRate(weeks, new Date("2026-12-01T09:00:00Z"), KIN, true)).toBeNull();
  });
});

describe("weeklyMean", () => {
  it("ignore les null et arrondit à 0,1", () => {
    expect(weeklyMean([4, 3.5, 4, null])).toBe(3.8);
    expect(weeklyMean([4.5, 4, 4.5])).toBe(4.3);
    expect(weeklyMean([null, null])).toBeNull();
    expect(weeklyMean([])).toBeNull();
  });
});

describe("moyenne et lettres", () => {
  it("donne la lettre de l'échelle", () => {
    expect(letterFor(84, GRADING.scale)).toBe("B");
    expect(letterFor(91, GRADING.scale)).toBe("A");
    expect(letterFor(90, GRADING.scale)).toBe("A");
    expect(letterFor(12, GRADING.scale)).toBe("F");
  });

  const all: Assessment[] = [
    assessment({ key: "quiz1", score: 84, published: true }),
    assessment({ key: "quiz2" }),
    assessment({ key: "presentation" }),
    assessment({ key: "final" }),
  ];

  it("est provisoire tant que toutes les évaluations ne sont pas publiées", () => {
    expect(courseAverage(all, null, GRADING)).toEqual({ score: 84, letter: "B", final: false });
    expect(courseAverage(all.slice(1), null, GRADING)).toBeNull();
  });

  it("pondère les évaluations publiées et renormalise les poids", () => {
    const weighted: GradingConfig = {
      ...GRADING,
      weights: { quiz1: 10, quiz2: 10, presentation: 20, final: 60 },
    };
    const published = all.map((a) => ({
      ...a,
      published: true,
      score: { quiz1: 80, quiz2: 90, presentation: 70, final: 100 }[a.key],
    }));
    // (80×10 + 90×10 + 70×20 + 100×60) / 100 = 91
    expect(courseAverage(published, null, weighted)).toEqual({
      score: 91,
      letter: "A",
      final: true,
    });
    // Sans l'examen final : (80×10 + 90×10 + 70×20) / 40 = 77,5 → 78
    const partial = published.map((a) => (a.key === "final" ? { ...a, published: false } : a));
    expect(courseAverage(partial, null, weighted)).toEqual({
      score: 78,
      letter: "C",
      final: false,
    });
  });

  it("reprend la moyenne de l'API sans recalcul", () => {
    expect(courseAverage(all, { score: 77, letter: "B+", final: false }, GRADING)).toEqual({
      score: 77,
      letter: "B+",
      final: false,
    });
  });
});

describe("courseProgress", () => {
  it("prend la semaine en cours, ou la prochaine entre deux semaines", () => {
    expect(courseProgress(["done", "done", "done", "current", "upcoming"], "en_cours")).toEqual({
      current: 4,
      done: 3,
      total: 5,
    });
    expect(courseProgress(["done", "done", "done", "upcoming", "upcoming"], "en_cours")).toEqual({
      current: 4,
      done: 3,
      total: 5,
    });
  });

  it("est pleine pour un cours achevé ou terminé", () => {
    expect(courseProgress(["done", "current", "upcoming"], "acheve")).toEqual({
      current: 3,
      done: 3,
      total: 3,
    });
    expect(courseProgress(["done", "done"], "en_cours")).toEqual({
      current: 2,
      done: 2,
      total: 2,
    });
  });
});

describe("buildCourseView avec la démo", () => {
  const source = (now: Date) => demoCourseSource("inscrit", () => now);

  it("reproduit les captures le mardi 15 décembre", async () => {
    const detail = await source(TUE_15).course("me", "insc-classic-3b");
    if (!detail) throw new Error("cours de démo absent");
    const view = buildCourseView(detail, TUE_15, GRADING);
    expect(view.attendance).toEqual({ rate: 90, attended: 9, counted: 10 });
    expect(view.participation).toBe(3.8);
    expect(view.homework).toBe(4.3);
    expect(view.average).toEqual({ score: 84, letter: "B", final: false });
    expect(view.progress).toEqual({ current: 4, done: 3, total: 10 });
    expect(view.weeks.map((w) => w.status).slice(0, 5)).toEqual([
      "done",
      "done",
      "done",
      "current",
      "upcoming",
    ]);
    expect(view.assessmentLetters).toEqual({ quiz1: "B" });
    expect(view.reportCardReady).toBe(false);
  });

  it("suit le vrai jour : le samedi 12 décembre, rien de la semaine 4 n'est saisi", async () => {
    const detail = await source(SAT_12).course("me", "insc-classic-3b");
    if (!detail) throw new Error("cours de démo absent");
    const view = buildCourseView(detail, SAT_12, GRADING);
    expect(view.attendance).toEqual({ rate: 89, attended: 8, counted: 9 });
    expect(view.progress).toEqual({ current: 4, done: 3, total: 10 });
    expect(view.weeks[3]?.sessions.every((s) => s.attendance === "upcoming")).toBe(true);
  });

  it("donne la moyenne finale et le bulletin d'un niveau achevé", async () => {
    const detail = await source(SAT_12).course("me", "insc-classic-2a");
    if (!detail) throw new Error("cours de démo absent");
    const view = buildCourseView(detail, SAT_12, GRADING);
    expect(view.average).toEqual({ score: 91, letter: "A", final: true });
    expect(view.progress).toEqual({ current: 10, done: 10, total: 10 });
    expect(view.reportCardReady).toBe(true);
  });

  it("n'a aucun cours sans programme, et refuse un identifiant inconnu", async () => {
    const empty = demoCourseSource("sans_programme");
    expect(await empty.courses("me")).toEqual([]);
    expect(await empty.course("me", "insc-classic-3b")).toBeNull();
    expect(await source(SAT_12).course("me", "inconnu")).toBeNull();
  });

  it("produit un PDF d'exemple", () => {
    const text = new TextDecoder().decode(samplePdf(["Bulletin"]));
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
  });
});

describe("formatage", () => {
  it("écrit les notes et les taux selon la langue", () => {
    expect(formatDecimal(3.8, "fr")).toBe("3,8");
    expect(formatDecimal(3.8, "en")).toBe("3.8");
    expect(formatScore(4.5, "fr")).toBe("4,5 / 5");
    expect(formatScore(4, "fr")).toBe("4 / 5");
    expect(formatScore(84, "en", 100)).toBe("84 / 100");
    expect(formatPercent(90, "fr").replace(/\s/g, " ")).toBe("90 %");
    expect(formatPercent(90, "en")).toBe("90%");
  });

  it("écrit les dates des semaines", () => {
    expect(formatDayRange("2026-11-23", "2026-11-27", "fr")).toBe("23 – 27 nov.");
    expect(formatDayRange("2026-11-30", "2026-12-04", "fr")).toBe("30 nov. – 4 déc.");
    expect(formatDayRange("2026-12-28", "2027-01-01", "fr")).toBe("28 déc. – 1er janv.");
    expect(formatDayRange("2026-11-23", "2026-11-27", "en")).toBe("Nov 23 – 27");
    expect(formatShortDate("2027-01-30", "fr")).toBe("30 janv.");
    expect(formatShortDate("2027-01-01", "en")).toBe("Jan 1");
  });

  it("écrit l'horaire et les jours des séances", () => {
    const schedule = { days: ["mon", "wed", "fri"] as const, start: "08:00", end: "09:50" };
    expect(formatSchedule({ ...schedule, days: [...schedule.days] }, "fr")).toBe(
      "Lun · Mer · Ven · 08:00 – 09:50",
    );
    expect(formatSchedule({ ...schedule, days: [...schedule.days] }, "en")).toBe(
      "Mon · Wed · Fri · 08:00 AM – 09:50 AM",
    );
    expect(formatScheduleDays(["mon", "wed", "fri"], "fr")).toBe("lun · mer · ven");
    expect(["2026-11-30", "2026-12-02", "2026-12-04"].map((d) => dayInitial(d, "fr"))).toEqual([
      "L",
      "M",
      "V",
    ]);
    expect(["2026-11-30", "2026-12-02", "2026-12-04"].map((d) => dayInitial(d, "en"))).toEqual([
      "M",
      "W",
      "F",
    ]);
    expect(formatSessionDay("2026-12-02", "fr")).toBe("Mercredi 2 déc.");
    expect(formatSessionDay("2027-01-01", "fr")).toBe("Vendredi 1er janv.");
    expect(formatSessionDay("2026-12-02", "en")).toBe("Wednesday, Dec 2");
  });
});
