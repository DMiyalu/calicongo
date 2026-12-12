import { describe, expect, it } from "vitest";
import { demoLearnerHomeSource } from "@/server/learner/home.mock";
import type { ChatFeedItem, NotificationFeedItem, RawEnrollment } from "@/server/learner/types";
import {
  buildFeed,
  buildLearnerHome,
  dateTile,
  dayKey,
  formatAmount,
  formatLongDay,
  formatPeriod,
  formatPlaces,
  formatRelative,
  formatTestDate,
  formatTimeRange,
  learnerTimeZone,
  pickNextSession,
  placeCampus,
  placeLine,
  sortEnrollments,
} from "./learner-home";

const KIN = "Africa/Kinshasa";
const LUB = "Africa/Lubumbashi";
// Samedi 12 décembre 2026, 11:30 à Kinshasa.
const NOW = new Date("2026-12-12T10:30:00Z");

function enrollment(overrides: Partial<RawEnrollment>): RawEnrollment {
  return {
    id: "e",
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
    timeZone: KIN,
    sessions: [],
    ...overrides,
  };
}

const slot = (start: string, extra: Partial<RawEnrollment["sessions"][number]> = {}) => ({
  start,
  end: start.replace(/T(\d\d)/, (_, h: string) => `T${String(Number(h) + 1).padStart(2, "0")}`),
  room: "Boston",
  cancelled: false,
  ...extra,
});

function chat(id: string, at: string, unread = false): ChatFeedItem {
  return {
    kind: "chat",
    id,
    channelId: "general",
    channelName: "#général",
    author: { name: "Administration CALI", initials: "CA", role: "admin" },
    text: "…",
    at,
    unread,
  };
}

function notif(id: string, at: string, unread = false): NotificationFeedItem {
  return { kind: "notification", id, source: "Paiements", text: "…", href: "/x", at, unread };
}

describe("sortEnrollments", () => {
  it("en cours, puis suspendu, puis achevé ; à statut égal, le plus récent d'abord", () => {
    const rows = sortEnrollments([
      enrollment({ id: "a", status: "acheve", periodStart: "2026-09-07" }),
      enrollment({ id: "s", status: "suspendu" }),
      enrollment({ id: "old", status: "en_cours", periodStart: "2026-09-01" }),
      enrollment({ id: "new", status: "en_cours", periodStart: "2026-11-23" }),
    ]);
    expect(rows.map((r) => r.id)).toEqual(["new", "old", "s", "a"]);
  });
});

describe("pickNextSession", () => {
  it("prend la séance future la plus proche, tous programmes en cours confondus", () => {
    const next = pickNextSession(
      [
        enrollment({ id: "a", sessions: [slot("2026-12-16T07:00:00Z")] }),
        enrollment({
          id: "b",
          program: "PowerEnglish",
          timeZone: LUB,
          sessions: [slot("2026-12-14T07:00:00Z"), slot("2026-12-11T07:00:00Z")],
        }),
      ],
      NOW,
    );
    expect(next).toMatchObject({ enrollmentId: "b", program: "PowerEnglish", timeZone: LUB });
    expect(next?.start).toBe("2026-12-14T07:00:00Z");
  });

  it("exclut les séances annulées et les inscriptions suspendues ou achevées", () => {
    const next = pickNextSession(
      [
        enrollment({ id: "s", status: "suspendu", sessions: [slot("2026-12-13T07:00:00Z")] }),
        enrollment({ id: "d", status: "acheve", sessions: [slot("2026-12-13T07:00:00Z")] }),
        enrollment({
          id: "c",
          sessions: [
            slot("2026-12-13T07:00:00Z", { cancelled: true }),
            slot("2026-12-15T07:00:00Z"),
          ],
        }),
      ],
      NOW,
    );
    expect(next).toMatchObject({ enrollmentId: "c", start: "2026-12-15T07:00:00Z" });
  });

  it("une séance en ligne n'a pas de salle ; aucune séance à venir → null", () => {
    const online = enrollment({
      place: { campus: "Zoom", city: null, online: true },
      sessions: [slot("2026-12-14T07:00:00Z")],
    });
    expect(pickNextSession([online], NOW)?.room).toBeNull();
    expect(
      pickNextSession([enrollment({ sessions: [slot("2026-12-01T07:00:00Z")] })], NOW),
    ).toBeNull();
  });
});

