"use client";

import { useState } from "react";
import { UiIcon } from "@/components/shell/NavIcon";
import { focusRing } from "@/components/shell/types";
import { shellCard, shellCardHover } from "@/components/ui/shell-styles";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Élément du fil, déjà formaté côté serveur (heure relative dans le fuseau de l'apprenant). */
export type FeedView =
  | {
      kind: "chat";
      id: string;
      href: string;
      author: string;
      initials: string;
      /** Administration : avatar navy ; formateur ou apprenant : avatar clair. */
      admin: boolean;
      channelName: string;
      text: string;
      time: string;
      unread: boolean;
    }
  | {
      kind: "notification";
      id: string;
      href: string;
      source: string;
      text: string;
      time: string;
      unread: boolean;
    };

/**
 * Fil des annonces : messages de chat (tous les canaux de l'apprenant) et notifications.
 * Un élément non lu a un texte en 500 et un point or. Ouvrir une notification la passe
 * à l'état lu (localement, en attendant l'API).
 */
export function AnnouncementsFeed({
  items,
  labels,
}: {
  items: FeedView[];
  labels: { notification: string; unread: string };
}) {
  const [read, setRead] = useState<ReadonlySet<string>>(() => new Set());

  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => {
        const unread = item.unread && !read.has(item.id);
        return (
          <li key={item.id}>
            <Link
              href={item.href}
              onClick={() => {
                if (item.kind === "notification") setRead((prev) => new Set(prev).add(item.id));
              }}
              className={cn(
                shellCard,
                shellCardHover,
                "flex gap-3 px-4 py-3.5 text-shell-ink",
                focusRing,
              )}
            >
              {item.kind === "chat" ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-flex size-9 flex-none items-center justify-center rounded-full font-heading text-[13px] font-bold",
                    item.admin ? "bg-navy text-white" : "bg-avatar-bg text-glory",
                  )}
                >
                  {item.initials}
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className="inline-flex size-9 flex-none items-center justify-center rounded-full bg-gold-tint text-gold-text"
                >
                  <UiIcon name="bell" size={17} />
                </span>
              )}
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <b className="text-sm text-navy">
                    {item.kind === "chat" ? item.author : item.source}
                  </b>
                  {item.kind === "chat" ? (
                    <span className="text-[13px] font-semibold text-glory">{item.channelName}</span>
                  ) : (
                    <span className="rounded-shell-btn bg-gold-tint px-1.5 py-0.5 text-[11px] font-bold text-gold-text">
                      {labels.notification}
                    </span>
                  )}
                </span>
                <span
                  className={cn("text-sm leading-[1.45]", unread ? "font-medium" : "font-normal")}
                >
                  {item.text}
                </span>
              </span>
              <span className="flex flex-none flex-col items-end gap-2.5">
                <span className="inline-flex items-center gap-1 text-xs text-shell-muted">
                  <UiIcon name="clock" size={13} />
                  {item.time}
                </span>
                {unread ? (
                  <span className="size-2 rounded-full bg-gold">
                    <span className="sr-only">{labels.unread}</span>
                  </span>
                ) : null}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
