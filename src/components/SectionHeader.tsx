import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  id?: string;
  title: ReactNode;
  children: ReactNode;
  tone?: "light" | "dark";
  className?: string;
}

/**
 * Règle éditoriale du client : un seul grand titre de contenu par section,
 * suivi d'un texte de description. Pas de surtitre.
 */
export function SectionHeader({
  id,
  title,
  children,
  tone = "light",
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "mb-10 flex flex-wrap items-start justify-between gap-x-20 gap-y-6 md:mb-14",
        className,
      )}
    >
      <h2
        id={id}
        className={cn(
          "flex-[1_1_560px] text-section font-extrabold",
          tone === "light" ? "text-ink" : "text-white",
        )}
      >
        {title}
      </h2>
      <div
        className={cn(
          "flex-[1_1_380px] text-lg leading-[1.6] md:mt-2.5 md:text-xl",
          tone === "light" ? "text-slate" : "text-white/72",
        )}
      >
        {children}
      </div>
    </div>
  );
}
