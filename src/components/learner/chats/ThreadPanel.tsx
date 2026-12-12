"use client";

import { ChevronLeft, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef } from "react";
import { focusRing } from "@/components/shell/types";
import type { ThreadState } from "@/lib/chat-state";
import { cn } from "@/lib/utils";
import type { Attachment, ChannelDetail } from "@/server/learner/chat-types";
import { Composer } from "./Composer";
import { MessageItem, type MessageActions } from "./MessageItem";

const iconButton = cn(
  "inline-flex size-8 flex-none items-center justify-center rounded-shell-item text-shell-ink transition-colors hover:bg-nav-hover",
  focusRing,
);

/**
 * Fil de discussion : panneau de 340 px à droite (ordinateur), plein écran (mobile).
 * Le focus va sur le panneau à l'ouverture ; Échap le ferme (le focus revient au lien
 * « n réponses », géré par la conversation).
 */
export function ThreadPanel({
  channel,
  thread,
  actions,
  onClose,
  onSend,
}: {
  channel: ChannelDetail;
  thread: ThreadState;
  actions: MessageActions;
  onClose: () => void;
  onSend: (draft: { text: string; attachments: Attachment[] }) => void;
}) {
  const t = useTranslations("chats");
  const panel = useRef<HTMLElement>(null);
  const titleId = useId();
  const replies = thread.replies;

  useEffect(() => {
    panel.current?.focus();
  }, [thread.parentId]);

  // Échap ferme le fil (les menus en portail gèrent leur propre Échap).
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        e.stopPropagation();
        onClose();
      }
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <aside
      ref={panel}
      tabIndex={-1}
      aria-labelledby={titleId}
      className="flex flex-col bg-surface outline-none max-lg:fixed max-lg:inset-0 max-lg:z-60 lg:w-85 lg:flex-none lg:border-l lg:border-shell-line"
    >
      <header className="flex h-14.5 flex-none items-center gap-2 border-b-3 border-header-line pr-2.5 pl-1 lg:h-15 lg:border-b lg:border-shell-line lg:pl-4.5">
        <button
          type="button"
          onClick={onClose}
          aria-label={t("backToChannel")}
          className={cn(iconButton, "lg:hidden")}
        >
          <ChevronLeft aria-hidden="true" size={22} strokeWidth={1.8} />
        </button>
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 id={titleId} className="font-heading text-[15px] font-bold text-navy">
            {t("thread")}
          </h2>
          <span className="truncate text-xs text-shell-muted">#{channel.name}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("closeThread")}
          className={cn(iconButton, "max-lg:hidden")}
        >
          <X aria-hidden="true" size={18} strokeWidth={1.8} />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto py-3">
        {thread.parent ? (
          <MessageItem
            message={thread.parent}
            grouped={false}
            timeZone={channel.timeZone}
            actions={actions}
            avatarSize={32}
          />
        ) : null}
        <div className="flex items-center gap-2.5 px-5 py-2">
          <span className="text-xs text-shell-muted">
            {thread.loading ? " " : t("replies", { n: replies.length })}
          </span>
          <span aria-hidden="true" className="h-px flex-1 bg-shell-line" />
        </div>
        <div role="log" aria-live="polite" aria-busy={thread.loading} aria-labelledby={titleId}>
          {thread.loading
            ? [0, 1, 2].map((i) => (
                <div key={i} className="flex gap-3 px-5 py-2">
                  <span className="size-8 flex-none animate-pulse rounded-full bg-skeleton" />
                  <span className="flex flex-1 flex-col gap-1.5">
                    <span className="h-3.5 w-28 animate-pulse rounded-shell-btn bg-skeleton" />
                    <span className="h-3.5 w-full animate-pulse rounded-shell-btn bg-skeleton" />
                  </span>
                </div>
              ))
            : replies.map((reply) => (
                <MessageItem
                  key={reply.id}
                  message={reply}
                  grouped={false}
                  timeZone={channel.timeZone}
                  actions={actions}
                  avatarSize={32}
                />
              ))}
        </div>
      </div>

      {channel.permissions.canReply ? (
        <Composer
          placeholder={t("reply")}
          channelSlug={channel.slug}
          canAttach={channel.permissions.canAttach}
          onSend={onSend}
          className="flex-none px-3.5 pt-1 pb-3.5 max-lg:pb-[calc(0.875rem+env(safe-area-inset-bottom))]"
        />
      ) : null}
    </aside>
  );
}
