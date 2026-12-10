/** Convertit une date ISO (AAAA-MM-JJ) en Date stable, quel que soit le fuseau du serveur. */
export function isoToDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`);
}

/** Heure de vacation : « 6 h 00 » en français, « 6:00 AM » en anglais. */
export function formatHour(hour: number, minutes: number, locale: string) {
  if (locale === "fr") return `${hour} h ${String(minutes).padStart(2, "0")}`;
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minutes).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}
