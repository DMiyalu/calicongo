"use client";

import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { focusRing } from "@/components/shell/types";
import { cn } from "@/lib/utils";

/**
 * Liste d'options du parcours (session, campus, créneau, moyen de paiement, opérateur) :
 * `role="radiogroup"` + `role="radio"` / `aria-checked` (Radix), flèches du clavier.
 * Option choisie : style `option-selected`. Option complète : désactivée, à 55 %, avec sa
 * raison dans le libellé (`disabledLabel`).
 */
export function OptionGroup({
  label,
  value,
  onValueChange,
  className,
  children,
}: {
  label: string;
  value: string | null;
  onValueChange: (value: string) => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <RadioGroupPrimitive.Root
      aria-label={label}
      value={value ?? ""}
      onValueChange={onValueChange}
      className={className}
    >
      {children}
    </RadioGroupPrimitive.Root>
  );
}

export function Option({
  value,
  selected,
  disabled = false,
  disabledLabel,
  dot = true,
  className,
  children,
}: {
  value: string;
  selected: boolean;
  disabled?: boolean;
  /** Libellé complet d'une option désactivée (« Campus de Pigeon, complet : non disponible »). */
  disabledLabel?: string;
  /** Rond de radio à gauche (sinon : à droite, géré par l'appelant). */
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <RadioGroupPrimitive.Item
      value={value}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      aria-label={disabled ? disabledLabel : undefined}
      className={cn(
        "flex w-full items-center gap-3 rounded-shell-card border bg-surface text-left transition-[border-color,background-color,box-shadow] duration-200",
        selected
          ? "border-option-selected bg-option-selected-bg shadow-[inset_0_0_0_1px_var(--color-option-selected)]"
          : "border-shell-line",
        disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer hover:border-button-line",
        focusRing,
        className,
      )}
    >
      {dot ? <RadioDot checked={selected} /> : null}
      {children}
    </RadioGroupPrimitive.Item>
  );
}

/** Rond de radio de 18 px (le vrai état est porté par `aria-checked`). */
export function RadioDot({ checked, className }: { checked: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-4.5 flex-none items-center justify-center rounded-full border bg-surface",
        checked ? "border-navy" : "border-status-done",
        className,
      )}
    >
      <span
        className={cn(
          "size-2.25 rounded-full bg-navy transition-transform duration-200",
          checked ? "scale-100" : "scale-0",
        )}
      />
    </span>
  );
}
