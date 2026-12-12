"use client";

import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useId, useState } from "react";
import { ActiveBar } from "@/components/shell/SideItem";
import { ChevronIcon } from "@/components/shell/NavIcon";
import { focusRing } from "@/components/shell/types";
import { Link } from "@/i18n/navigation";
import { filterChannels, groupChannels, plainText } from "@/lib/chats";
import { formatRelative } from "@/lib/learner-home";
import { cn } from "@/lib/utils";
import type { ChannelSummary } from "@/server/learner/chat-types";
import { useChats } from "./ChatProvider";
import { ChannelIcon, StateTag, UnreadBadge, useChannelPlace } from "./parts";

export function channelHref(slug: string): string {
  return `/apprenant/chats/${encodeURIComponent(slug)}`;
}

type GroupKey = "general" | "classes" | "archived";
const GROUPS: GroupKey[] = ["general", "classes", "archived"];

function SearchField({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  className: string;
}) {
  const t = useTranslations("chats");
  return (
    <label
      className={cn(
        "flex items-center gap-2 rounded-shell-item border border-shell-line px-2.5 text-shell-ink focus-within:border-glory",
        className,
      )}
    >
      <Search
        aria-hidden="true"
        size={15}
        strokeWidth={1.7}
        className="flex-none text-placeholder"
      />
      <span className="sr-only">{t("search")}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t("search")}
        className="h-full min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-placeholder"
      />
    </label>
  );
}

/**
 * Liste des canaux. `desktop` : colonne de 272 px (titre, recherche, groupes repliables,
 * note) ; `mobile` : écran liste (carré d'icône, dernier message, heure).
 */
