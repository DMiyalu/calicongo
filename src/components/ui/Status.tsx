import type { RowStatus } from "@/server/learner/types";
import { cn } from "@/lib/utils";

/**
 * Statuts en couleur pleine (style monday). Le texte est toujours dans l'élément : le
 * statut reste lisible sans la couleur. Texte blanc en 600 et 14 px au minimum (contraste).
 */
export type StatusTone =
  | "active"
  | "paused"
  | "done"
  | "open"
  | "closed"
  | "weekDone"
  | "weekCurrent"
  | "weekUpcoming"
  | "pendingAssignment";

const tones: Record<StatusTone, string> = {
  active: "bg-status-active text-white",
  paused: "bg-status-paused text-white",
  done: "bg-status-done text-status-done-ink",
  open: "bg-status-active text-white",
  closed: "bg-status-closed text-status-done-ink",
  /* Semaines et évaluations de « Mes cours » : Terminée / Publiée, En cours, À venir. */
  weekDone: "bg-status-active text-white",
  weekCurrent: "bg-week-current text-white",
  weekUpcoming: "bg-attendance-upcoming text-status-done-ink",
  /* Inscription payée, en attente d'affectation (module 06). */
  pendingAssignment: "bg-status-pending-assignment text-white",
};

export const enrollmentTone: Record<RowStatus, StatusTone> = {
  pending_assignment: "pendingAssignment",
  en_cours: "active",
  suspendu: "paused",
  acheve: "done",
};

/** Cellule de tableau pleine couleur : En cours / Suspendu / Achevé. */
export function StatusCell({ tone, children }: { tone: StatusTone; children: React.ReactNode }) {
  return (
    <td className={cn("w-32.5 p-0 text-center text-sm font-semibold", tones[tone])}>{children}</td>
  );
}

/** Pastille pleine (rayon 4 px) : statut d'inscription, Ouvertes / Fermées. */
export function StatusPill({
  tone,
  children,
  className,
}: {
  tone: StatusTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex flex-none items-center rounded-shell-btn px-2 py-0.5 text-sm font-semibold whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
