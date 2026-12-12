import {
  ACCEPTED_MIME,
  GROUP_WINDOW_MIN,
  ON_COLLISION,
  type ChannelKind,
  type ChannelState,
} from "@/config/chat";
import { dayKey } from "@/lib/learner-home";

/**
 * Règles PURES des Chats (testées) : noms de canaux, groupes, choix du canal par défaut,
 * fil des messages (jours, regroupement, « Nouveaux messages »), rendu du texte, fichiers.
 * Aucun accès au serveur ni au navigateur ici.
 */

/* --- Noms de canaux --------------------------------------------------------------- */

function slugPart(value: string, joiner: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .join(joiner);
}

/**
 * Nom d'un canal de classe : `programme-level-salle` (src/config/chat.ts). Le programme
 * et la salle sont collés (« San Pedro » → `sanpedro`), le level garde son tiret
 * (« Level 3 » → `level-3`). Si le nom existe déjà pour une session active, on ajoute la
 * vacation (`classic-level-3-boston-matin`).
 */
export function channelSlug(
  input: { program: string; level: string; room: string; vacation?: string | null },
  existing: ReadonlySet<string> = new Set(),
): string {
  const base = [slugPart(input.program, ""), slugPart(input.level, "-"), slugPart(input.room, "")]
    .filter(Boolean)
    .join("-");
  if (!existing.has(base) || ON_COLLISION !== "append-vacation" || !input.vacation) return base;
  return `${base}-${slugPart(input.vacation, "-")}`;
}

/* --- Liste des canaux ------------------------------------------------------------- */

interface ChannelLike {
  slug: string;
  name: string;
  kind: ChannelKind;
  state: ChannelState;
  room: string | null;
  campus: string | null;
  unreadCount: number;
}

/** Groupes de la liste : Général, Mes classes (en cours et suspendus), Archivés. */
export function groupChannels<T extends ChannelLike>(
  channels: readonly T[],
): { general: T[]; classes: T[]; archived: T[] } {
  const general: T[] = [];
  const classes: T[] = [];
  const archived: T[] = [];
  for (const channel of channels) {
    if (channel.kind === "general") general.push(channel);
    else if (channel.state === "archived") archived.push(channel);
    else classes.push(channel);
  }
  // Les canaux en cours avant les suspendus, l'ordre de la source sinon.
  classes.sort((a, b) => Number(a.state === "suspended") - Number(b.state === "suspended"));
  return { general, classes, archived };
}

