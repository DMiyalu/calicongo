"use client";

import { ChevronLeft, Pin, Search, Users, X } from "lucide-react";
import { Popover } from "radix-ui";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { focusRing } from "@/components/shell/types";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Link } from "@/i18n/navigation";
import { listMembersAction } from "@/lib/actions/chats";
import { plainText } from "@/lib/chats";
import { cn } from "@/lib/utils";
import type { ChannelDetail, MemberList } from "@/server/learner/chat-types";
import { useClock } from "./MessageItem";
import { ChannelIcon, ChatAvatar, RoleBadge } from "./parts";

const iconButton = cn(
  "inline-flex size-8 flex-none items-center justify-center rounded-shell-item text-shell-ink transition-colors hover:bg-nav-hover",
  focusRing,
);

/** Sous-titre d'en-tête : « Classic English · Level 3 · Salle Boston · Campus de Gombe ». */
function useHeaderSubtitle() {
  const t = useTranslations("chats");
  return (channel: ChannelDetail) =>
    channel.kind === "general"
      ? (channel.description ?? t("everyone"))
      : [
          channel.program,
          channel.level,
          channel.room ? t("room", { room: channel.room }) : null,
          channel.campus ? t("campus", { campus: channel.campus }) : null,
        ]
          .filter(Boolean)
          .join(" · ");
}

/**
 * En-tête de la conversation (60 px) : `#nom`, sous-titre, membres (panneau), épinglés,
 * recherche dans le canal. Sur mobile : retour, `#nom`, « 19 membres · Salle · Campus ».
 */
export function ConversationHeader({
  channel,
  search,
  onSearch,
  onJumpTo,
}: {
  channel: ChannelDetail;
  search: string | null;
  onSearch: (value: string | null) => void;
  onJumpTo: (messageId: string) => void;
}) {
  const t = useTranslations("chats");
  const locale = useLocale();
  const subtitle = useHeaderSubtitle()(channel);
  const count = new Intl.NumberFormat(locale).format(channel.memberCount);
  const [membersOpen, setMembersOpen] = useState(false);
  const [members, setMembers] = useState<MemberList | null>(null);
  const [membersFailed, setMembersFailed] = useState(false);

  function openMembers() {
    setMembersOpen(true);
    if (members) return;
    setMembersFailed(false);
    void listMembersAction(channel.id).then((res) => {
      if (res.ok) setMembers(res.data);
      else setMembersFailed(true);
    });
  }
  const mobileLine = [
    t("members", { n: channel.memberCount }),
    channel.kind === "general"
      ? t("everyone")
      : [channel.room ? t("room", { room: channel.room }) : null, channel.campus]
          .filter(Boolean)
          .join(" · "),
  ].join(" · ");

  return (
    <header className="flex-none border-b-3 border-header-line lg:border-b lg:border-shell-line">
      <div className="flex h-14.5 items-center gap-2 pr-2 pl-1 lg:h-15 lg:gap-3 lg:pr-4 lg:pl-5">
        <Link
          href="/apprenant/chats"
          aria-label={t("back")}
          className={cn(iconButton, "lg:hidden")}
        >
          <ChevronLeft aria-hidden="true" size={22} strokeWidth={1.8} />
        </Link>
        <ChannelIcon
          channel={channel}
          size={20}
          className="hidden flex-none text-shell-ink lg:block"
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="truncate font-heading text-base font-bold text-navy">
            <span className="lg:hidden">#&nbsp;</span>
            {channel.name}
          </h2>
          <p className="truncate text-[11px] text-shell-muted lg:hidden">{mobileLine}</p>
          <p className="hidden truncate text-xs text-shell-muted lg:block">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openMembers}
          aria-label={t("membersButton", { n: channel.memberCount })}
          className={cn(
            "inline-flex h-8 flex-none items-center gap-2 rounded-shell-btn text-[13px] font-semibold text-shell-ink transition-colors hover:bg-row-hover max-lg:size-8 max-lg:justify-center lg:border lg:border-button-line lg:px-2.5",
            focusRing,
          )}
        >
          <Users aria-hidden="true" size={16} strokeWidth={1.7} />
          <span aria-hidden="true" className="max-lg:hidden">
            {count}
          </span>
        </button>
        <PinnedButton channel={channel} onJumpTo={onJumpTo} />
        <button
          type="button"
          aria-label={t("searchIn")}
          title={t("searchIn")}
          aria-pressed={search !== null}
          onClick={() => onSearch(search === null ? "" : null)}
          className={iconButton}
        >
          <Search aria-hidden="true" size={17} strokeWidth={1.7} />
        </button>
      </div>
      {search !== null ? (
        <div className="flex items-center gap-2 border-t border-shell-line px-4 py-2 lg:px-5">
          <label className="flex h-8.5 min-w-0 flex-1 items-center gap-2 rounded-shell-item border border-shell-line px-2.5 focus-within:border-glory">
            <Search aria-hidden="true" size={15} className="flex-none text-placeholder" />
            <span className="sr-only">{t("searchIn")}</span>
            <input
              type="search"
              // eslint-disable-next-line jsx-a11y/no-autofocus -- le champ s'ouvre à la demande de l'utilisateur
              autoFocus
              value={search}
              placeholder={t("searchIn")}
              onChange={(e) => onSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") onSearch(null);
              }}
              className="h-full min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-placeholder"
            />
          </label>
          <button
            type="button"
            aria-label={t("closeSearch")}
            onClick={() => onSearch(null)}
            className={iconButton}
          >
            <X aria-hidden="true" size={16} />
          </button>
        </div>
      ) : null}
      <MembersSheet
        channel={channel}
        open={membersOpen}
        onOpenChange={setMembersOpen}
        list={members}
        failed={membersFailed}
      />
    </header>
  );
}

