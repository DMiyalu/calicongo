"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ArrowLeftIcon, ArrowRightIcon } from "./icons";

interface ProgramCarouselProps {
  /** Cartes rendues côté serveur (ProgramCard). */
  children: ReactNode;
  /** Contenu à gauche des contrôles (ex. « Voir tous les programmes »). */
  aside?: ReactNode;
  labels: { region: string; roledescription: string; prev: string; next: string; slide: string[] };
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Carrousel : 3 cartes visibles sur ordinateur, 2 sur tablette, 85 % sur mobile.
 * Défilement natif (tactile, molette, clavier) avec scroll-snap ; les boutons
 * avancent d'une carte. Barre de progression et compteur « 03 / 05 ».
 */
export function ProgramCarousel({ children, aside, labels }: ProgramCarouselProps) {
  const trackRef = useRef<HTMLUListElement>(null);
  const items = Children.toArray(children);
  const count = items.length;
  const [view, setView] = useState({ index: 0, perView: Math.min(3, count) });

  const measure = useCallback(() => {
    const el = trackRef.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const step = first.offsetWidth + gap;
    const perView = Math.max(1, Math.min(count, Math.round((el.clientWidth + gap) / step)));
    const maxIndex = Math.max(0, count - perView);
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    const index = atEnd ? maxIndex : Math.min(maxIndex, Math.round(el.scrollLeft / step));
    setView((v) => (v.index === index && v.perView === perView ? v : { index, perView }));
  }, [count]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    const observer = new ResizeObserver(onScroll);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [measure]);

  const go = (direction: -1 | 1) => {
    const el = trackRef.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const target = Math.max(0, Math.min(count - view.perView, view.index + direction));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: target * (first.offsetWidth + gap), behavior: reduce ? "auto" : "smooth" });
  };

  const maxIndex = Math.max(0, count - view.perView);
  const shown = Math.min(count, view.index + view.perView);

  return (
    <div role="region" aria-roledescription={labels.roledescription} aria-label={labels.region}>
      <ul
        ref={trackRef}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- zone défilante : doit être focusable au clavier (WCAG 2.1.1, règle axe scrollable-region-focusable)
        tabIndex={0}
        aria-label={labels.region}
        className="-mx-1 -mt-2 no-scrollbar flex snap-x snap-mandatory scroll-px-1 gap-5 overflow-x-auto overscroll-x-contain px-1 pt-2 pb-7 md:gap-7"
      >
        {items.map((child, i) => (
          <li
            key={i}
            aria-label={labels.slide[i]}
            className="min-w-0 shrink-0 basis-[85%] snap-start md:basis-[calc((100%-28px)/2)] lg:basis-[calc((100%-56px)/3)]"
          >
            {child}
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-6">
        {aside}
        <div className="flex items-center gap-[18px]">
          <span
            aria-hidden
            className="hidden h-[3px] w-[180px] overflow-hidden rounded-[3px] bg-track sm:block"
          >
            <span
              className="block h-full bg-glory transition-[width] duration-600"
              style={{ width: `${Math.round((shown / count) * 100)}%` }}
            />
          </span>
          <span className="min-w-[52px] text-sm font-semibold text-muted">
            {pad(shown)} / {pad(count)}
          </span>
          {(
            [
              [-1, labels.prev, view.index === 0, <ArrowLeftIcon key="l" />],
              [1, labels.next, view.index >= maxIndex, <ArrowRightIcon key="r" size={20} />],
            ] as const
          ).map(([dir, label, disabled, icon]) => (
            <button
              key={dir}
              type="button"
              onClick={() => go(dir)}
              aria-label={label}
              aria-disabled={disabled}
              className={cn(
                "flex size-[52px] items-center justify-center rounded-full border-[1.5px] border-line-strong text-ink transition-[background-color,border-color,color,opacity] duration-300 hover:border-navy hover:bg-navy hover:text-white",
                disabled && "opacity-35",
              )}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
