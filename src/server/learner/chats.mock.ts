import { DEFAULT_TIME_ZONE } from "@/lib/learner-home";
import type {
  Attachment,
  Author,
  ChatEvent,
  ChatSource,
  Member,
  Message,
  NewMessage,
  RawChannel,
  Reaction,
  Role,
  StoredAttachment,
  ThreadSummary,
} from "./chat-types";

/**
 * Adaptateur de DÉMONSTRATION des Chats : les données des maquettes
 * (docs/05-student-chats/design/), dans un état EN MÉMOIRE partagé par le processus
 * (globalThis), pour que les envois, réactions et lectures persistent pendant la démo et
 * que le flux temps réel (route SSE) les diffuse aux autres onglets.
 *
 * Tout apprenant connecté joue le rôle de « Grâce Mbuyi » : les données ne dépendent pas
 * du compte. Les dates sont relatives au démarrage du serveur.
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const KINSHASA_OFFSET_H = 1;

/** Identité de démonstration de l'apprenant connecté. */
const ME = "u-grace";

interface User {
  id: string;
  name: string;
  initials: string;
  role: Role;
}

interface StoredMessage {
  id: string;
  channelId: string;
  parentId: string | null;
  type: "user" | "system";
  authorId: string | null;
  text: string;
  attachmentIds: string[];
  /** Émoji → personnes, dans l'ordre d'ajout. */
  reactions: Map<string, Set<string>>;
  createdAt: string;
  editedAt: string | null;
}

interface StoredChannel extends Omit<
  RawChannel,
  "unreadCount" | "lastReadMessageId" | "lastMessage" | "myRole" | "memberCount"
> {
  memberIds: string[];
  /** Effectif annoncé (#général : toute l'école). */
  memberCount: number;
}

type InternalEvent =
  | { type: "message"; messageId: string; clientId?: string | undefined }
  | { type: "reaction"; messageId: string }
  | { type: "thread"; parentId: string }
  | { type: "read"; userId: string; channelId: string };

interface Store {
  users: Map<string, User>;
  channels: StoredChannel[];
  messages: Map<string, StoredMessage>;
  attachments: Map<string, StoredAttachment>;
  /** Dernier message lu, par personne et par canal. */
  reads: Map<string, Map<string, string | null>>;
  listeners: Set<(event: InternalEvent) => void>;
}

/* --- Données des maquettes -------------------------------------------------------- */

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

const ago = (now: Date, minutes: number) =>
  new Date(now.getTime() - minutes * MINUTE).toISOString();

const people: User[] = [
  { id: ME, name: "Grâce Mbuyi", initials: "GM", role: "learner" },
  { id: "u-jonathan", name: "Jonathan N.", initials: "JN", role: "learner" },
  { id: "u-patrick", name: "Patrick K.", initials: "PK", role: "learner" },
  { id: "u-sarah", name: "Sarah M.", initials: "SM", role: "learner" },
  { id: "u-mr", name: "Mr. [NOM]", initials: "MR", role: "trainer" },
  { id: "u-mrs", name: "Mrs. [NOM]", initials: "MN", role: "trainer" },
  { id: "u-admin", name: "Administration CALI", initials: "CA", role: "admin" },
];

/** Camarades de la classe 3 (19 membres avec les 4 apprenants et le formateur ci-dessus). */
const classmates = [
  "Bénédicte L.",
  "Christian M.",
  "Divine K.",
  "Emmanuel T.",
  "Fiston B.",
  "Gloria N.",
  "Héritier K.",
  "Israël M.",
  "Joëlle S.",
  "Kevin L.",
  "Lydia M.",
  "Merveille K.",
  "Nathan B.",
  "Océane T.",
].map((name, i) => ({
  id: `u-classmate-${i + 1}`,
  name,
  initials: name
    .split(" ")
    .map((p) => p.charAt(0))
    .join("")
    .replace(".", ""),
  role: "learner" as const,
}));

/** PDF minimal (une page vide) servi pour le support de cours de la démo. */
const DEMO_PDF = new TextEncoder().encode(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
);

