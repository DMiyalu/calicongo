import { ChevronDown } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { errorClass, fieldClass, primaryButtonClass } from "./authStyles";

/** Bouton principal avec la flèche qui avance au survol (pas quand il est désactivé). */
export function PrimaryButton({ children, className, ...props }: ComponentProps<"button">) {
  return (
    <button className={cn(primaryButtonClass, className)} {...props}>
      {children}
      <ArrowRightIcon
        aria-hidden
        className="transition-transform duration-350 group-hover/btn:translate-x-[3px] group-disabled/btn:translate-x-0"
      />
    </button>
  );
}

/** Flèche « retour » des liens « Retour au site » et « Modifier… ». */
export function BackArrow({ className }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="M20 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

/** Liste déroulante native, chevron personnalisé à 16px de la bordure. */
export function AuthSelect({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <span className="relative block min-w-0">
      <select
        className={cn(fieldClass, "cursor-pointer appearance-none pr-10", className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted"
      />
    </span>
  );
}

/** Message d'erreur annoncé aux lecteurs d'écran. */
export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className={errorClass}>
      {children}
    </p>
  );
}

/** Bandeau d'erreur renvoyée par le serveur (code faux, trop d'essais…). */
export function FormError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-error">
      {children}
    </p>
  );
}
