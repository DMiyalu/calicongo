import { cn } from "@/lib/utils";
import type { AttendanceState } from "@/server/learner/course-types";

const tones: Record<AttendanceState, string> = {
  present: "bg-attendance-present text-white",
  late: "bg-attendance-late text-white",
  absent: "bg-attendance-absent text-white",
  upcoming: "bg-attendance-upcoming text-attendance-upcoming-ink",
  cancelled: "bg-attendance-upcoming text-attendance-upcoming-ink line-through",
};

/**
 * Carré de 22 px d'une séance : l'initiale du jour reste visible, le jour complet et
 * l'état sont dans l'infobulle et le libellé (l'information ne passe pas par la couleur
 * seule).
 */
export function AttendanceSquare({
  state,
  initial,
  label,
}: {
  state: AttendanceState;
  initial: string;
  label: string;
}) {
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-5.5 flex-none items-center justify-center rounded-shell-btn text-[11px] font-bold",
        tones[state],
      )}
    >
      <span aria-hidden="true">{initial}</span>
    </span>
  );
}

/** Légende : Présent, Retard, Absent, À venir. */
export function AttendanceLegend({
  label,
  items,
}: {
  label: string;
  items: { state: AttendanceState; label: string }[];
}) {
  return (
    <ul
      aria-label={label}
      className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-shell-muted"
    >
      {items.map((item) => (
        <li key={item.state} className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className={cn("size-2.5 rounded-[3px]", tones[item.state])} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