function fold(value: string): string {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Filtre local de la liste, sur le nom et la salle (accents et casse ignorés). */
export function filterChannels<T extends ChannelLike>(channels: readonly T[], query: string): T[] {
  const q = fold(query.trim()).replace(/^#/, "");
  if (!q) return [...channels];
  return channels.filter((c) =>
    [c.name, c.slug, c.room ?? "", c.campus ?? ""].some((field) => fold(field).includes(q)),
  );
}

/** Canal ouvert par /chats (ordinateur) : le premier canal de classe avec des non-lus, sinon #général. */
export function defaultChannelSlug(channels: readonly ChannelLike[]): string | null {
  const { general, classes } = groupChannels(channels);
  const unread = classes.find((c) => c.unreadCount > 0);
  return (unread ?? general[0] ?? classes[0] ?? channels[0])?.slug ?? null;
}

/** Somme des non-lus (badge de la sidebar et de l'onglet mobile). */
export function totalUnread(channels: readonly { unreadCount: number }[]): number {
  return channels.reduce((sum, c) => sum + Math.max(0, c.unreadCount), 0);
}

/* --- Fil des messages ------------------------------------------------------------- */

interface MessageLike {
  id: string;
  type: "user" | "system";
  author: { id: string; isMe: boolean } | null;
  createdAt: string;
}

/**
 * Premier message non lu : celui qui suit `lastReadMessageId` et n'est pas de moi. Si le
 * dernier lu n'est pas dans la page chargée (plus ancien), toute la page est non lue.
 */
export function firstUnreadId(
  messages: readonly MessageLike[],
  lastReadMessageId: string | null,
): string | null {
  // Introuvable (ou jamais lu) : -1, on part du premier message chargé.
  const index = lastReadMessageId ? messages.findIndex((m) => m.id === lastReadMessageId) : -1;
  for (let i = index + 1; i < messages.length; i += 1) {
    const message = messages[i];
    if (message && !message.author?.isMe) return message.id;
  }
  return null;
}

export type TimelineRow<M> =
  | { kind: "day"; key: string; day: string }
  | { kind: "new"; key: string }
  | { kind: "message"; key: string; message: M; grouped: boolean };

/**
 * Lignes du fil : séparateur à chaque nouveau jour (fuseau du campus), ligne « Nouveaux
 * messages » avant `newLineBefore`, et messages regroupés quand le même auteur se suit à
 * moins de GROUP_WINDOW_MIN minutes, le même jour.
 */
export function buildTimeline<M extends MessageLike>(
  messages: readonly M[],
  options: { timeZone: string; newLineBefore: string | null },
): TimelineRow<M>[] {
  const rows: TimelineRow<M>[] = [];
  let previous: M | null = null;
  let previousDay: string | null = null;
  for (const message of messages) {
    const day = dayKey(new Date(message.createdAt), options.timeZone);
    let breakGroup = false;
    if (day !== previousDay) {
      rows.push({ kind: "day", key: `day-${day}`, day });
      previousDay = day;
      breakGroup = true;
    }
    if (message.id === options.newLineBefore) {
      rows.push({ kind: "new", key: "new-messages" });
      breakGroup = true;
    }
    const grouped =
      !breakGroup &&
      previous !== null &&
      message.type === "user" &&
      previous.type === "user" &&
      !!message.author &&
      previous.author?.id === message.author.id &&
      new Date(message.createdAt).getTime() - new Date(previous.createdAt).getTime() <
        GROUP_WINDOW_MIN * 60_000;
    rows.push({ kind: "message", key: message.id, message, grouped });
    previous = message;
  }
  return rows;
}

/** Ajoute ou remplace des messages, sans doublon, triés par date. */
export function mergeMessages<M extends { id: string; createdAt: string }>(
  current: readonly M[],
  incoming: readonly M[],
): M[] {
  const byId = new Map(current.map((m) => [m.id, m]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
  );
}

/** Libellé d'un jour : « today », « yesterday » (traduits par l'appelant), sinon la date. */
export function dayKind(day: string, now: Date, timeZone: string): "today" | "yesterday" | "date" {
  if (day === dayKey(now, timeZone)) return "today";
  if (day === dayKey(new Date(now.getTime() - 86_400_000), timeZone)) return "yesterday";
  return "date";
}

/** Instant de midi (UTC) d'un jour AAAA-MM-JJ : pour formater la date du séparateur. */
export function dayToDate(day: string): Date {
  return new Date(`${day}T12:00:00Z`);
}

/** « 10:42 » : heure et minutes dans le fuseau du campus, 24 h. */
export function formatClock(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).formatToParts(new Date(iso));
  const hour = parts.find((p) => p.type === "hour")?.value ?? "00";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${hour}:${minute}`;
}

/* --- Texte des messages ----------------------------------------------------------- */

export type RichSegment =
  | { type: "text"; text: string }
  | { type: "bold"; text: string }
  | { type: "italic"; text: string }
  | { type: "link"; text: string; href: string };

const RICH =
  /\*\*([^*\n]+)\*\*|(?<![\w*])[_*]([^_*\n]+)[_*](?![\w*])|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g;

/** Seules les adresses http(s) deviennent des liens (pas de javascript:, data:…). */
export function safeHref(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Découpe le texte d'un message en segments : **gras**, _italique_ (ou *italique*),
 * [texte](https://…) et adresses nues. Le rendu se fait en éléments React : jamais de
 * HTML brut.
 */
export function parseRichText(text: string): RichSegment[] {
  const segments: RichSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(RICH)) {
    const index = match.index;
    if (index > last) segments.push({ type: "text", text: text.slice(last, index) });
    const [whole, bold, italic, label, labelHref, bare] = match;
    if (bold !== undefined) segments.push({ type: "bold", text: bold });
    else if (italic !== undefined) segments.push({ type: "italic", text: italic });
    else {
      const raw = labelHref ?? bare ?? "";
      const href = safeHref(raw);
      if (href) segments.push({ type: "link", text: label ?? raw, href });
      else segments.push({ type: "text", text: whole });
    }
    last = index + whole.length;
  }
  if (last < text.length) segments.push({ type: "text", text: text.slice(last) });
  return segments;
}

/** Texte brut d'un message (aperçu de la liste) : sans marques de mise en forme. */
export function plainText(text: string): string {
  return parseRichText(text)
    .map((s) => s.text)
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

/* --- Pièces jointes --------------------------------------------------------------- */

export type FileFamily = "pdf" | "jpeg" | "png" | "webp" | "zip" | "ole";

/** Famille d'un fichier d'après ses premiers octets (signature). */
export function sniffFamily(bytes: Uint8Array): FileFamily | null {
  const at = (i: number) => bytes[i];
  const starts = (sig: number[], offset = 0) => sig.every((b, i) => at(offset + i) === b);
  if (starts([0x25, 0x50, 0x44, 0x46])) return "pdf"; // %PDF
  if (starts([0xff, 0xd8, 0xff])) return "jpeg";
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return "webp";
  if (starts([0x50, 0x4b, 0x03, 0x04])) return "zip"; // docx, xlsx, pptx
  if (starts([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) return "ole"; // doc, xls, ppt
  return null;
}

const FAMILY_OF: Record<(typeof ACCEPTED_MIME)[number], FileFamily> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
  "application/msword": "ole",
  "application/vnd.ms-excel": "ole",
  "application/vnd.ms-powerpoint": "ole",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "zip",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "zip",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "zip",
};

export function isAcceptedMime(mime: string): mime is (typeof ACCEPTED_MIME)[number] {
  return (ACCEPTED_MIME as readonly string[]).includes(mime);
}

/** Le type annoncé est accepté ET le contenu correspond (pas un .exe renommé en .pdf). */
export function isAcceptedFile(mime: string, bytes: Uint8Array): boolean {
  return isAcceptedMime(mime) && sniffFamily(bytes) === FAMILY_OF[mime];
}

export type FileKind = "pdf" | "image" | "doc" | "sheet" | "slides";

export function fileKind(mime: string): FileKind {
  if (mime === "application/pdf") return "pdf";
  if (mime.startsWith("image/")) return "image";
  if (mime.includes("sheet") || mime.includes("excel")) return "sheet";
  if (mime.includes("presentation") || mime.includes("powerpoint")) return "slides";
  return "doc";
}

/** Type court affiché sur la carte : « PDF », « Word », « Excel », « PowerPoint », « PNG »… */
export function fileTypeLabel(mime: string): string {
  const kind = fileKind(mime);
  if (kind === "pdf") return "PDF";
  if (kind === "image") return (mime.split("/")[1] ?? "image").toUpperCase().replace("JPEG", "JPG");
  return { doc: "Word", sheet: "Excel", slides: "PowerPoint" }[kind];
}

/** « 1,2 Mo » (fr) / « 1.2 MB » (en). */
export function formatSize(bytes: number, locale: string): string {
  const fr = locale.startsWith("fr");
  const units = fr ? ["o", "Ko", "Mo", "Go"] : ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = unit === 0 || value >= 10 ? 0 : 1;
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value);
  return `${number} ${units[unit]}`;
}

/* --- Personnes -------------------------------------------------------------------- */

/** Initiales d'un nom (« Grâce Mbuyi » → « GM »). */
export function initialsOf(name: string): string {
  return name
    .replace(/[^\p{L}\s-]/gu, " ")
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toLocaleUpperCase("fr");
}

/** Nombre de teintes d'avatar (src/components/learner/chats/ChatAvatar.tsx). */
export const AVATAR_TONES = 5;

/** Teinte d'avatar stable pour une personne (même couleur partout). */
export function avatarTone(personId: string): number {
  let hash = 0;
  for (const char of personId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % AVATAR_TONES;
}
