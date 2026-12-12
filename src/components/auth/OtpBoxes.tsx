"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export const OTP_LENGTH = 6;

/** Ne garde que les chiffres, 6 au plus. */
export function cleanCode(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, OTP_LENGTH);
}

/**
 * 6 cases qui affichent le code, posées sous UN SEUL champ invisible
 * (`one-time-code`) : le remplissage automatique du SMS (iOS, Android) et le
 * collage fonctionnent comme sur un champ normal.
 */
export function OtpBoxes({
  value,
  onChange,
  label,
  invalid,
  describedBy,
}: {
  value: string;
  onChange: (code: string) => void;
  label: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, OTP_LENGTH - 1);

  return (
    <div className="relative">
      <div aria-hidden className="grid grid-cols-6 gap-2">
        {Array.from({ length: OTP_LENGTH }, (_, i) => {
          const digit = value[i] ?? "";
          const current = focused && i === active;
          return (
            <span
              key={i}
              data-testid="otp-box"
              className={cn(
                "flex h-[60px] items-center justify-center rounded-xl border-[1.5px] border-field bg-white font-heading text-[26px] font-bold text-navy transition-[border-color,box-shadow] duration-200",
                digit && "border-navy bg-mist",
                invalid && "border-error",
                current && "border-glory shadow-focus",
              )}
            >
              {digit}
            </span>
          );
        })}
      </div>
      <input
        id="otp-code"
        data-autofocus
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="one-time-code"
        maxLength={OTP_LENGTH}
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        value={value}
        onChange={(e) => onChange(cleanCode(e.target.value))}
        onPaste={(e) => {
          // Collage d'un code formaté (« 123 456 », « Code : 123456 ») : seuls les chiffres comptent.
          e.preventDefault();
          onChange(cleanCode(e.clipboardData.getData("text")));
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="absolute inset-0 size-full cursor-text border-0 text-base caret-transparent opacity-0"
      />
    </div>
  );
}
