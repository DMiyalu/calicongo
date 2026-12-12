import { describe, expect, it } from "vitest";
import {
  avatarTone,
  buildTimeline,
  channelSlug,
  dayKind,
  defaultChannelSlug,
  filterChannels,
  fileKind,
  fileTypeLabel,
  firstUnreadId,
  formatClock,
  formatSize,
  groupChannels,
  initialsOf,
  isAcceptedFile,
  mergeMessages,
  parseRichText,
  plainText,
  safeHref,
  sniffFamily,
  totalUnread,
} from "./chats";

const TZ = "Africa/Kinshasa";

const channel = (
  slug: string,
  over: Partial<{
    kind: "general" | "class";
    state: "active" | "suspended" | "archived";
    room: string | null;
    campus: string | null;
    unreadCount: number;
  }> = {},
) => ({
  slug,
  name: slug,
  kind: "class" as const,
  state: "active" as const,
  room: null,
  campus: null,
  unreadCount: 0,
  ...over,
});

describe("channelSlug", () => {
  it("programme-level-salle, minuscules, sans accents ni espaces", () => {
    expect(channelSlug({ program: "Classic", level: "Level 3", room: "Boston" })).toBe(
      "classic-level-3-boston",
    );
    expect(channelSlug({ program: "PowerEnglish", level: "Level 2", room: "Houston" })).toBe(
      "powerenglish-level-2-houston",
    );
    expect(channelSlug({ program: "Classic", level: "Foundation", room: "San Pedro" })).toBe(
      "classic-foundation-sanpedro",
    );
    expect(channelSlug({ program: "Clàssic", level: "Lével 1", room: "Saint-Éloi" })).toBe(
      "classic-level-1-sainteloi",
    );
  });

  it("collision : ajoute la vacation", () => {
    const existing = new Set(["classic-level-3-boston"]);
    expect(
      channelSlug(
        { program: "Classic", level: "Level 3", room: "Boston", vacation: "Matin" },
        existing,
      ),
    ).toBe("classic-level-3-boston-matin");
    // Sans vacation connue, le nom reste celui de base.
    expect(channelSlug({ program: "Classic", level: "Level 3", room: "Boston" }, existing)).toBe(
      "classic-level-3-boston",
    );
  });
});

describe("liste des canaux", () => {
  const list = [
    channel("archive", { state: "archived" }),
    channel("pe", { state: "suspended", room: "Houston", campus: "Limete", unreadCount: 3 }),
    channel("general", { kind: "general", unreadCount: 2 }),
    channel("c3", { room: "Boston", campus: "Gombe", unreadCount: 0 }),
  ];

  it("groupes : Général, Mes classes (en cours avant suspendus), Archivés", () => {
    const groups = groupChannels(list);
    expect(groups.general.map((c) => c.slug)).toEqual(["general"]);
    expect(groups.classes.map((c) => c.slug)).toEqual(["c3", "pe"]);
    expect(groups.archived.map((c) => c.slug)).toEqual(["archive"]);
  });

  it("recherche locale sur le nom et la salle, accents ignorés", () => {
    expect(filterChannels(list, "boston").map((c) => c.slug)).toEqual(["c3"]);
    expect(filterChannels(list, "#GÉN").map((c) => c.slug)).toEqual(["general"]);
    expect(filterChannels(list, "  ")).toHaveLength(4);
  });

  it("canal par défaut : premier canal de classe avec des non-lus, sinon #général", () => {
    expect(defaultChannelSlug(list)).toBe("pe");
    expect(defaultChannelSlug(list.map((c) => ({ ...c, unreadCount: 0 })))).toBe("general");
    expect(defaultChannelSlug([channel("seul")])).toBe("seul");
    expect(defaultChannelSlug([])).toBeNull();
  });

  it("total des non-lus", () => {
    expect(totalUnread(list)).toBe(5);
  });
});

const msg = (
  id: string,
  at: string,
  author: string | null,
  over: { isMe?: boolean; type?: "user" | "system" } = {},
) => ({
  id,
  type: over.type ?? ("user" as const),
  author: author ? { id: author, isMe: over.isMe ?? false } : null,
  createdAt: at,
});