describe("buildFeed", () => {
  it("fusionne, trie du plus récent au plus ancien, garde 5 éléments et compte leurs non-lus", () => {
    const { feed, feedUnread } = buildFeed(
      [notif("n1", "2026-12-12T09:00:00Z", true), notif("n2", "2026-12-01T09:00:00Z", true)],
      [
        chat("c1", "2026-12-12T10:00:00Z", true),
        chat("c2", "2026-12-11T10:00:00Z"),
        chat("c3", "2026-12-10T10:00:00Z"),
        chat("c4", "2026-12-09T10:00:00Z"),
      ],
    );
    expect(feed.map((i) => i.id)).toEqual(["c1", "n1", "c2", "c3", "c4"]);
    expect(feedUnread).toBe(2);
  });
});

describe("buildLearnerHome", () => {
  it("sans aucune inscription : cas « sans programme » avec les offres", () => {
    const home = buildLearnerHome(
      {
        enrollments: [],
        notifications: [notif("n", NOW.toISOString(), true)],
        messages: [],
        offers: [],
      },
      NOW,
    );
    expect(home).toEqual({ state: "sans_programme", programs: [], unreadNotifications: 1 });
  });

  it("dès une inscription, même achevée : cas « inscrit »", () => {
    const home = buildLearnerHome(
      {
        enrollments: [enrollment({ status: "acheve" })],
        notifications: [],
        messages: [],
        offers: [],
      },
      NOW,
    );
    expect(home).toMatchObject({
      state: "inscrit",
      nextSession: null,
      activeCount: 0,
      current: null,
    });
  });

  it("données de démonstration : 3 inscriptions, prochaine séance lundi 08:00, 4 annonces", async () => {
    const src = demoLearnerHomeSource("inscrit", () => NOW);
    const home = buildLearnerHome(
      {
        enrollments: await src.enrollments("x"),
        notifications: await src.notifications("x"),
        messages: await src.channelLastMessages("x"),
        offers: await src.publishedOffers(),
      },
      NOW,
    );
    if (home.state !== "inscrit") throw new Error("état inattendu");
    expect(home.enrollments.map((e) => e.status)).toEqual(["en_cours", "suspendu", "acheve"]);
    expect(home.nextSession).toMatchObject({
      classCode: "3B",
      room: "Boston",
      classRoom: "Boston",
    });
    expect(formatTimeRange(home.nextSession!.start, home.nextSession!.end, "fr", KIN)).toBe(
      "08:00 – 09:50",
    );
    expect(formatLongDay(home.nextSession!.start, "fr", KIN)).toBe("Lundi 14 décembre");
    expect(home.feed).toHaveLength(4);
    expect(home.feedUnread).toBe(2);
    expect(home.activeCount).toBe(1);
    expect(home.current).toEqual({ program: "Classic", level: "Level 3" });
  });

  it("démonstration « sans programme » : les 3 offres publiées", async () => {
    const src = demoLearnerHomeSource("sans_programme", () => NOW);
    expect(await src.enrollments("x")).toEqual([]);
    expect(await src.notifications("x")).toEqual([]);
    expect(await src.channelLastMessages("x")).toEqual([]);
    expect((await src.publishedOffers()).map((o) => o.kind)).toEqual(["cours", "cours", "test"]);
  });
});

