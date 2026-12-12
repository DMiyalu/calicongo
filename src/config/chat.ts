/**
 * Règles des Chats (docs/05-student-chats/PROMPT.md §3, §7, §8) qui restent à confirmer
 * par l'école. Les valeurs ci-dessous sont PROVISOIRES. Les droits sont calculés ICI et
 * nulle part ailleurs : le serveur les applique à chaque action, l'interface les reflète.
 */

export type ChannelKind = "general" | "class";
export type ChannelState = "active" | "suspended" | "archived";
export type ChatRole = "learner" | "trainer" | "admin";

export interface ChannelPermissions {
  canPost: boolean;
  canReply: boolean;
  canReact: boolean;
  canAttach: boolean;
}

/**
 * Nom d'un canal de classe : `programme-level-salle`, en minuscules, sans accents ni
 * espaces. Ex. `classic-level-3-boston`.
 */
export const CHANNEL_NAME_PATTERN = "{program}-{level}-{room}";

/**
 * Deux classes du même programme et du même level dans la même salle (vacations
 * différentes). TODO école : à confirmer. En attendant, on ajoute la vacation :
 * `classic-level-3-boston-matin`.
 */
export const ON_COLLISION = "append-vacation" as const;

/** Les apprenants peuvent joindre des fichiers dans les canaux de classe. */
export const STUDENT_ATTACHMENTS = true;

/** Un canal suspendu reste ouvert en écriture. TODO école : à confirmer. */
export const SUSPENDED_WRITABLE = true;

/** Pas de messages privés : aucune route ne les sert. */
export const DIRECT_MESSAGES = false;

/** Taille maximale d'une pièce jointe. TODO école : à confirmer. */
export const MAX_ATTACHMENT_MB = 10;
export const MAX_ATTACHMENT_BYTES = MAX_ATTACHMENT_MB * 1024 * 1024;

/** Pièces jointes par message. */
export const MAX_ATTACHMENTS_PER_MESSAGE = 5;

/** Types acceptés : PDF, images (JPG, PNG, WebP), documents Office. */
export const ACCEPTED_MIME = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
] as const;

/** Extensions proposées par le sélecteur de fichiers (même liste que ACCEPTED_MIME). */
export const ACCEPTED_EXTENSIONS = ".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx,.ppt,.pptx";

/** Longueur maximale d'un message. */
export const MAX_MESSAGE_LENGTH = 4000;

/** Deux messages du même auteur à moins de 5 min sont regroupés. */
export const GROUP_WINDOW_MIN = 5;

/** Messages chargés par page (au départ, puis en remontant). */
export const PAGE_SIZE = 50;

/** Au-delà, seule une fenêtre des messages est rendue (les plus récents). */
export const VIRTUALIZE_ABOVE = 200;

/** Délai avant de marquer un canal comme lu (bas visible, onglet actif). */
export const MARK_READ_DELAY_MS = 800;

/** Réactions proposées (émoji Unicode, stocké tel quel). */
export const REACTIONS = ["👍", "❤️", "😂", "🎉", "🙏", "👀"] as const;
export type ReactionEmoji = (typeof REACTIONS)[number];

/**
 * Droits d'un membre dans un canal. TODO école : à confirmer.
 * - #général : seule l'administration publie ; les autres réagissent.
 * - Canal de classe : les membres écrivent, répondent en fil, réagissent, joignent.
 * - Canal suspendu : comme un canal actif si SUSPENDED_WRITABLE.
 * - Canal archivé : lecture seule, sans réactions.
 */
export function permissionsFor(
  kind: ChannelKind,
  state: ChannelState,
  role: ChatRole,
): ChannelPermissions {
  const none = { canPost: false, canReply: false, canReact: false, canAttach: false };
  if (state === "archived") return none;
  if (kind === "general") {
    const admin = role === "admin";
    return { canPost: admin, canReply: admin, canReact: true, canAttach: admin };
  }
  const writable = state === "active" || SUSPENDED_WRITABLE;
  return {
    canPost: writable,
    canReply: writable,
    canReact: true,
    canAttach: writable && (role !== "learner" || STUDENT_ATTACHMENTS),
  };
}
