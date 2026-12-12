"use client";

import { Bold, Italic, Link2, Loader2, Paperclip, SendHorizontal, Smile, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useId, useRef, useState } from "react";
import {
  ACCEPTED_EXTENSIONS,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENT_MB,
  MAX_ATTACHMENTS_PER_MESSAGE,
  MAX_MESSAGE_LENGTH,
} from "@/config/chat";
import { focusRing } from "@/components/shell/types";
import { formatSize, isAcceptedMime } from "@/lib/chats";
import { cn } from "@/lib/utils";
import type { Attachment } from "@/server/learner/chat-types";
import { EmojiPicker } from "./EmojiPicker";

interface PendingFile {
  key: string;
  name: string;
  size: number;
  attachment: Attachment | null;
}

const tool = cn(
  "inline-flex size-7.5 flex-none items-center justify-center rounded-shell-btn text-shell-muted transition-colors hover:bg-nav-hover hover:text-navy disabled:opacity-40",
  focusRing,
);

/**
 * Zone d'écriture : champ multiligne, gras / italique / lien / pièce jointe / émoji, envoi
 * navy. Entrée envoie, Maj+Entrée va à la ligne. Les fichiers partent tout de suite par la
 * route protégée du canal ; le message ne cite que leurs identifiants.
 */
