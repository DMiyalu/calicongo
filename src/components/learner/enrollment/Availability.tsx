import { availability } from "@/lib/enrollment";
import { cn } from "@/lib/utils";

const tones = {
  ok: "bg-availability-ok text-availability-ok-ink",
  few: "bg-availability-few text-availability-few-ink",
  full: "bg-availability-full text-availability-full-ink",
} as const;

/** Pastille de places : verte, orange (≤ 5) ou grise « Complet ». */
export function AvailabilityPill({
  remaining,
  label,
  className,
}: {
  remaining: number;
  /** « 24 places », « Complet », « Inscriptions ouvertes ». */
  label: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex flex-none items-center rounded-shell-btn px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        tones[availability(remaining)],
        className,
      )}
    >
      {label}
    </span>
  );
}
