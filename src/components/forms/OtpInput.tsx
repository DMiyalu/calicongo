"use client";

import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  digitLabel: (index: number) => string;
  invalid?: boolean;
  describedBy?: string | undefined;
  idPrefix: string;
}

/** Code à 6 chiffres : saisie, collage et retour arrière gérés case par case. */
export function OtpInput({
  value,
  onChange,
  length = 6,
  digitLabel,
  invalid,
  describedBy,
  idPrefix,
}: OtpInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const setDigit = (index: number, digit: string) => {
    const next = digits.slice();
    next[index] = digit;
    onChange(next.join("").slice(0, length));
  };

  const onKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) refs.current[index - 1]?.focus();
    if (e.key === "ArrowLeft" && index > 0) refs.current[index - 1]?.focus();
    if (e.key === "ArrowRight" && index < length - 1) refs.current[index + 1]?.focus();
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    refs.current[Math.min(pasted.length, length - 1)]?.focus();
  };

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-describedby={describedBy}>
      {digits.map((digit, i) => (
        <input
          key={i}
          id={i === 0 ? idPrefix : undefined}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={digit}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          aria-label={digitLabel(i + 1)}
          aria-invalid={invalid || undefined}
          onChange={(e) => {
            const d = e.target.value.replace(/\D/g, "").slice(-1);
            setDigit(i, d);
            if (d && i < length - 1) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => onKeyDown(i, e)}
          onPaste={onPaste}
          className={cn(
            "h-[52px] w-11 rounded-lg border-[1.5px] border-stone bg-white text-center text-[22px] font-semibold text-ink-soft focus-visible:border-glory focus-visible:outline-2 focus-visible:outline-glory/30",
            invalid && "border-danger",
          )}
        />
      ))}
    </div>
  );
}
