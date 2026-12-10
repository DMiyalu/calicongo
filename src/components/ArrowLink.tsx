import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ArrowRightIcon } from "./icons";
import { SmartLink } from "./SmartLink";

interface ArrowLinkProps {
  /** Sans `href`, rend un <span> piloté par le survol du parent `group/card u-trigger`. */
  href?: string;
  children: ReactNode;
  /** `light` : sur fond sombre (texte blanc, cercle or au survol). */
  variant?: "dark" | "light";
  className?: string;
  textClassName?: string;
}

const circle = {
  link: {
    dark: "bg-muted text-white group-hover/arrow:bg-glory",
    light: "bg-white/16 text-white group-hover/arrow:bg-gold group-hover/arrow:text-navy",
  },
  card: {
    dark: "bg-muted text-white group-hover/card:bg-glory group-focus-visible/card:bg-glory",
    light:
      "bg-white/16 text-white group-hover/card:bg-gold group-hover/card:text-navy group-focus-visible/card:bg-gold group-focus-visible/card:text-navy",
  },
} as const;

const arrow = {
  link: "group-hover/arrow:translate-x-[3px]",
  card: "group-hover/card:translate-x-[3px] group-focus-visible/card:translate-x-[3px]",
} as const;

/**
 * Lien d'action type harvard.edu, utilisé pour tous les liens d'action :
 * flèche dans un cercle de 44px, puis le texte en gras qui se souligne de
 * gauche à droite au survol (0,55 s), cercle en `glory` (ou `gold` sur fond
 * sombre) et flèche qui avance de 3px.
 */
export function ArrowLink({
  href,
  children,
  variant = "dark",
  className,
  textClassName,
}: ArrowLinkProps) {
  const mode = href ? "link" : "card";
  const classes = cn(
    "inline-flex items-center gap-3.5 text-link font-bold",
    mode === "link" && "u-trigger group/arrow",
    variant === "light" ? "text-white" : "text-ink",
    className,
  );
  const content = (
    <>
      <span
        className={cn(
          "inline-flex size-11 flex-none items-center justify-center rounded-full transition-colors duration-350",
          circle[mode][variant],
        )}
      >
        <ArrowRightIcon className={cn("transition-transform duration-350", arrow[mode])} />
      </span>
      <span className={cn("u-grow pb-1", textClassName)}>{children}</span>
    </>
  );

  if (!href) return <span className={classes}>{content}</span>;
  return (
    <SmartLink href={href} className={classes}>
      {content}
    </SmartLink>
  );
}