function seed(now: Date): Store {
  const users = new Map([...people, ...classmates].map((u) => [u.id, u]));
  const c3bMembers = [
    ME,
    "u-jonathan",
    "u-patrick",
    "u-sarah",
    "u-mr",
    ...classmates.map((c) => c.id),
  ];

  const channels: StoredChannel[] = [
    {
      id: "ch-general",
      slug: "general",
      name: "général",
      kind: "general",
      state: "active",
      program: null,
      level: null,
      room: null,
      campus: null,
      city: null,
      timeZone: DEFAULT_TIME_ZONE,
      description:
        "Annonces officielles de l’administration CALI · tous les apprenants et formateurs",
      pinnedIds: [],
      memberIds: [...users.keys()],
      memberCount: 1240,
    },
    {
      id: "ch-c3b",
      slug: "classic-level-3-boston",
      name: "classic-level-3-boston",
      kind: "class",
      state: "active",
      program: "Classic English",
      level: "Level 3",
      room: "Boston",
      campus: "Gombe",
      city: "Kinshasa",
      timeZone: DEFAULT_TIME_ZONE,
      description: null,
      pinnedIds: ["m-c3b-support"],
      memberIds: c3bMembers,
      memberCount: c3bMembers.length,
    },
    {
      id: "ch-pe2",
      slug: "powerenglish-level-2-houston",
      name: "powerenglish-level-2-houston",
      kind: "class",
      state: "suspended",
      program: "PowerEnglish",
      level: "Level 2",
      room: "Houston",
      campus: "Limete",
      city: "Kinshasa",
      timeZone: DEFAULT_TIME_ZONE,
      description: null,
      pinnedIds: [],
      memberIds: [ME, "u-mrs", "u-admin", "u-jonathan"],
      memberCount: 14,
    },
    {
      id: "ch-cf",
      slug: "classic-foundation-sanpedro",
      name: "classic-foundation-sanpedro",
      kind: "class",
      state: "archived",
      program: "Classic English",
      level: "Foundation",
      room: "San Pedro",
      campus: "Gombe",
      city: "Kinshasa",
      timeZone: DEFAULT_TIME_ZONE,
      description: null,
      pinnedIds: [],
      memberIds: [ME, "u-mrs", "u-sarah"],
      memberCount: 17,
    },
  ];

  const messages = new Map<string, StoredMessage>();
  const add = (
    m: Pick<StoredMessage, "id" | "channelId" | "authorId" | "text" | "createdAt"> &
      Partial<Pick<StoredMessage, "parentId" | "type" | "attachmentIds">> & {
        reactions?: [string, number, boolean][];
      },
  ) => {
    const reactions = new Map<string, Set<string>>();
    for (const [emoji, count, mine] of m.reactions ?? []) {
      const who = new Set<string>(mine ? [ME] : []);
      for (let i = 0; who.size < count; i += 1) who.add(`u-anon-${emoji}-${i}`);
      reactions.set(emoji, who);
    }
    messages.set(m.id, {
      parentId: null,
      type: "user",
      attachmentIds: [],
      editedAt: null,
      ...m,
      reactions,
    });
  };

  // #général
  add({
    id: "m-gen-inscriptions",
    channelId: "ch-general",
    authorId: "u-admin",
    text: "Les inscriptions pour la session de février sont ouvertes. Réinscrivez-vous depuis l’accueil avant le [DATE].",
    createdAt: kinshasaAt(now, -2, 11, 0),
    reactions: [["👍", 64, false]],
  });
  add({
    id: "msg-general-fermeture",
    channelId: "ch-general",
    authorId: "u-admin",
    text: "Le campus de Gombe sera fermé le 24 décembre. Reprise des cours le lundi 28. Bonnes fêtes à tous !",
    createdAt: kinshasaAt(now, -1, 15, 30),
    reactions: [
      ["👍", 41, true],
      ["❤️", 18, false],
    ],
  });

  // #classic-level-3-boston
  add({
    id: "m-c3b-pages",
    channelId: "ch-c3b",
    authorId: "u-jonathan",
    text: "Bonsoir ! Quelqu’un a noté les pages à lire pour mercredi ?",
    createdAt: kinshasaAt(now, -2, 18, 5),
  });
  add({
    id: "m-c3b-pages-reponse",
    channelId: "ch-c3b",
    authorId: ME,
    text: "Pages 42 à 45 du livre, et l’exercice 3.",
    createdAt: kinshasaAt(now, -2, 18, 11),
    reactions: [["👍", 5, false]],
  });
  add({
    id: "m-c3b-support",
    channelId: "ch-c3b",
    authorId: "u-mr",
    text: "Bonsoir à tous ! Le support de l’unité 6 est en pièce jointe. Lisez la page 3 avant lundi.",
    createdAt: kinshasaAt(now, -1, 16, 20),
    attachmentIds: ["a-unit6"],
    reactions: [["👍", 8, true]],
  });
  // Aujourd'hui : relatif à l'heure de démarrage, pour rester dans le passé.
  add({
    id: "m-c3b-quiz-question",
    channelId: "ch-c3b",
    authorId: "u-patrick",
    text: "Est-ce que le quiz 2 porte aussi sur l’unité 5 ?",
    createdAt: ago(now, 103),
  });
  add({
    id: "m-c3b-thread-1",
    channelId: "ch-c3b",
    parentId: "m-c3b-quiz-question",
    authorId: "u-mr",
    text: "Non, seulement l’unité 6. Revoyez bien le vocabulaire de la page 3.",
    createdAt: ago(now, 75),
  });
  add({
    id: "m-c3b-thread-2",
    channelId: "ch-c3b",
    parentId: "m-c3b-quiz-question",
    authorId: "u-patrick",
    text: "Merci beaucoup !",
    createdAt: ago(now, 63),
  });
  add({
    id: "m-c3b-thread-3",
    channelId: "ch-c3b",
    parentId: "m-c3b-quiz-question",
    authorId: ME,
    text: "Merci, c’est clair.",
    createdAt: ago(now, 50),
  });
  add({
    id: "m-c3b-salle",
    channelId: "ch-c3b",
    type: "system",
    authorId: null,
    text: "Changement de salle : la séance de lundi aura lieu exceptionnellement en salle Chicago.",
    createdAt: ago(now, 25),
  });
  add({
    id: "msg-classe-3b-quiz",
    channelId: "ch-c3b",
    authorId: "u-mr",
    text: "Quiz 2 vendredi : révisez l’unité 6. Bon week-end à tous !",
    createdAt: ago(now, 13),
    reactions: [
      ["👍", 12, false],
      ["❤️", 4, false],
    ],
  });
  add({
    id: "m-c3b-exemple",
    channelId: "ch-c3b",
    authorId: "u-sarah",
    text: "Merci Mr ! Est-ce qu’on peut avoir un exemple de question ?",
    createdAt: ago(now, 5),
  });

  // #powerenglish-level-2-houston (suspendu)
  add({
    id: "m-pe2-devoirs",
    channelId: "ch-pe2",
    authorId: "u-mrs",
    text: "Pensez à rendre le workbook de l’unité 4 avant la pause.",
    createdAt: kinshasaAt(now, -5, 17, 10),
  });
  add({
    id: "m-pe2-reprise",
    channelId: "ch-pe2",
    authorId: "u-admin",
    text: "Le cours reprendra le lundi 4 janvier, à la réouverture de la session.",
    createdAt: kinshasaAt(now, -4, 9, 30),
  });

  // #classic-foundation-sanpedro (archivé)
  add({
    id: "m-cf-merci",
    channelId: "ch-cf",
    authorId: "u-sarah",
    text: "Merci pour ce niveau, à bientôt au Level 1 !",
    createdAt: kinshasaAt(now, -27, 18, 40),
  });
  add({
    id: "m-cf-bravo",
    channelId: "ch-cf",
    authorId: "u-mrs",
    text: "Félicitations à tous pour ce niveau !",
    createdAt: kinshasaAt(now, -27, 19, 5),
  });

  const attachments = new Map<string, StoredAttachment>([
    [
      "a-unit6",
      {
        meta: {
          id: "a-unit6",
          name: "Unit 6 – Vocabulary.pdf",
          mimeType: "application/pdf",
          size: 1_258_291,
          url: attachmentUrl("classic-level-3-boston", "a-unit6"),
        },
        channelId: "ch-c3b",
        ownerId: "u-mr",
        messageId: "m-c3b-support",
        file: { kind: "bytes", bytes: DEMO_PDF },
      },
    ],
  ]);

  const reads = new Map([
    [
      ME,
      new Map<string, string | null>([
        ["ch-general", "m-gen-inscriptions"],
        ["ch-c3b", "m-c3b-salle"],
        ["ch-pe2", "m-pe2-reprise"],
        ["ch-cf", "m-cf-bravo"],
      ]),
    ],
  ]);

  return { users, channels, messages, attachments, reads, listeners: new Set() };
}

