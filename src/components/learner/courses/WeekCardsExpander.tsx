"use client";

import { useRef, useState } from "react";
import { buttonOutline } from "@/components/ui/shell-styles";
import { cn } from "@/lib/utils";

/**
 * Cartes des semaines (mobile) : les premières, puis un bouton « Voir les semaines 7 à
 * 10 » qui déplie le reste. Le focus passe à la première semaine dépliée.
 */
export function WeekCardsExpander({
  first,
  rest,
  moreLabel,
}: {
  first: React.ReactNode;
  rest: React.ReactNode;
  moreLabel: string | null;
}) {
  const [open, setOpen] = useState(false);
  const restRef = useRef<HTMLUListElement>(null);
  const listClass = "flex flex-col gap-2.5";

  return (
    <div className="flex flex-col gap-2.5">
      <ul className={listClass}>{first}</ul>
      {moreLabel ? (
        <>
          <ul
            id="weeks-more"
            ref={restRef}
            tabIndex={-1}
            hidden={!open}
            className={cn(listClass, "outline-none")}
          >
            {rest}
          </ul>
          {open ? null : (
            <button
              type="button"
              aria-expanded={open}
              aria-controls="weeks-more"
              onClick={() => {
                setOpen(true);
                requestAnimationFrame(() => restRef.current?.focus());
              }}
              className={cn(buttonOutline, "w-full")}
            >
              {moreLabel}
            </button>
          )}
        </>
      ) : null}
    </div>
  );
}
