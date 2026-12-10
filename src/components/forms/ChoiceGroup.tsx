"use client";

import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Groupe de choix accessible (Radix RadioGroup : flèches du clavier, aria-checked). */
export function ChoiceGroup({
  className,
  ...props
}: ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return <RadioGroupPrimitive.Root className={cn("grid gap-3", className)} {...props} />;
}

/** Choix en forme de carte (programme, vacation, moyen de paiement, rôle). */
export function ChoiceCard({
  className,
  ...props
}: ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      className={cn(
        "rounded-xl border-2 border-stone-line bg-white p-4 text-left text-ink-soft transition-colors duration-200 hover:border-navy/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glory disabled:cursor-not-allowed disabled:border-stone-line disabled:bg-paper disabled:text-dim data-[state=checked]:border-navy data-[state=checked]:bg-select",
        className,
      )}
      {...props}
    />
  );
}

/** Choix en forme de pastille (campus). */
export function ChoicePill({
  className,
  ...props
}: ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      className={cn(
        "rounded-full border-[1.5px] border-stone bg-white px-4 py-2.5 text-sm font-semibold text-navy transition-colors duration-200 hover:border-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glory data-[state=checked]:border-navy data-[state=checked]:bg-navy data-[state=checked]:text-white",
        className,
      )}
      {...props}
    />
  );
}