/** Chemin de téléchargement protégé (sans locale). */
export function attachmentUrl(channelSlug: string, attachmentId: string): string {
  return `/apprenant/chats/${encodeURIComponent(channelSlug)}/pieces-jointes/${encodeURIComponent(attachmentId)}`;
}

/* --- État partagé ----------------------------------------------------------------- */

const KEY = Symbol.for("cali.chats.demo-store");

/** Un seul état par processus, partagé par les pages, les actions et les routes. */
function store(): Store {
  const holder = globalThis as typeof globalThis & { [KEY]?: Store };
  holder[KEY] ??= seed(new Date());
  return holder[KEY];
}

/** Réinitialise l'état (tests). */
export function resetDemoChats(now = new Date()): void {
  (globalThis as typeof globalThis & { [KEY]?: Store })[KEY] = seed(now);
}

function emit(event: InternalEvent) {
  for (const listener of store().listeners) listener(event);
}

/* --- Projections pour un utilisateur ---------------------------------------------- */

function sortByDate(a: StoredMessage, b: StoredMessage) {
  return a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
}

function author(id: string | null, me: string): Author | null {
  const user = id ? store().users.get(id) : undefined;
  if (!user) return null;
  return { ...user, isMe: user.id === me };
}

function reactionsOf(m: StoredMessage, me: string): Reaction[] {
  return [...m.reactions]
    .filter(([, who]) => who.size > 0)
    .map(([emoji, who]) => ({ emoji, count: who.size, mine: who.has(me) }));
}

