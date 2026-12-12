"use client";

import {
  Bell,
  FileSpreadsheet,
  FileText,
  Heart,
  MessageSquareText,
  Presentation,
  SmilePlus,
  ThumbsUp,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { focusRing } from "@/components/shell/types";
import type { UiMessage } from "@/lib/chat-state";
import { fileKind, fileTypeLabel, formatClock, formatSize } from "@/lib/chats";
import { cn } from "@/lib/utils";
import type { Attachment, Reaction } from "@/server/learner/chat-types";
import { EmojiPicker, REACTION_KEYS } from "./EmojiPicker";
import { ChatAvatar, RichText, RoleBadge, useRoleLabel } from "./parts";

export interface MessageActions {
  canReact: boolean;
  canReply: boolean;
  onReact(messageId: string, emoji: string): void;
  /** Absent dans le fil : on ne répond pas en fil à une réponse. */
  onOpenThread?: ((messageId: string) => void) | undefined;
  onRetry(message: UiMessage): void;
}

/** Heure affichée : 24 h en français, 12 h en anglais (sans Intl : identique serveur / client). */
export function useClock(timeZone: string) {
  const locale = useLocale();
  return (iso: string) => {
    const clock = formatClock(iso, timeZone);
    if (locale.startsWith("fr")) return clock;
    const [h = 0, m = "00"] = [Number(clock.slice(0, 2)), clock.slice(3)];
    return `${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`;
  };
}

/** Lien de téléchargement protégé (avec la locale). */
export function useAttachmentHref() {
  const locale = useLocale();
  return (attachment: Attachment) => `/${locale}${attachment.url}`;
}

/**
 * Un message : avatar, nom, badge de rôle, heure, texte, pièces jointes, réactions, lien
 * de fil, et barre d'actions au survol (réagir, répondre en fil). Regroupé (même auteur à
 * moins de 5 min) : ni avatar ni en-tête. Message système : bandeau centré.
 */
export function MessageItem({
  message,
  grouped,
  timeZone,
  actions,
  avatarSize = 36,
}: {
  message: UiMessage;
  grouped: boolean;
  timeZone: string;
  actions: MessageActions;
  avatarSize?: 32 | 36;
}) {
  const t = useTranslations("chats");
  const clock = useClock(timeZone);
  const roleLabel = useRoleLabel();

  if (message.type === "system") {
    return (
      <article
        id={`m-${message.id}`}
        aria-label={`${t("system")}, ${clock(message.createdAt)}`}
        className="px-5 py-1.5"
      >
        <p className="flex items-center justify-center gap-2 rounded-shell-item bg-system-message px-3 py-1.5 text-center text-[12.5px] text-system-message-ink">
          <Bell aria-hidden="true" size={13} strokeWidth={1.8} className="flex-none" />
          <RichText text={message.text} />
        </p>
      </article>
    );
  }

  const author = message.author;
  const name = author?.name ?? "";
  const role = author ? roleLabel(author.role, author.isMe) : "";
  const time = clock(message.createdAt);
  const pending = message.status === "pending";
  const failed = message.status === "failed";
  const real = !message.status;
  const showActions = real && (actions.canReact || (actions.canReply && actions.onOpenThread));

  return (
    <article
      id={`m-${message.id}`}
      aria-label={[name, role, time].filter(Boolean).join(", ")}
      aria-busy={pending || undefined}
      className={cn(
        "group relative flex gap-3 px-5 transition-colors duration-700 hover:bg-row-hover",
        grouped ? "py-0.5" : "pt-2 pb-1",
        pending && "opacity-55",
      )}
    >
      {grouped ? (
        <span
          aria-hidden="true"
          className={cn(
            "flex-none pt-0.5 text-right text-[10px] text-shell-muted opacity-0 group-hover:opacity-100",
            avatarSize === 36 ? "w-9" : "w-8",
          )}
        >
          {time}
        </span>
      ) : (
        <ChatAvatar
          personId={author?.id ?? message.id}
          initials={author?.initials ?? "?"}
          role={author?.role}
          size={avatarSize}
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {grouped ? null : (
          <header className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <b className="text-sm text-navy">{name}</b>
            {author ? <RoleBadge role={author.role} isMe={author.isMe} /> : null}
            <time dateTime={message.createdAt} className="text-xs text-shell-muted">
              {time}
            </time>
          </header>
        )}
        {message.text ? (
          <div className="text-sm leading-[1.55] break-words whitespace-pre-wrap text-shell-ink">
            <RichText text={message.text} />
          </div>
        ) : null}
        {message.attachments.length > 0 ? (
          <div className="flex flex-col gap-1.5 pt-0.5">
            {message.attachments.map((a) => (
              <AttachmentView key={a.id} attachment={a} />
            ))}
          </div>
        ) : null}
        {message.reactions.length > 0 ? (
          <Reactions
            reactions={message.reactions}
            disabled={!actions.canReact || !real}
            onToggle={(emoji) => actions.onReact(message.id, emoji)}
          />
        ) : null}
        {message.thread && actions.onOpenThread ? (
          <ThreadLink
            messageId={message.id}
            thread={message.thread}
            time={clock(message.thread.lastReplyAt)}
            onOpen={actions.onOpenThread}
          />
        ) : null}
        {failed ? (
          <p role="alert" className="text-xs font-medium text-error">
            {t("notSent")} ·{" "}
            <button
              type="button"
              onClick={() => actions.onRetry(message)}
              className={cn("font-semibold underline underline-offset-2", focusRing)}
            >
              {t("retry")}
            </button>
          </p>
        ) : null}
        {pending ? <span className="sr-only">{t("sending")}</span> : null}
      </div>

      {showActions ? (
        <div className="absolute -top-3.5 right-4 hidden items-center gap-0.5 rounded-shell-item border border-shell-line bg-surface p-0.5 shadow-bubble group-focus-within:flex group-hover:flex has-[[data-state=open]]:flex">
          {actions.canReact ? (
            <EmojiPicker
              label={t("react")}
              onPick={(emoji) => actions.onReact(message.id, emoji)}
              triggerClassName="inline-flex size-7 items-center justify-center rounded-shell-btn text-shell-muted hover:bg-nav-hover hover:text-navy"
            >
              <SmilePlus aria-hidden="true" size={16} strokeWidth={1.7} />
            </EmojiPicker>
          ) : null}
          {actions.canReply && actions.onOpenThread ? (
            <button
              type="button"
              aria-label={t("replyInThread")}
              title={t("replyInThread")}
              onClick={() => actions.onOpenThread?.(message.id)}
              className={cn(
                "inline-flex size-7 items-center justify-center rounded-shell-btn text-shell-muted hover:bg-nav-hover hover:text-navy",
                focusRing,
              )}
            >
              <MessageSquareText aria-hidden="true" size={16} strokeWidth={1.7} />
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

/** Pastilles de réactions : boutons avec aria-pressed et un libellé complet. */
function Reactions({
  reactions,
  disabled,
  onToggle,
}: {
  reactions: Reaction[];
  disabled: boolean;
  onToggle: (emoji: string) => void;
}) {
  const t = useTranslations("chats");
  return (
    <div className="flex flex-wrap gap-1.5 pt-0.5">
      {reactions.map((r) => {
        const key = REACTION_KEYS[r.emoji];
        const name = key ? t(`reaction.${key}`) : r.emoji;
        return (
          <button
            key={r.emoji}
            type="button"
            aria-pressed={r.mine}
            aria-label={t("reactionLabel", { name, count: r.count, mine: String(r.mine) })}
            disabled={disabled}
            onClick={() => onToggle(r.emoji)}
            className={cn(
              "inline-flex h-6.5 items-center gap-1.5 rounded-full border px-2 text-xs font-semibold transition-colors duration-200 disabled:cursor-default",
              r.mine
                ? "border-reaction-mine bg-reaction-mine-bg text-glory"
                : "border-shell-line bg-surface text-shell-ink enabled:hover:border-button-line",
              focusRing,
            )}
          >
            <ReactionGlyph emoji={r.emoji} />
            <span aria-hidden="true">{r.count}</span>
          </button>
        );
      })}
    </div>
  );
}

/** 👍 et ❤️ en icônes au trait (comme les maquettes), les autres en émoji. */
function ReactionGlyph({ emoji }: { emoji: string }) {
  if (emoji === "👍") return <ThumbsUp aria-hidden="true" size={13} strokeWidth={1.8} />;
  if (emoji === "❤️") return <Heart aria-hidden="true" size={12} strokeWidth={1.8} />;
  return (
    <span aria-hidden="true" className="text-[13px] leading-none">
      {emoji}
    </span>
  );
}

const kindTone = {
  pdf: "bg-danger-soft text-danger",
  doc: "bg-avatar-bg text-glory",
  sheet: "bg-success-soft text-success",
  slides: "bg-gold-tint text-gold-text",
  image: "bg-avatar-bg text-glory",
} as const;

/** Pièce jointe : vignette pour une image, carte (type · taille) pour un fichier. */
export function AttachmentView({ attachment }: { attachment: Attachment }) {
  const t = useTranslations("chats");
  const locale = useLocale();
  const href = useAttachmentHref()(attachment);
  const kind = fileKind(attachment.mimeType);
  const meta = `${fileTypeLabel(attachment.mimeType)} · ${formatSize(attachment.size, locale)}`;

  if (kind === "image") {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label={`${attachment.name} (${meta})`}
        className={cn(
          "block w-fit overflow-hidden rounded-shell-item border border-shell-line",
          focusRing,
        )}
      >
        {/* Fichier protégé (cookie de session) : pas d'optimisation next/image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={href}
          alt={attachment.name}
          loading="lazy"
          className="block max-h-60 max-w-full object-contain sm:max-w-80"
        />
      </a>
    );
  }

  const Icon = kind === "sheet" ? FileSpreadsheet : kind === "slides" ? Presentation : FileText;
  return (
    <a
      href={href}
      download={attachment.name}
      aria-label={t("download", { name: attachment.name })}
      className={cn(
        "flex w-full max-w-76 items-center gap-3 rounded-shell-card border border-shell-line bg-surface p-2.5 transition-[border-color] duration-300 hover:border-gold",
        focusRing,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-8.5 flex-none items-center justify-center rounded-shell-item",
          kindTone[kind],
        )}
      >
        <Icon size={17} strokeWidth={1.7} />
      </span>
      <span className="flex min-w-0 flex-col">
        <b className="truncate text-[13px] text-navy">{attachment.name}</b>
        <span className="text-xs text-shell-muted">{meta}</span>
      </span>
    </a>
  );
}

/** « 3 réponses · dernière à 10:05 », avec les avatars des répondants. */
function ThreadLink({
  messageId,
  thread,
  time,
  onOpen,
}: {
  messageId: string;
  thread: NonNullable<UiMessage["thread"]>;
  time: string;
  onOpen: (messageId: string) => void;
}) {
  const t = useTranslations("chats");
  return (
    <button
      type="button"
      id={`thread-link-${messageId}`}
      onClick={() => onOpen(messageId)}
      className={cn(
        "flex w-fit items-center gap-2 rounded-shell-btn pt-0.5 text-[13px] font-semibold text-glory hover:underline",
        focusRing,
      )}
    >
      <span aria-hidden="true" className="flex -space-x-1">
        {thread.participants.map((p) => (
          <ChatAvatar key={p.id} personId={p.id} initials={p.initials} size={20} />
        ))}
      </span>
      {t("replies", { n: thread.replyCount })}
      <span className="font-normal text-shell-muted">· {t("lastReply", { time })}</span>
    </button>
  );
}