export function ChannelList({
  variant,
  className,
}: {
  variant: "desktop" | "mobile";
  className?: string;
}) {
  const t = useTranslations("chats");
  const { channels } = useChats();
  const [query, setQuery] = useState("");
  const [closed, setClosed] = useState<Partial<Record<GroupKey, boolean>>>({});
  const params = useParams<{ canal?: string }>();
  const active = params.canal ? decodeURIComponent(params.canal) : null;
  const baseId = useId();

  const groups = groupChannels(filterChannels(channels, query));
  const empty = GROUPS.every((g) => groups[g].length === 0);

  if (variant === "mobile") {
    return (
      <div className={cn("flex flex-col gap-4", className)}>
        <SearchField value={query} onChange={setQuery} className="h-9.5" />
        {GROUPS.map((key) =>
          groups[key].length > 0 ? (
            <section key={key} aria-labelledby={`${baseId}-${key}`} className="flex flex-col">
              <h2 id={`${baseId}-${key}`} className="text-xs font-semibold text-shell-muted">
                {t(`group.${key}`)}
              </h2>
              <ul>
                {groups[key].map((channel) => (
                  <li key={channel.id} className="border-b border-shell-line">
                    <MobileRow channel={channel} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null,
        )}
        {empty ? <EmptyNote query={query} /> : null}
      </div>
    );
  }

  return (
    <nav
      aria-label={t("channels")}
      className={cn("w-68 flex-none flex-col border-r border-shell-line", className)}
    >
      <div className="flex flex-col gap-2.5 border-b border-shell-line px-3 pt-4 pb-3">
        <h2 className="px-1 font-heading text-base font-bold text-navy">{t("channels")}</h2>
        <SearchField value={query} onChange={setQuery} className="h-8.5" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2 py-2.5">
        {GROUPS.map((key) => {
          if (groups[key].length === 0) return null;
          const open = !closed[key] || query.trim() !== "";
          const bodyId = `${baseId}-${key}-body`;
          return (
            <section key={key} aria-labelledby={`${baseId}-${key}`}>
              <h3 id={`${baseId}-${key}`} className="text-xs font-semibold text-shell-muted">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={bodyId}
                  onClick={() => setClosed((c) => ({ ...c, [key]: open }))}
                  className={cn(
                    "flex h-7 w-full items-center gap-1.5 rounded-shell-btn px-1.5",
                    focusRing,
                  )}
                >
                  <ChevronIcon
                    direction="down"
                    size={13}
                    className={cn(
                      "flex-none transition-transform duration-200",
                      !open && "-rotate-90",
                    )}
                  />
                  {t(`group.${key}`)}
                </button>
              </h3>
              <ul id={bodyId} hidden={!open} className="flex flex-col gap-0.5">
                {groups[key].map((channel) => (
                  <li key={channel.id}>
                    <DesktopRow channel={channel} active={channel.slug === active} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {empty ? <EmptyNote query={query} /> : null}
      </div>
      <p className="border-t border-shell-line px-3.5 py-2.5 text-xs leading-[1.45] text-shell-muted">
        {t("footnote")}
      </p>
    </nav>
  );
}

function EmptyNote({ query }: { query: string }) {
  const t = useTranslations("chats");
  return (
    <p className="px-2 py-4 text-[13px] text-shell-muted">
      {query.trim() ? t("noResult", { query: query.trim() }) : t("emptyChannels")}
    </p>
  );
}

function DesktopRow({ channel, active }: { channel: ChannelSummary; active: boolean }) {
  const t = useTranslations("chats");
  const place = useChannelPlace();
  const archived = channel.state === "archived";
  const unread = channel.unreadCount > 0;
  return (
    <Link
      href={channelHref(channel.slug)}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-11.5 items-center gap-2.5 rounded-shell-item pr-2.5 pl-3 text-sm transition-colors duration-200 hover:bg-nav-hover",
        active ? "bg-nav-active text-navy" : "text-shell-ink",
        archived && "text-placeholder",
        focusRing,
      )}
    >
      <ActiveBar active={active} />
      <ChannelIcon channel={channel} className="flex-none text-shell-muted" />
      <span className="flex min-w-0 flex-1 flex-col gap-px text-left">
        <span className={cn("truncate", (unread || active) && !archived && "font-semibold")}>
          {channel.name}
        </span>
        <span className="flex items-center gap-1.5 text-[11.5px] whitespace-nowrap text-shell-muted">
          <span className="truncate">{place(channel)}</span>
          <StateTag state={channel.state} />
        </span>
      </span>
      <UnreadBadge
        count={channel.unreadCount}
        label={t("unread", { count: channel.unreadCount })}
      />
    </Link>
  );
}

function MobileRow({ channel }: { channel: ChannelSummary }) {
  const t = useTranslations("chats");
  const locale = useLocale();
  const { now } = useChats();
  const general = channel.kind === "general";
  const unread = channel.unreadCount > 0;
  const last = channel.lastMessage;
  const preview = last
    ? `${last.authorName && !general ? `${last.authorName} : ` : ""}${plainText(last.text)}`
    : "";
  return (
    <Link
      href={channelHref(channel.slug)}
      className={cn("flex items-center gap-3 py-3", focusRing)}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-10 flex-none items-center justify-center rounded-shell-card",
          general ? "bg-navy text-white" : "bg-nav-hover text-shell-ink",
        )}
      >
        <ChannelIcon channel={channel} size={18} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-baseline gap-2">
          <b className="min-w-0 flex-1 truncate text-[15px] text-navy">#{channel.name}</b>
          {last ? (
            <span className="flex-none text-xs whitespace-nowrap text-shell-muted">
              {formatRelative(last.createdAt, new Date(now), locale, channel.timeZone)}
            </span>
          ) : null}
        </span>
        <span className="flex items-center gap-2">
          <StateTag state={channel.state} />
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-[13px]",
              unread ? "font-medium text-shell-ink" : "text-shell-muted",
            )}
          >
            {preview}
          </span>
          <UnreadBadge
            count={channel.unreadCount}
            label={t("unread", { count: channel.unreadCount })}
          />
        </span>
      </span>
    </Link>
  );
}