function repliesOf(parentId: string): StoredMessage[] {
  return [...store().messages.values()].filter((m) => m.parentId === parentId).sort(sortByDate);
}

function threadOf(m: StoredMessage): ThreadSummary | null {
  const replies = repliesOf(m.id);
  const last = replies.at(-1);
  if (!last) return null;
  const participants = new Map<string, { id: string; initials: string }>();
  for (const reply of replies) {
    const user = reply.authorId ? store().users.get(reply.authorId) : undefined;
    if (user && !participants.has(user.id)) {
      participants.set(user.id, { id: user.id, initials: user.initials });
    }
  }
  return {
    replyCount: replies.length,
    lastReplyAt: last.createdAt,
    participants: [...participants.values()].slice(0, 3),
  };
}

function channelOf(id: string): StoredChannel | undefined {
  return store().channels.find((c) => c.id === id);
}

function project(m: StoredMessage, me: string): Message {
  const channel = channelOf(m.channelId);
  return {
    id: m.id,
    channelId: m.channelId,
    parentId: m.parentId,
    type: m.type,
    author: author(m.authorId, me),
    text: m.text,
    attachments: m.attachmentIds
      .map((id) => store().attachments.get(id)?.meta)
      .filter((a): a is Attachment => !!a)
      .map((a) => ({ ...a, url: channel ? attachmentUrl(channel.slug, a.id) : a.url })),
    reactions: reactionsOf(m, me),
    thread: m.parentId ? null : threadOf(m),
    createdAt: m.createdAt,
    editedAt: m.editedAt,
  };
}

function topLevel(channelId: string): StoredMessage[] {
  return [...store().messages.values()]
    .filter((m) => m.channelId === channelId && m.parentId === null)
    .sort(sortByDate);
}

function readPointer(me: string, channelId: string): string | null {
  return store().reads.get(me)?.get(channelId) ?? null;
}

function unreadCount(me: string, channelId: string): number {
  const list = topLevel(channelId);
  const pointer = readPointer(me, channelId);
  const index = pointer ? list.findIndex((m) => m.id === pointer) : -1;
  return list.slice(index + 1).filter((m) => m.authorId !== me).length;
}

function isMember(me: string, channelId: string): boolean {
  return !!channelOf(channelId)?.memberIds.includes(me);
}

/** Tous les comptes de la démo jouent « Grâce Mbuyi ». */
function demoUser(userId: string): string {
  void userId;
  return ME;
}