describe("fil des messages", () => {
  const messages = [
    msg("a", "2026-12-07T17:05:00Z", "jn"),
    msg("b", "2026-12-07T17:11:00Z", "gm", { isMe: true }),
    msg("c", "2026-12-08T15:20:00Z", "mr"),
    msg("d", "2026-12-08T15:22:00Z", "mr"),
    msg("e", "2026-12-08T15:40:00Z", "mr"),
    msg("s", "2026-12-08T15:41:00Z", null, { type: "system" }),
    msg("f", "2026-12-08T15:42:00Z", "mr"),
  ];

  it("premier non-lu : après le dernier lu, en ignorant mes messages", () => {
    expect(firstUnreadId(messages, "c")).toBe("d");
    expect(firstUnreadId(messages, "a")).toBe("c");
    expect(firstUnreadId(messages, "f")).toBeNull();
    // Jamais lu, ou dernier lu plus ancien que la page : depuis le début.
    expect(firstUnreadId(messages, null)).toBe("a");
    expect(firstUnreadId(messages, "inconnu")).toBe("a");
  });

  it("jours, ligne « Nouveaux messages » et regroupement à moins de 5 min", () => {
    const rows = buildTimeline(messages, { timeZone: TZ, newLineBefore: "d" });
    expect(
      rows.map((r) => (r.kind === "message" ? `${r.key}${r.grouped ? "+" : ""}` : r.kind)),
    ).toEqual(["day", "a", "b", "day", "c", "new", "d", "e", "s", "f"]);
    expect(rows[0]).toMatchObject({ kind: "day", day: "2026-12-07" });
  });

  it("regroupe le même auteur dans la fenêtre de 5 min", () => {
    const rows = buildTimeline(messages.slice(2, 4), { timeZone: TZ, newLineBefore: null });
    expect(rows.at(-1)).toMatchObject({ kind: "message", key: "d", grouped: true });
  });

  it("fusion sans doublon, triée par date", () => {
    const merged = mergeMessages(
      [
        { id: "b", createdAt: "2" },
        { id: "a", createdAt: "1" },
      ],
      [
        { id: "c", createdAt: "0" },
        { id: "b", createdAt: "2" },
      ],
    );
    expect(merged.map((m) => m.id)).toEqual(["c", "a", "b"]);
  });

  it("aujourd'hui / hier / date, dans le fuseau du campus", () => {
    const now = new Date("2026-12-09T10:00:00Z");
    expect(dayKind("2026-12-09", now, TZ)).toBe("today");
    expect(dayKind("2026-12-08", now, TZ)).toBe("yesterday");
    expect(dayKind("2026-12-07", now, TZ)).toBe("date");
  });

  it("heure 24 h dans le fuseau du campus", () => {
    expect(formatClock("2026-12-09T09:42:00Z", TZ)).toBe("10:42");
    expect(formatClock("2026-12-09T23:05:00Z", TZ)).toBe("00:05");
  });
});

describe("texte enrichi", () => {
  it("gras, italique, liens et adresses nues", () => {
    expect(
      parseRichText("**Quiz** _vendredi_ [support](https://cali.cd/u6) https://x.org/a."),
    ).toEqual([
      { type: "bold", text: "Quiz" },
      { type: "text", text: " " },
      { type: "italic", text: "vendredi" },
      { type: "text", text: " " },
      { type: "link", text: "support", href: "https://cali.cd/u6" },
      { type: "text", text: " " },
      { type: "link", text: "https://x.org/a", href: "https://x.org/a" },
      { type: "text", text: "." },
    ]);
  });

  it("aucun lien dangereux, texte brut conservé", () => {
    expect(parseRichText("[x](javascript:alert(1))")).toEqual([
      { type: "text", text: "[x](javascript:alert(1))" },
    ]);
    expect(safeHref(["javascript", "alert(1)"].join(":"))).toBeNull();
    expect(safeHref("pas une url")).toBeNull();
    expect(parseRichText("<b>html</b>")).toEqual([{ type: "text", text: "<b>html</b>" }]);
    expect(parseRichText("snake_case_name reste tel quel")).toEqual([
      { type: "text", text: "snake_case_name reste tel quel" },
    ]);
  });

  it("aperçu sans marques", () => {
    expect(plainText("**Quiz 2**   vendredi\n[lien](https://a.b)")).toBe("Quiz 2 vendredi lien");
  });
});

describe("pièces jointes", () => {
  const bytes = (...values: number[]) => new Uint8Array(values);
  const pdf = new TextEncoder().encode("%PDF-1.4");
  const png = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
  const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBP");

  it("signature des fichiers", () => {
    expect(sniffFamily(pdf)).toBe("pdf");
    expect(sniffFamily(png)).toBe("png");
    expect(sniffFamily(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("jpeg");
    expect(sniffFamily(webp)).toBe("webp");
    expect(sniffFamily(bytes(0x50, 0x4b, 0x03, 0x04))).toBe("zip");
    expect(sniffFamily(bytes(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1))).toBe("ole");
    expect(sniffFamily(bytes(0x4d, 0x5a))).toBeNull();
  });

  it("type annoncé accepté ET contenu correspondant", () => {
    expect(isAcceptedFile("application/pdf", pdf)).toBe(true);
    expect(isAcceptedFile("application/pdf", png)).toBe(false);
    expect(isAcceptedFile("application/x-msdownload", bytes(0x4d, 0x5a))).toBe(false);
    expect(
      isAcceptedFile(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        bytes(0x50, 0x4b, 0x03, 0x04),
      ),
    ).toBe(true);
  });

  it("type et taille affichés", () => {
    expect(fileKind("image/png")).toBe("image");
    expect(fileTypeLabel("application/pdf")).toBe("PDF");
    expect(fileTypeLabel("image/jpeg")).toBe("JPG");
    expect(fileTypeLabel("application/vnd.ms-excel")).toBe("Excel");
    expect(fileTypeLabel("application/vnd.ms-powerpoint")).toBe("PowerPoint");
    expect(fileTypeLabel("application/msword")).toBe("Word");
    expect(formatSize(1_258_291, "fr")).toBe("1,2 Mo");
    expect(formatSize(1_258_291, "en")).toBe("1.2 MB");
    expect(formatSize(512, "fr")).toBe("512 o");
    expect(formatSize(20_480, "en")).toBe("20 KB");
  });
});

describe("personnes", () => {
  it("initiales et teinte stable", () => {
    expect(initialsOf("Grâce Mbuyi")).toBe("GM");
    expect(initialsOf("Mr. [NOM]")).toBe("MN");
    expect(avatarTone("u-patrick")).toBe(avatarTone("u-patrick"));
    expect(avatarTone("u-patrick")).toBeGreaterThanOrEqual(0);
  });
});
