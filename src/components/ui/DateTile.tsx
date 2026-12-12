/** Tuile de date navy (64 × 68 px) : jour abrégé en or, numéro, mois. */
export function DateTile({ weekday, day, month }: { weekday: string; day: string; month: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-17 w-16 flex-none flex-col items-center justify-center rounded-shell-item bg-navy leading-[1.1] text-white"
    >
      <span className="text-[11px] font-bold text-gold-light">{weekday}</span>
      <b className="font-heading text-[26px]">{day}</b>
      <span className="text-[11px] font-semibold">{month}</span>
    </span>
  );
}