describe("formatage", () => {
  it("affiche les heures dans le fuseau du campus", () => {
    const start = "2026-12-14T07:00:00Z";
    const end = "2026-12-14T08:50:00Z";
    expect(formatTimeRange(start, end, "fr", KIN)).toBe("08:00 – 09:50");
    expect(formatTimeRange(start, end, "fr", LUB)).toBe("09:00 – 10:50");
  });

  it("tuile de date et jour long, en français et en anglais", () => {
    expect(dateTile("2026-12-14T07:00:00Z", "fr", KIN)).toEqual({
      weekday: "LUN.",
      day: "14",
      month: "DÉC.",
    });
    expect(formatLongDay(NOW, "fr", KIN)).toBe("Samedi 12 décembre");
    expect(formatLongDay(NOW, "en", KIN)).toBe("Saturday, December 12");
  });

  it("période sans l'année, date de test", () => {
    expect(formatPeriod("2026-11-23", "2027-01-30", "fr")).toBe("23 nov. – 30 janv.");
    expect(formatTestDate("2026-12-19", "fr")).toBe("Samedi 19 déc.");
  });

  it("heure relative : heure du jour, Hier, jour abrégé, puis date", () => {
    expect(formatRelative("2026-12-12T09:42:00Z", NOW, "fr", KIN)).toBe("10:42");
    expect(formatRelative("2026-12-11T15:00:00Z", NOW, "fr", KIN)).toBe("Hier");
    expect(formatRelative("2026-12-11T15:00:00Z", NOW, "en", KIN)).toBe("Yesterday");
    expect(formatRelative("2026-12-10T08:00:00Z", NOW, "fr", KIN)).toBe("Jeu.");
    expect(formatRelative("2026-11-30T08:00:00Z", NOW, "fr", KIN)).toBe("30 nov.");
  });

  it("fuseau de l'apprenant : celui de sa prochaine séance, sinon Kinshasa", () => {
    expect(learnerTimeZone({ state: "sans_programme", programs: [], unreadNotifications: 0 })).toBe(
      KIN,
    );
    const base = {
      state: "inscrit" as const,
      enrollments: [],
      feed: [],
      feedUnread: 0,
      activeCount: 1,
      unreadNotifications: 0,
      current: null,
    };
    expect(learnerTimeZone({ ...base, nextSession: null })).toBe(KIN);
    const next = pickNextSession(
      [enrollment({ timeZone: LUB, sessions: [slot("2026-12-14T07:00:00Z")] })],
      NOW,
    );
    expect(learnerTimeZone({ ...base, nextSession: next })).toBe(LUB);
  });

  it("jour calendaire selon le fuseau", () => {
    const lateEvening = new Date("2026-12-12T22:30:00Z");
    expect(dayKey(lateEvening, KIN)).toBe("2026-12-12");
    expect(dayKey(lateEvening, LUB)).toBe("2026-12-13");
  });

  it("campus, villes et montants", () => {
    const online = { campus: "Zoom", city: null, online: true };
    expect(placeCampus(online, "En ligne (Zoom)")).toBe("En ligne (Zoom)");
    expect(placeLine({ campus: "Gombe", city: "Kinshasa" }, "")).toBe("Gombe · Kinshasa");
    expect(placeLine({ campus: "Gombe", city: null }, "")).toBe("Gombe");
    expect(placeLine(online, "En ligne (Zoom)")).toBe("En ligne (Zoom)");
    expect(
      formatPlaces(
        [
          { campus: "Gombe", city: "Kinshasa" },
          { campus: "Limete", city: "Kinshasa" },
          { campus: "Lubumbashi", city: "Lubumbashi" },
          { campus: "Annexe", city: null },
          online,
        ],
        "En ligne via Zoom",
      ),
    ).toBe("Gombe, Limete (Kinshasa) · Lubumbashi · Annexe · En ligne via Zoom");
    expect(formatAmount(null, "fr")).toBe("[PRIX]");
    expect(formatAmount(10, "fr")).toBe("10");
  });
});
