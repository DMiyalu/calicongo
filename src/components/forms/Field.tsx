import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Classes communes des champs texte (bordure `stone`, focus `glory`). */
export const inputClass =
  "h-auto rounded-lg border-[1.5px] border-stone bg-white px-3.5 py-[13px] text-base text-ink-soft placeholder:text-dim focus-visible:border-glory focus-visible:ring-glory/20 aria-invalid:border-danger";

interface FieldProps {
  id: string;
  label: ReactNode;
  hint?: ReactNode | undefined;
  error?: string | undefined;
  children: ReactNode;
  className?: string | undefined;
  labelAside?: ReactNode | undefined;
}

/** Libellé, champ et message d'erreur reliés pour les lecteurs d'écran. */
export function Field({ id, label, hint, error, children, className, labelAside }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <span className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
          {hint && <span className="ml-1.5 font-normal text-dim">{hint}</span>}
        </label>
        {labelAside}
      </span>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Préfixe +243 accolé au champ téléphone. */
export function PhonePrefix({ children }: { children: ReactNode }) {
  return (
    <span className="flex overflow-hidden rounded-lg border-[1.5px] border-stone bg-white focus-within:border-glory has-aria-invalid:border-danger">
      <span className="flex items-center bg-paper px-3 font-medium" aria-hidden>
        +243
      </span>
      {children}
    </span>
  );
}
