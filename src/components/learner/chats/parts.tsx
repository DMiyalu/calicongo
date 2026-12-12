import { Hash, Lock, Megaphone } from "lucide-react";
import { useTranslations } from "next-intl";
import { badgeText } from "@/components/shell/types";
import { avatarTone, parseRichText } from "@/lib/chats";
import { cn } from "@/lib/utils";
import type { ChannelSummary, Role } from "@/server/learner/chat-types";

/**
 * Petits éléments partagés des Chats : avatar, badges de rôle et de non-lus, repères
 * d'état, icône de canal, texte enrichi. Couleurs : tokens de globals.css uniquement.
 */

/** Teintes d'avatar, stables par personne (tokens existants de l'espace). */
const tones = [
  "bg-avatar-bg text-glory",
  "bg-success-soft text-success",
  "bg-gold-tint text-gold-text",
  "bg-danger-soft text-danger-ink",
  "bg-mist text-slate",
] as const;

const sizes = {
  20: "size-5 text-[9px] ring-2 ring-surface",
  32: "size-8 text-xs",
  36: "size-9 text-xs",
} as const;

/** Avatar rond à initiales ; l'administration est en navy plein. */
export function ChatAvatar({
  personId,
  initials,
  role,
  size = 36,
  className,
}: {
  personId: string;
  initials: string;
  role?: Role | undefined;
  size?: keyof typeof sizes;
  className?: string;
}) {
  const tone = role === "admin" ? "bg-navy text-white" : tones[avatarTone(personId)];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex flex-none items-center justify-center rounded-full font-bold",
        sizes[size],
        tone,
        className,
      )}
    >
      {initials}
    </span>
  );
}

const roleTone = {
  trainer: "bg-role-trainer text-role-trainer-ink",
  admin: "bg-role-admin text-white",
  me: "bg-role-me text-role-me-ink",
} as const;

/** Badge « Formateur », « Administration » ou « Vous ». Rien pour un autre apprenant. */
export function RoleBadge({ role, isMe }: { role: Role; isMe: boolean }) {
  const t = useTranslations("role");
  const key = role === "learner" ? (isMe ? "me" : null) : role;
  if (!key) return null;
  return (
    <span
      className={cn(
        "rounded-shell-btn px-1.5 py-px text-[11px] leading-4 font-semibold whitespace-nowrap",
        roleTone[key],
      )}
    >
      {t(key)}
    </span>
  );
}

/** Libellé du rôle pour les lecteurs d'écran (vide pour un autre apprenant). */
export function useRoleLabel() {
  const t = useTranslations("role");
  return (role: Role, isMe: boolean) => (role === "learner" ? (isMe ? t("me") : "") : t(role));
}

/** Compteur rond de non-lus (or, texte navy). */
export function UnreadBadge({ count, label }: { count: number; label: string }) {
  const shown = badgeText(count);
  if (!shown) return null;
  return (
    <span className="ml-auto inline-flex h-5 min-w-5 flex-none items-center justify-center rounded-full bg-unread-badge px-1.5 text-[11px] font-bold text-unread-badge-ink">
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** Repère « Suspendu » / « Archivé » sous un canal. */
export function StateTag({ state }: { state: ChannelSummary["state"] }) {
  const t = useTranslations("chats.tag");
  if (state === "active") return null;
  return (
    <span
      className={cn(
        "flex-none rounded-shell-btn px-1.5 py-px text-[11px] leading-4 font-semibold",
        state === "suspended"
          ? "bg-tag-suspended text-tag-suspended-ink"
          : "bg-nav-hover text-shell-muted",
      )}
    >
      {t(state)}
    </span>
  );
}

/** Icône d'un canal : mégaphone (#général), cadenas (archivé), dièse sinon. */
export function ChannelIcon({
  channel,
  size = 16,
  className,
}: {
  channel: Pick<ChannelSummary, "kind" | "state">;
  size?: number;
  className?: string;
}) {
  const Icon = channel.kind === "general" ? Megaphone : channel.state === "archived" ? Lock : Hash;
  return <Icon aria-hidden="true" size={size} strokeWidth={1.7} className={className} />;
}

/** « Salle Boston · Gombe » (liste) ; « Toute l'école » pour #général. */
export function useChannelPlace() {
  const t = useTranslations("chats");
  return (channel: ChannelSummary) =>
    channel.kind === "general"
      ? t("everyone")
      : [channel.room ? t("room", { room: channel.room }) : null, channel.campus]
          .filter(Boolean)
          .join(" · ");
}

/** Texte d'un message : gras, italique, liens. Jamais de HTML brut. */
export function RichText({ text }: { text: string }) {
  return (
    <>
      {parseRichText(text).map((segment, i) => {
        switch (segment.type) {
          case "bold":
            return <strong key={i}>{segment.text}</strong>;
          case "italic":
            return <em key={i}>{segment.text}</em>;
          case "link":
            return (
              <a
                key={i}
                href={segment.href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="font-medium text-glory underline underline-offset-2 hover:no-underline"
              >
                {segment.text}
              </a>
            );
          case "text":
            return <span key={i}>{segment.text}</span>;
        }
      })}
    </>
  );
}
