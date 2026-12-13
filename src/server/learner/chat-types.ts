import type { ChannelKind, ChannelPermissions, ChannelState, ChatRole } from "@/config/chat";

/** Modèle de données des Chats (docs/05-student-chats/PROMPT.md §6). */

export type { ChannelKind, ChannelPermissions, ChannelState };
export type Role = ChatRole;

export interface ChannelSummary {
  id: string;
  /** Identifiant d'URL : `classic-level-3-boston`, `general`. */
  slug: string;
  /** Nom affiché après « # » : le slug, ou « général ». Jamais traduit. */
  name: string;
  kind: ChannelKind;
  state: ChannelState;
  program: string | null;
  level: string | null;
  room: string | null;
  campus: string | null;
  city: string | null;
  /** Fuseau du campus : dates et heures du canal. */
  timeZone: string;
  memberCount: number;
  unreadCount: number;
  lastReadMessageId: string | null;
  lastMessage: { authorName: string; text: string; createdAt: string } | null;
  permissions: ChannelPermissions;
}

/** Canal ouvert : le résumé, sa description (#général) et ses messages épinglés. */
export interface ChannelDetail extends ChannelSummary {
  description: string | null;
  pinned: Message[];
}

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  /** Chemin de téléchargement protégé, sans locale : `/apprenant/chats/…/pieces-jointes/…`. */
  url: string;
}

export interface Author {
  id: string;
  name: string;
  initials: string;
  role: Role;
  isMe: boolean;
}

export interface Reaction {
  emoji: string;
  count: number;
  mine: boolean;
}

export interface ThreadSummary {
  replyCount: number;
  lastReplyAt: string;
  participants: { id: string; initials: string }[];
}

export interface Message {
  id: string;
  channelId: string;
  /** Réponse en fil : l'identifiant du message d'origine. */
  parentId: string | null;
  type: "user" | "system";
  author: Author | null;
  /** Texte simple, avec **gras**, _italique_ et liens [texte](https://…). */
  text: string;
  attachments: Attachment[];
  reactions: Reaction[];
  thread: ThreadSummary | null;
  createdAt: string;
  editedAt: string | null;
}

export interface Member {
  id: string;
  name: string;
  initials: string;
  role: Role;
  isMe: boolean;
}

export interface MessagePage {
  /** Du plus ancien au plus récent. */
  messages: Message[];
  /** Des messages plus anciens existent. */
  hasMore: boolean;
}

export interface MemberList {
  total: number;
  /** Les premiers membres (l'équipe d'abord), au plus 100. */
  members: Member[];
}

/** Événements temps réel (§7), déjà projetés pour l'apprenant qui les reçoit. */
export type ChatEvent =
  | { type: "message.created"; channelId: string; message: Message; clientId?: string | undefined }
  | { type: "message.updated"; channelId: string; message: Message }
  | { type: "reaction.updated"; channelId: string; messageId: string; reactions: Reaction[] }
  | { type: "thread.updated"; channelId: string; messageId: string; thread: ThreadSummary }
  | { type: "channel.updated"; channelId: string; channel: ChannelSummary }
  | { type: "unread.updated"; channelId: string; unreadCount: number; lastReadMessageId: string };

/** Erreurs du service, traduites en statut HTTP par les routes. */
export type ChatError =
  "unauthorized" | "forbidden" | "not_found" | "too_large" | "bad_type" | "invalid";

export type ChatResult<T> = { ok: true; data: T } | { ok: false; error: ChatError };

/* --- Adaptateur de données (démo ou API) -------------------------------------------- */

/** Canal tel que l'adaptateur le connaît, sans les droits (calculés par le service). */
export type RawChannel = Omit<ChannelSummary, "permissions"> & {
  description: string | null;
  pinnedIds: string[];
  /** Rôle de l'utilisateur connecté dans le canal. */
  myRole: Role;
};

export interface StoredAttachment {
  meta: Attachment;
  channelId: string;
  ownerId: string;
  /** null tant que la pièce jointe n'est pas envoyée avec un message. */
  messageId: string | null;
  file: { kind: "bytes"; bytes: Uint8Array } | { kind: "redirect"; url: string };
}

export interface NewMessage {
  channelId: string;
  parentId: string | null;
  text: string;
  attachmentIds: string[];
  clientId?: string | undefined;
}

/**
 * Source des données des Chats. L'adaptateur de démonstration (chats.mock.ts) sera
 * remplacé par un adaptateur du vrai backend, sans toucher aux droits ni à l'affichage.
 * Les messages sont projetés pour `userId` (isMe, mine).
 */
export interface ChatSource {
  /** Identité de l'utilisateur dans les chats (nom, initiales, rôle). */
  me(userId: string): Promise<Member>;
  /** Canaux dont l'utilisateur est membre. Aucun message privé. */
  channels(userId: string): Promise<RawChannel[]>;
  messages(
    userId: string,
    channelId: string,
    page: { before?: string | undefined; limit: number },
  ): Promise<MessagePage>;
  message(userId: string, messageId: string): Promise<Message | null>;
  /** Réponses d'un fil, de la plus ancienne à la plus récente. */
  thread(userId: string, messageId: string): Promise<Message[]>;
  members(userId: string, channelId: string): Promise<MemberList>;
  createMessage(userId: string, input: NewMessage): Promise<Message>;
  toggleReaction(userId: string, messageId: string, emoji: string): Promise<Reaction[]>;
  /** Marque lu jusqu'à `messageId` ; renvoie le nombre de non-lus restants. */
  markRead(userId: string, channelId: string, messageId: string): Promise<number>;
  saveAttachment(
    userId: string,
    channelId: string,
    file: { name: string; mimeType: string; bytes: Uint8Array },
  ): Promise<Attachment>;
  attachment(attachmentId: string): Promise<StoredAttachment | null>;
  /**
   * Ajoute l'utilisateur au canal de sa classe (affectation, module 06) ; le canal est
   * créé s'il n'existe pas encore. Sans effet s'il en est déjà membre.
   */
  joinClassChannel(userId: string, channel: ClassChannelInput): Promise<void>;
  /** Flux d'événements de l'utilisateur, jusqu'à `signal.abort()`. */
  events(userId: string, signal: AbortSignal): AsyncIterable<ChatEvent>;
}

/** Canal d'une classe : nom `programme-level-salle` (« classic-level-3-boston »). */
export interface ClassChannelInput {
  slug: string;
  program: string;
  level: string;
  room: string;
  campus: string;
  city: string;
  timeZone: string;
}