function rawChannel(c: StoredChannel, me: string): RawChannel {
  const last = topLevel(c.id).at(-1);
  const lastAuthor = last?.authorId ? store().users.get(last.authorId) : undefined;
  const { memberIds: _memberIds, ...rest } = c;
  return {
    ...rest,
    unreadCount: unreadCount(me, c.id),
    lastReadMessageId: readPointer(me, c.id),
    lastMessage: last
      ? { authorName: lastAuthor?.name ?? "", text: last.text, createdAt: last.createdAt }
      : null,
    myRole: store().users.get(me)?.role ?? "learner",
  };
}

function projectEvent(event: InternalEvent, me: string): ChatEvent[] {
  const s = store();
  switch (event.type) {
    case "message": {
      const m = s.messages.get(event.messageId);
      if (!m || !isMember(me, m.channelId)) return [];
      return [
        {
          type: "message.created",
          channelId: m.channelId,
          message: project(m, me),
          clientId: event.clientId,
        },
      ];
    }
    case "reaction": {
      const m = s.messages.get(event.messageId);
      if (!m || !isMember(me, m.channelId)) return [];
      return [
        {
          type: "reaction.updated",
          channelId: m.channelId,
          messageId: m.id,
          reactions: reactionsOf(m, me),
        },
      ];
    }
    case "thread": {
      const parent = s.messages.get(event.parentId);
      const thread = parent ? threadOf(parent) : null;
      if (!parent || !thread || !isMember(me, parent.channelId)) return [];
      return [
        { type: "thread.updated", channelId: parent.channelId, messageId: parent.id, thread },
      ];
    }
    case "read": {
      if (event.userId !== me) return [];
      const pointer = readPointer(me, event.channelId);
      if (!pointer) return [];
      return [
        {
          type: "unread.updated",
          channelId: event.channelId,
          unreadCount: unreadCount(me, event.channelId),
          lastReadMessageId: pointer,
        },
      ];
    }
  }
}

/* --- Adaptateur ------------------------------------------------------------------- */

