"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { focusRing } from "./types";

/** Barre du haut (mobile) : sceau + CALI. Flou et filet quand la page défile. */
export function MobileTopBar({
  brand,
  sealAlt,
  homeLabel,
}: {
  brand: string;
  sealAlt: string;
  homeLabel: string;
}) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => {
      setScrolled(window.scrollY > 4);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
    };
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-16 items-center border-b px-5 transition-[background-color,border-color] duration-300 lg:hidden",
        scrolled
          ? "border-shell-line bg-app-bg/80 backdrop-blur-md"
          : "border-transparent bg-app-bg",
      )}
    >
      <Link
        href="/"
        aria-label={homeLabel}
        className={cn("flex items-center gap-2.5 rounded-full text-navy", focusRing)}
      >
        <Image
          src="/images/brand/sceau-cali.png"
          alt={sealAlt}
          width={40}
          height={40}
          sizes="56px"
          preload
          className="size-10 rounded-full object-contain"
        />
        <b className="font-heading text-[17px] font-bold">{brand}</b>
      </Link>
    </header>
  );
}
