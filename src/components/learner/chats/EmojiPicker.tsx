"use client";

import { Popover } from "radix-ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { REACTIONS } from "@/config/chat";
import { focusRing } from "@/components/shell/types";
import { cn } from "@/lib/utils";

/** Clé de traduction de chaque réaction (chats.reaction.*). */
export const REACTION_KEYS: Record<
  string,
  "like" | "love" | "laugh" | "celebrate" | "thanks" | "seen"
> = {
  "👍": "like",
  "❤️": "love",
  "😂": "laugh",
  "🎉": "celebrate",
  "🙏": "thanks",
  "👀": "seen",
};

/**
 * Petit choix d'émojis (réactions ou insertion dans la zone d'écriture). Sans
 * dépendance : les six réactions de src/config/chat.ts.
 */
export function EmojiPicker({
  label,
  onPick,
  children,
  triggerClassName,
  align = "end",
}: {
  label: string;
  onPick: (emoji: string) => void;
  children: React.ReactNode;
  triggerClassName: string;
  align?: "start" | "end";
}) {
  const t = useTranslations("chats.reaction");
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger aria-label={label} title={label} className={cn(triggerClassName, focusRing)}>
        {children}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align={align}
          sideOffset={6}
          className="z-70 flex gap-0.5 rounded-shell-card border border-shell-line bg-surface p-1 shadow-menu"
        >
          {REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              aria-label={t(REACTION_KEYS[emoji] ?? "like")}
              title={t(REACTION_KEYS[emoji] ?? "like")}
              onClick={() => {
                onPick(emoji);
                setOpen(false);
              }}
              className={cn(
                "inline-flex size-8 items-center justify-center rounded-shell-item text-lg hover:bg-nav-hover",
                focusRing,
              )}
            >
              {emoji}
            </button>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
