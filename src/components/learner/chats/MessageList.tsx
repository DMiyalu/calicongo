"use client";

import { ArrowDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PAGE_SIZE, VIRTUALIZE_ABOVE } from "@/config/chat";
import { focusRing } from "@/components/shell/types";
import type { UiMessage } from "@/lib/chat-state";
import { buildTimeline, dayKind, dayToDate } from "@/lib/chats";
import { formatLongDay } from "@/lib/learner-home";
import { cn } from "@/lib/utils";
import { MessageItem, type MessageActions } from "./MessageItem";

/** Distance au bas (px) en deçà de laquelle on considère le bas visible. */
const BOTTOM_SLACK = 48;
/** Distance au haut (px) à partir de laquelle on charge les messages plus anciens. */
const TOP_SLACK = 160;

/** Surlignage bref d'un message visé (lien #m-…, épinglé). */
export function flash(element: Element) {
  element.animate(
    [{ backgroundColor: "var(--color-gold-tint)" }, { backgroundColor: "transparent" }],
    { duration: 2200, easing: "ease-out" },
  );
}

/** Séparateur de jour : « Lundi 7 décembre », « Hier », « Aujourd'hui ». */
export function DaySeparator({
  day,
  now,
  timeZone,
}: {
  day: string;
  now: string;
  timeZone: string;
}) {
  const t = useTranslations("chats");
  const locale = useLocale();
  const kind = dayKind(day, new Date(now), timeZone);
  const label = kind === "date" ? formatLongDay(dayToDate(day), locale, "UTC") : t(kind);
  return (
    <div className="flex items-center gap-3 px-5 py-2.5">
      <span aria-hidden="true" className="h-px flex-1 bg-shell-line" />
      <h3 className="rounded-full border border-shell-line px-2.5 py-0.75 text-xs font-semibold text-shell-muted">
        {label}
      </h3>
      <span aria-hidden="true" className="h-px flex-1 bg-shell-line" />
    </div>
  );
}

/** Ligne « Nouveaux messages » : trait or, texte or foncé à droite. */
export function NewMessagesLine() {
  const t = useTranslations("chats");
  return (
    <div id="nouveaux-messages" className="flex items-center gap-2.5 px-5 py-1.5">
      <span aria-hidden="true" className="h-px flex-1 bg-new-messages-line" />
      <span className="text-[11px] font-bold text-new-messages-ink">{t("newMessages")}</span>
    </div>
  );
}

/**
 * Messages du canal, en `role="log"` : séparateurs de jour, « Nouveaux messages »,
 * regroupement par auteur. Défilement :
 * - au départ, sur le message visé (#m-…), sinon sur la ligne « Nouveaux messages »,
 *   sinon en bas ;
 * - en remontant, chargement des messages plus anciens sans saut de position ;
 * - à l'arrivée d'un message, défilement en bas seulement si l'on y est déjà, sinon
 *   pastille « Nouveaux messages ↓ » ;
 * - au-delà de VIRTUALIZE_ABOVE messages, seule une fenêtre (les plus récents) est rendue ;
 *   elle s'élargit en remontant.
 */