function PinnedButton({
  channel,
  onJumpTo,
}: {
  channel: ChannelDetail;
  onJumpTo: (messageId: string) => void;
}) {
  const t = useTranslations("chats");
  const clock = useClock(channel.timeZone);
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label={t("pinned")}
        title={t("pinned")}
        className={cn(iconButton, "max-lg:hidden")}
      >
        <Pin aria-hidden="true" size={16} strokeWidth={1.7} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          className="z-70 flex w-80 flex-col gap-1 rounded-shell-card border border-shell-line bg-surface p-2 shadow-menu"
        >
          <b className="px-2 pt-1 pb-1.5 text-[13px] text-navy">{t("pinned")}</b>
          {channel.pinned.length === 0 ? (
            <p className="px-2 pb-2 text-[13px] text-shell-muted">{t("pinnedEmpty")}</p>
          ) : (
            channel.pinned.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setOpen(false);
                  onJumpTo(m.id);
                }}
                className={cn(
                  "flex flex-col gap-0.5 rounded-shell-item px-2 py-1.5 text-left hover:bg-nav-hover",
                  focusRing,
                )}
              >
                <span className="text-xs text-shell-muted">
                  <b className="text-navy">{m.author?.name}</b> · {clock(m.createdAt)}
                </span>
                <span className="line-clamp-2 text-[13px] text-shell-ink">{plainText(m.text)}</span>
              </button>
            ))
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** Membres du canal, en panneau (l'équipe d'abord ; les 100 premiers pour #général). */
function MembersSheet({
  channel,
  open,
  onOpenChange,
  list,
  failed,
}: {
  channel: ChannelDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  list: MemberList | null;
  failed: boolean;
}) {
  const t = useTranslations("chats");
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full max-w-90 gap-0 bg-surface p-0 font-sans">
        <SheetHeader className="border-b border-shell-line px-5 py-4">
          <SheetTitle className="font-heading text-base font-bold text-navy">
            {t("members", { n: channel.memberCount })}
          </SheetTitle>
          <SheetDescription className="text-xs text-shell-muted">#{channel.name}</SheetDescription>
        </SheetHeader>
        <ul className="flex flex-col overflow-y-auto px-3 py-2">
          {failed ? <li className="px-2 py-3 text-sm text-error">{t("actionError")}</li> : null}
          {!list && !failed
            ? [0, 1, 2, 3, 4].map((i) => (
                <li key={i} className="flex items-center gap-3 px-2 py-2">
                  <span className="size-8 animate-pulse rounded-full bg-skeleton" />
                  <span className="h-4 w-36 animate-pulse rounded-shell-btn bg-skeleton" />
                </li>
              ))
            : null}
          {list?.members.map((m) => (
            <li key={m.id} className="flex items-center gap-3 px-2 py-2">
              <ChatAvatar personId={m.id} initials={m.initials} role={m.role} size={32} />
              <span className="min-w-0 truncate text-sm font-medium text-navy">{m.name}</span>
              <RoleBadge role={m.role} isMe={m.isMe} />
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
