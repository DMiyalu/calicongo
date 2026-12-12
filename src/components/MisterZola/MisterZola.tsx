"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { site } from "@/content/site";
import { getZolaProvider } from "@/lib/zola/providers";
import {
  zolaIntents,
  type ZolaActionId,
  type ZolaIntent,
  type ZolaMessage,
} from "@/lib/zola/types";
import { ArrowRightIcon, CloseIcon } from "../icons";
import { SmartLink } from "../SmartLink";

const actionHref: Record<ZolaActionId, string> = {
  whatsapp: site.whatsapp.href,
  register: "/inscription/cours?programme=levelTest",
  campuses: "/#campus",
  programs: "/#programmes",
};

function Badge({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={`flex flex-none items-center justify-center rounded-full bg-gold font-heading font-extrabold text-white ${className}`}
    >
      MZ
    </span>
  );
}

/**
 * Mister Zola : assistant conversationnel flottant. Réponses scriptées pour
 * l'instant, via un `ZolaProvider` remplaçable (voir src/lib/zola).
 */
export function MisterZola() {
  const t = useTranslations("zola");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ZolaMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const provider = useMemo(
    () =>
      getZolaProvider({
        prog: t("replies.prog"),
        camp: t("replies.camp"),
        test: t("replies.test"),
        human: t("replies.human"),
        fallback: t("replies.fallback"),
      }),
    [t],
  );

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, pending]);

  const close = () => {
    setOpen(false);
    launcherRef.current?.focus();
  };

  const ask = async (text: string, intent?: ZolaIntent) => {
    const message = text.trim();
    if (!message || pending) return;
    const mine: ZolaMessage = { id: `me-${messages.length}`, from: "me", text: message };
    const history = [...messages, mine];
    setMessages(history);
    setDraft("");
    setPending(true);
    try {
      const reply = await provider.reply({
        locale,
        message,
        intent,
        history: history.map(({ from, text: body }) => ({ from, text: body })),
      });
      setMessages((m) => [...m, { id: `bot-${m.length}`, from: "bot", ...reply }]);
    } catch {
      setMessages((m) => [
        ...m,
        { id: `bot-${m.length}`, from: "bot", text: t("error"), action: "whatsapp" },
      ]);
    } finally {
      setPending(false);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void ask(draft);
  };

  const greeting = t.raw("greeting") as string[];

  return (
    <>
      {open && (
        // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Échap ferme la boîte de dialogue (pattern ARIA dialog)
        <div
          role="dialog"
          aria-labelledby={titleId}
          onKeyDown={(e) => e.key === "Escape" && close()}
          className="fixed right-4 bottom-[92px] z-30 flex w-[380px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-[22px] bg-white shadow-zola sm:right-6 sm:bottom-[100px] sm:max-w-[calc(100vw-48px)]"
        >
          <div className="flex items-center gap-3.5 bg-navy px-5 py-[18px] text-white">
            <Badge className="size-[46px] text-xl" />
            <span className="flex-1">
              <b id={titleId} className="block font-heading text-link">
                {t("name")}
              </b>
              <span className="text-caption text-white/70">
                <span aria-hidden className="mr-1.5 inline-block size-2 rounded-full bg-online" />
                {t("status")}
              </span>
            </span>
            <button
              type="button"
              onClick={close}
              aria-label={t("close")}
              className="flex rounded-full p-1.5 text-white"
            >
              <CloseIcon />
            </button>
          </div>

          <div
            ref={listRef}
            aria-live="polite"
            aria-label={t("dialogLabel")}
            className="flex max-h-[min(360px,50svh)] flex-col gap-3 overflow-y-auto bg-mist p-5"
          >
            {[
              ...greeting.map((text, i) => ({ id: `g${i}`, from: "bot" as const, text })),
              ...messages,
            ].map((m) =>
              m.from === "bot" ? (
                <div
                  key={m.id}
                  className="max-w-[86%] self-start rounded-[4px_18px_18px_18px] bg-white px-[15px] py-3 text-small leading-normal text-ink-soft shadow-bubble"
                >
                  {m.text}
                  {"action" in m && m.action && (
                    <SmartLink
                      href={actionHref[m.action]}
                      onClick={() => m.action !== "whatsapp" && setOpen(false)}
                      className="mt-2 flex items-center gap-1.5 font-semibold text-glory underline-offset-4 hover:underline"
                    >
                      {t(`actions.${m.action}`)}
                      <ArrowRightIcon size={14} />
                    </SmartLink>
                  )}
                </div>
              ) : (
                <div
                  key={m.id}
                  className="max-w-[86%] self-end rounded-[18px_4px_18px_18px] bg-glory px-[15px] py-3 text-small leading-normal text-white"
                >
                  {m.text}
                </div>
              ),
            )}
            {pending && (
              <p className="self-start text-caption text-muted" role="status">
                {t("typing")}
              </p>
            )}
            <div className="mt-1 flex flex-wrap gap-2">
              {zolaIntents.map((intent) => (
                <button
                  key={intent}
                  type="button"
                  onClick={() => void ask(t(`chips.${intent}`), intent)}
                  className="rounded-full border-[1.5px] border-glory bg-white px-[13px] py-2 text-caption font-semibold text-glory transition-colors duration-250 hover:bg-glory hover:text-white"
                >
                  {t(`chips.${intent}`)}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={onSubmit}
            className="flex items-center gap-2.5 border-t border-line px-4 py-3.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t("placeholder")}
              aria-label={t("inputLabel")}
              maxLength={500}
              className="min-w-0 flex-1 rounded-full border-[1.5px] border-track px-4 py-[11px] text-base outline-none focus-visible:border-glory"
            />
            <button
              type="submit"
              aria-label={t("send")}
              disabled={pending}
              className="flex size-11 flex-none items-center justify-center rounded-full bg-glory text-white disabled:opacity-60"
            >
              <ArrowRightIcon />
            </button>
          </form>
        </div>
      )}

      <button
        ref={launcherRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        className="fixed right-4 bottom-4 z-31 flex items-center gap-3 rounded-full border border-white/18 bg-navy py-2 pr-2 pl-2 text-white shadow-zola-btn transition-[transform,box-shadow] duration-300 hover:-translate-y-[3px] hover:shadow-zola-btn-hover sm:right-6 sm:bottom-6 sm:pr-5"
      >
        <Badge className="size-11 animate-pulse-gold text-link" />
        <span className="sr-only text-left leading-tight sm:not-sr-only sm:block">
          <b className="block text-small">{t("launcherTitle")}</b>
          <span className="text-xs text-white/70">{t("launcherText")}</span>
        </span>
      </button>
    </>
  );
}
