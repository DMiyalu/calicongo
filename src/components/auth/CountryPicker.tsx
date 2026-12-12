"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Popover } from "radix-ui";
import { useRef, useState, type KeyboardEvent } from "react";
import { countries, flagSrc, findCountry, type CountryIso } from "@/content/countries";
import { cn } from "@/lib/utils";
import { fieldClass } from "./authStyles";

function Flag({ iso, className }: { iso: string; className?: string }) {
  return (
    <Image
      src={flagSrc(iso)}
      alt=""
      width={26}
      height={20}
      unoptimized
      className={cn("rounded-[3px] object-cover shadow-flag", className)}
    />
  );
}

function Chevron() {
  return (
    <svg
      width="12"
      height="8"
      viewBox="0 0 12 8"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M1 1.5l5 5 5-5" />
    </svg>
  );
}

/**
 * Sélecteur d'indicatif : drapeau, indicatif, chevron. La liste (Radix
 * Popover) se ferme sur Échap et au clic extérieur ; flèches, Début et Fin
 * déplacent le focus d'une option à l'autre.
 */
export function CountryPicker({
  value,
  onChange,
}: {
  value: CountryIso;
  onChange: (iso: CountryIso) => void;
}) {
  const t = useTranslations("authFlow");
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const current = findCountry(value) ?? countries[0];
  const name = t(`countries.${value}`);

  const options = () =>
    Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>("[role=option]") ?? []);

  const onListKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const items = options();
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    const move = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: items.length - 1 }[
      e.key as "ArrowDown"
    ];
    if (move === undefined) return;
    e.preventDefault();
    items[(move + items.length) % items.length]?.focus();
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-haspopup="listbox"
          aria-label={t("country.button", { name, dial: `+${current.dial}` })}
          className={cn(fieldClass, "flex w-auto flex-none items-center gap-2.5 font-semibold")}
        >
          <Flag iso={current.iso} className="h-[19.5px] w-[26px]" />
          <span>+{current.dial}</span>
          <span className="ml-1.5 flex text-muted">
            <Chevron />
          </span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          collisionPadding={16}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            options()
              .find((o) => o.getAttribute("aria-selected") === "true")
              ?.focus();
          }}
          className="z-50 max-h-80 w-[290px] max-w-[calc(100vw-32px)] overflow-y-auto rounded-[14px] border border-line bg-white p-1.5 shadow-menu"
        >
          <ul ref={listRef} role="listbox" aria-label={t("country.list")} onKeyDown={onListKeyDown}>
            {countries.map((c) => {
              const selected = c.iso === value;
              return (
                <li key={c.iso}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(c.iso);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex min-h-11 w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left text-[15px] text-navy transition-colors duration-200 outline-none hover:bg-mist focus-visible:bg-mist focus-visible:outline-2 focus-visible:outline-glory",
                      selected && "bg-mist",
                    )}
                  >
                    <Flag iso={c.iso} className="h-[18px] w-6" />
                    <span className={cn("flex-1", selected ? "font-bold" : "font-medium")}>
                      {t(`countries.${c.iso}`)}
                    </span>
                    <span className="font-semibold text-muted">+{c.dial}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