export function Composer({
  placeholder,
  channelSlug,
  canAttach,
  onSend,
  className,
}: {
  placeholder: string;
  channelSlug: string;
  canAttach: boolean;
  onSend: (draft: { text: string; attachments: Attachment[] }) => void;
  className?: string;
}) {
  const t = useTranslations("chats");
  const locale = useLocale();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<PendingFile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const errorId = useId();

  const uploading = files.some((f) => !f.attachment);
  const ready = files.flatMap((f) => (f.attachment ? [f.attachment] : []));
  const canSend = !uploading && (text.trim() !== "" || ready.length > 0);

  function resize(el: HTMLTextAreaElement) {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }

  function send() {
    if (!canSend) return;
    onSend({ text: text.trim(), attachments: ready });
    setText("");
    setFiles([]);
    setError(null);
    if (area.current) {
      area.current.style.height = "auto";
      area.current.focus();
    }
  }

  /** Entoure la sélection (ou insère un modèle) : **gras**, _italique_, [texte](https://…). */
  function wrap(before: string, after: string, fallback: string) {
    const el = area.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const selected = text.slice(start, end) || fallback;
    const next = `${text.slice(0, start)}${before}${selected}${after}${text.slice(end)}`;
    setText(next.slice(0, MAX_MESSAGE_LENGTH));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
      resize(el);
    });
  }

  function insert(value: string) {
    const el = area.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    setText(`${text.slice(0, start)}${value}${text.slice(end)}`.slice(0, MAX_MESSAGE_LENGTH));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + value.length, start + value.length);
    });
  }

  async function upload(file: File) {
    const key = crypto.randomUUID();
    setFiles((list) => [...list, { key, name: file.name, size: file.size, attachment: null }]);
    const body = new FormData();
    body.append("file", file);
    try {
      const res = await fetch(
        `/${locale}/apprenant/chats/${encodeURIComponent(channelSlug)}/pieces-jointes`,
        { method: "POST", body },
      );
      if (!res.ok) {
        const reason =
          res.status === 413 ? "too_large" : res.status === 415 ? "bad_type" : "failed";
        throw new Error(reason);
      }
      const attachment = (await res.json()) as Attachment;
      setFiles((list) => list.map((f) => (f.key === key ? { ...f, attachment } : f)));
    } catch (e) {
      setFiles((list) => list.filter((f) => f.key !== key));
      const reason = e instanceof Error ? e.message : "failed";
      setError(
        reason === "too_large"
          ? t("attachTooLarge", { max: MAX_ATTACHMENT_MB })
          : reason === "bad_type"
            ? t("attachType")
            : t("attachFailed"),
      );
    }
  }

  function pick(list: FileList | null) {
    setError(null);
    for (const [i, file] of [...(list ?? [])].entries()) {
      if (files.length + i >= MAX_ATTACHMENTS_PER_MESSAGE) {
        setError(t("attachTooMany", { max: MAX_ATTACHMENTS_PER_MESSAGE }));
        break;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        setError(t("attachTooLarge", { max: MAX_ATTACHMENT_MB }));
        continue;
      }
      if (!isAcceptedMime(file.type)) {
        setError(t("attachType"));
        continue;
      }
      void upload(file);
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  return (
    <div className={className}>
      <div className="rounded-shell-card border border-shell-line bg-surface transition-colors focus-within:border-glory">
        <textarea
          ref={area}
          rows={1}
          value={text}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder={placeholder}
          aria-label={placeholder}
          aria-describedby={error ? errorId : undefined}
          onChange={(e) => {
            setText(e.target.value);
            resize(e.target);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
          className="block max-h-42 min-h-11 w-full resize-none bg-transparent px-3.5 pt-2.75 pb-1 text-sm leading-[1.5] text-shell-ink outline-none placeholder:text-placeholder"
        />
        {files.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5 px-2.5 pb-1">
            {files.map((f) => (
              <li
                key={f.key}
                className="flex max-w-60 items-center gap-1.5 rounded-shell-item border border-shell-line bg-row-hover py-1 pr-1 pl-2 text-xs"
              >
                {f.attachment ? (
                  <Paperclip aria-hidden="true" size={12} className="flex-none text-shell-muted" />
                ) : (
                  <Loader2
                    aria-label={t("uploading")}
                    size={12}
                    className="flex-none animate-spin text-shell-muted"
                  />
                )}
                <span className="truncate font-medium text-navy">{f.name}</span>
                <span className="flex-none text-shell-muted">{formatSize(f.size, locale)}</span>
                <button
                  type="button"
                  aria-label={t("removeAttachment", { name: f.name })}
                  onClick={() => setFiles((list) => list.filter((x) => x.key !== f.key))}
                  className={cn(
                    "inline-flex size-5 items-center justify-center rounded-shell-btn hover:bg-nav-hover",
                    focusRing,
                  )}
                >
                  <X aria-hidden="true" size={12} />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex items-center gap-0.5 px-2 pb-2">
          <button
            type="button"
            aria-label={t("format.bold")}
            title={t("format.bold")}
            onClick={() => wrap("**", "**", t("format.bold").toLowerCase())}
            className={cn(tool, "max-lg:hidden")}
          >
            <Bold aria-hidden="true" size={15} strokeWidth={2} />
          </button>
          <button
            type="button"
            aria-label={t("format.italic")}
            title={t("format.italic")}
            onClick={() => wrap("_", "_", t("format.italic").toLowerCase())}
            className={cn(tool, "max-lg:hidden")}
          >
            <Italic aria-hidden="true" size={15} strokeWidth={2} />
          </button>
          <button
            type="button"
            aria-label={t("format.link")}
            title={t("format.link")}
            onClick={() => wrap("[", "](https://)", t("format.linkText"))}
            className={cn(tool, "max-lg:hidden")}
          >
            <Link2 aria-hidden="true" size={15} strokeWidth={1.8} />
          </button>
          {canAttach ? (
            <>
              <button
                type="button"
                aria-label={t("attach")}
                title={t("attach")}
                onClick={() => fileInput.current?.click()}
                disabled={files.length >= MAX_ATTACHMENTS_PER_MESSAGE}
                className={tool}
              >
                <Paperclip aria-hidden="true" size={15} strokeWidth={1.8} />
              </button>
              <input
                ref={fileInput}
                type="file"
                multiple
                accept={ACCEPTED_EXTENSIONS}
                tabIndex={-1}
                aria-hidden="true"
                className="hidden"
                onChange={(e) => pick(e.target.files)}
              />
            </>
          ) : null}
          <EmojiPicker
            label={t("format.emoji")}
            onPick={insert}
            align="start"
            triggerClassName={tool}
          >
            <Smile aria-hidden="true" size={15} strokeWidth={1.8} />
          </EmojiPicker>
          <button
            type="button"
            onClick={send}
            disabled={!canSend}
            aria-label={t("send")}
            title={t("send")}
            className={cn(
              "ml-auto inline-flex h-7.5 w-8.5 items-center justify-center rounded-shell-btn bg-navy text-white transition-colors hover:bg-glory disabled:bg-disabled",
              focusRing,
            )}
          >
            <SendHorizontal aria-hidden="true" size={15} strokeWidth={1.8} />
          </button>
        </div>
      </div>
      {error ? (
        <p id={errorId} role="alert" className="pt-1.5 text-xs text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