export function demoChatSource(): ChatSource {
  return {
    me(userId) {
      const user = store().users.get(demoUser(userId));
      return Promise.resolve({
        id: ME,
        name: user?.name ?? "",
        initials: user?.initials ?? "",
        role: user?.role ?? "learner",
        isMe: true,
      });
    },

    channels(userId) {
      const me = demoUser(userId);
      return Promise.resolve(
        store()
          .channels.filter((c) => c.memberIds.includes(me))
          .map((c) => rawChannel(c, me)),
      );
    },

    messages(userId, channelId, { before, limit }) {
      const me = demoUser(userId);
      if (!isMember(me, channelId)) return Promise.resolve({ messages: [], hasMore: false });
      const list = topLevel(channelId);
      const end = before ? list.findIndex((m) => m.id === before) : list.length;
      const stop = end === -1 ? list.length : end;
      const start = Math.max(0, stop - limit);
      return Promise.resolve({
        messages: list.slice(start, stop).map((m) => project(m, me)),
        hasMore: start > 0,
      });
    },

    message(userId, messageId) {
      const me = demoUser(userId);
      const m = store().messages.get(messageId);
      return Promise.resolve(m && isMember(me, m.channelId) ? project(m, me) : null);
    },

    thread(userId, messageId) {
      const me = demoUser(userId);
      const parent = store().messages.get(messageId);
      if (!parent || !isMember(me, parent.channelId)) return Promise.resolve([]);
      return Promise.resolve(repliesOf(messageId).map((m) => project(m, me)));
    },

    members(userId, channelId) {
      const me = demoUser(userId);
      const channel = channelOf(channelId);
      if (!channel || !isMember(me, channelId)) return Promise.resolve({ total: 0, members: [] });
      const rank: Record<Role, number> = { admin: 0, trainer: 1, learner: 2 };
      const members: Member[] = channel.memberIds
        .map((id) => store().users.get(id))
        .filter((u): u is User => !!u)
        .map((u) => ({ ...u, isMe: u.id === me }))
        .sort((a, b) => rank[a.role] - rank[b.role] || a.name.localeCompare(b.name, "fr"));
      return Promise.resolve({ total: channel.memberCount, members: members.slice(0, 100) });
    },

    createMessage(userId, input: NewMessage) {
      const me = demoUser(userId);
      const s = store();
      const id = `m-${crypto.randomUUID()}`;
      const stored: StoredMessage = {
        id,
        channelId: input.channelId,
        parentId: input.parentId,
        type: "user",
        authorId: me,
        text: input.text,
        attachmentIds: input.attachmentIds,
        reactions: new Map(),
        createdAt: new Date().toISOString(),
        editedAt: null,
      };
      s.messages.set(id, stored);
      for (const attachmentId of input.attachmentIds) {
        const attachment = s.attachments.get(attachmentId);
        if (attachment) attachment.messageId = id;
      }
      // Écrire, c'est avoir lu (fil principal seulement).
      if (!input.parentId) {
        const reads = s.reads.get(me) ?? new Map<string, string | null>();
        reads.set(input.channelId, id);
        s.reads.set(me, reads);
      }
      emit({ type: "message", messageId: id, clientId: input.clientId });
      if (input.parentId) emit({ type: "thread", parentId: input.parentId });
      else emit({ type: "read", userId: me, channelId: input.channelId });
      return Promise.resolve(project(stored, me));
    },

    toggleReaction(userId, messageId, emoji) {
      const me = demoUser(userId);
      const m = store().messages.get(messageId);
      if (!m) return Promise.resolve([]);
      const who = m.reactions.get(emoji) ?? new Set<string>();
      if (who.has(me)) who.delete(me);
      else who.add(me);
      m.reactions.set(emoji, who);
      emit({ type: "reaction", messageId });
      return Promise.resolve(reactionsOf(m, me));
    },

    markRead(userId, channelId, messageId) {
      const me = demoUser(userId);
      const s = store();
      const list = topLevel(channelId);
      const target = list.findIndex((m) => m.id === messageId);
      const current = readPointer(me, channelId);
      const currentIndex = current ? list.findIndex((m) => m.id === current) : -1;
      if (target > currentIndex) {
        const reads = s.reads.get(me) ?? new Map<string, string | null>();
        reads.set(channelId, messageId);
        s.reads.set(me, reads);
        emit({ type: "read", userId: me, channelId });
      }
      return Promise.resolve(unreadCount(me, channelId));
    },

    saveAttachment(userId, channelId, file) {
      const channel = channelOf(channelId);
      const id = `a-${crypto.randomUUID()}`;
      const meta: Attachment = {
        id,
        name: file.name,
        mimeType: file.mimeType,
        size: file.bytes.byteLength,
        url: attachmentUrl(channel?.slug ?? channelId, id),
      };
      store().attachments.set(id, {
        meta,
        channelId,
        // Le compte réel (pas l'identité de démo) : contrôle de propriété du service.
        ownerId: userId,
        messageId: null,
        file: { kind: "bytes", bytes: file.bytes },
      });
      return Promise.resolve(meta);
    },

    attachment(attachmentId) {
      return Promise.resolve(store().attachments.get(attachmentId) ?? null);
    },

    joinClassChannel(userId, input) {
      const me = demoUser(userId);
      const s = store();
      const existing = s.channels.find((c) => c.slug === input.slug);
      if (existing) {
        if (!existing.memberIds.includes(me)) {
          existing.memberIds.push(me);
          existing.memberCount += 1;
        }
        return Promise.resolve();
      }
      s.channels.push({
        id: `ch-${input.slug}`,
        slug: input.slug,
        name: input.slug,
        kind: "class",
        state: "active",
        program: input.program,
        level: input.level,
        room: input.room,
        campus: input.campus,
        city: input.city,
        timeZone: input.timeZone,
        description: null,
        pinnedIds: [],
        memberIds: [me],
        memberCount: 1,
      });
      return Promise.resolve();
    },

    async *events(userId, signal) {
      const me = demoUser(userId);
      const queue: ChatEvent[] = [];
      let wake: (() => void) | null = null;
      const listener = (event: InternalEvent) => {
        queue.push(...projectEvent(event, me));
        wake?.();
      };
      const onAbort = () => wake?.();
      store().listeners.add(listener);
      signal.addEventListener("abort", onAbort, { once: true });
      try {
        while (!signal.aborted) {
          if (queue.length === 0) {
            await new Promise<void>((resolve) => {
              wake = resolve;
            });
            wake = null;
          }
          while (queue.length > 0 && !signal.aborted) {
            const next = queue.shift();
            if (next) yield next;
          }
        }
      } finally {
        store().listeners.delete(listener);
        signal.removeEventListener("abort", onAbort);
      }
    },
  };
}

/** Identité de démonstration de l'apprenant connecté (tests). */
export const DEMO_ME = ME;