export function MessageList({
  messages,
  hasMore,
  loadingOlder,
  onLoadOlder,
  timeZone,
  now,
  newLineBefore,
  channelName,
  actions,
  onBottomChange,
  emptyLabel,
}: {
  messages: UiMessage[];
  hasMore: boolean;
  loadingOlder: boolean;
  onLoadOlder: () => void;
  timeZone: string;
  now: string;
  newLineBefore: string | null;
  channelName: string;
  actions: MessageActions;
  onBottomChange: (atBottom: boolean) => void;
  /** Texte à la place des messages (recherche sans résultat). */
  emptyLabel?: string | null;
}) {
  const t = useTranslations("chats");
  const scroller = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const anchor = useRef<{ height: number; top: number } | null>(null);
  const [pill, setPill] = useState(false);
  const [windowFirstId, setWindowFirstId] = useState<string | null>(() =>
    messages.length > VIRTUALIZE_ABOVE
      ? (messages[messages.length - VIRTUALIZE_ABOVE]?.id ?? null)
      : null,
  );

  const found = windowFirstId ? messages.findIndex((m) => m.id === windowFirstId) : 0;
  const start = Math.max(0, found);
  const visible = start > 0 ? messages.slice(start) : messages;
  const rows = buildTimeline(visible, { timeZone, newLineBefore });
  const firstId = visible[0]?.id;
  const last = messages.at(-1);
  const lastId = last?.id;

  function measureBottom(el: HTMLDivElement, force = false) {
    const value = el.scrollHeight - el.scrollTop - el.clientHeight < BOTTOM_SLACK;
    if (force || value !== atBottom.current) {
      atBottom.current = value;
      onBottomChange(value);
    }
    if (value) setPill(false);
  }

  function scrollToBottom(behavior: ScrollBehavior = "auto") {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    setPill(false);
  }

  // Position de départ (une fois) : message visé, « Nouveaux messages », ou le bas.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const hash = window.location.hash.startsWith("#m-") ? window.location.hash.slice(1) : null;
    const target = hash ? document.getElementById(decodeURIComponent(hash)) : null;
    const line = newLineBefore ? document.getElementById("nouveaux-messages") : null;
    if (target) {
      target.scrollIntoView({ block: "center" });
      flash(target);
    } else if (line && line.offsetTop > el.clientHeight / 2) {
      el.scrollTop = line.offsetTop - el.clientHeight / 3;
    } else {
      el.scrollTop = el.scrollHeight;
    }
    measureBottom(el, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois, au montage (la conversation est remontée à chaque canal)
  }, []);

  // Messages plus anciens ajoutés en haut : on garde la position à l'écran.
  useLayoutEffect(() => {
    const el = scroller.current;
    const saved = anchor.current;
    if (!el || !saved) return;
    el.scrollTop = saved.top + (el.scrollHeight - saved.height);
    anchor.current = null;
  }, [firstId]);

  // Nouveau message en bas : on suit si l'on y était (ou si c'est le mien), sinon pastille.
  const previousLast = useRef(lastId);
  useLayoutEffect(() => {
    if (previousLast.current === lastId) return;
    previousLast.current = lastId;
    const el = scroller.current;
    if (!el) return;
    if (atBottom.current || last?.author?.isMe) {
      el.scrollTop = el.scrollHeight;
    } else {
      setPill(true);
    }
    measureBottom(el);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seulement quand le dernier message change
  }, [lastId]);

  function onScroll() {
    const el = scroller.current;
    if (!el) return;
    measureBottom(el);
    // Fenêtre : en bas, on retire du rendu les plus anciens au-delà de VIRTUALIZE_ABOVE.
    if (atBottom.current && messages.length - start > VIRTUALIZE_ABOVE + PAGE_SIZE) {
      setWindowFirstId(messages[messages.length - VIRTUALIZE_ABOVE]?.id ?? null);
      return;
    }
    if (el.scrollTop > TOP_SLACK || anchor.current) return;
    if (start > 0) {
      anchor.current = { height: el.scrollHeight, top: el.scrollTop };
      setWindowFirstId(messages[Math.max(0, start - PAGE_SIZE)]?.id ?? null);
    } else if (hasMore && !loadingOlder) {
      anchor.current = { height: el.scrollHeight, top: el.scrollTop };
      onLoadOlder();
    }
  }

  // Chargement terminé sans nouveau message en haut (échec) : on libère l'ancre pour
  // pouvoir réessayer en remontant. En cas de succès, l'effet ci-dessus l'a déjà consommée.
  useEffect(() => {
    if (!loadingOlder) anchor.current = null;
  }, [loadingOlder]);

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={scroller}
        onScroll={onScroll}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label={`#${channelName}`}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- zone défilante : doit être atteignable au clavier (WCAG 2.1.1)
        tabIndex={0}
        className={cn(
          "h-full overflow-y-auto overscroll-contain",
          focusRing,
          "focus-visible:-outline-offset-2",
        )}
      >
        <div className="flex min-h-full flex-col justify-end pt-3 pb-4">
          {hasMore || start > 0 ? (
            <p className="py-3 text-center text-xs text-shell-muted" aria-hidden={!loadingOlder}>
              {loadingOlder ? t("loadingOlder") : " "}
            </p>
          ) : (
            <p className="px-5 pt-4 pb-2 text-xs text-shell-muted">
              {t("start", { name: channelName })}
            </p>
          )}
          {emptyLabel ? (
            <p className="px-5 py-6 text-center text-sm text-shell-muted">{emptyLabel}</p>
          ) : (
            rows.map((row) =>
              row.kind === "day" ? (
                <DaySeparator key={row.key} day={row.day} now={now} timeZone={timeZone} />
              ) : row.kind === "new" ? (
                <NewMessagesLine key={row.key} />
              ) : (
                <MessageItem
                  key={row.message.clientId ?? row.key}
                  message={row.message}
                  grouped={row.grouped}
                  timeZone={timeZone}
                  actions={actions}
                />
              ),
            )
          )}
        </div>
      </div>
      {pill ? (
        <button
          type="button"
          onClick={() => scrollToBottom("smooth")}
          className={cn(
            "absolute bottom-3 left-1/2 inline-flex h-8 -translate-x-1/2 items-center gap-1.5 rounded-full bg-navy px-3.5 text-xs font-semibold text-white shadow-menu hover:bg-glory",
            focusRing,
          )}
        >
          {t("jumpToNew")}
          <ArrowDown aria-hidden="true" size={14} strokeWidth={2} />
        </button>
      ) : null}
    </div>
  );
}
