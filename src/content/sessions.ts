/** Sessions CALI Classic English 2027 (10 semaines chacune). Dates ISO. */
export interface Session {
  start: string;
  end: string;
}

export const classicSessions2027: Session[] = [
  { start: "2027-01-11", end: "2027-03-19" },
  { start: "2027-04-05", end: "2027-06-12" },
  { start: "2027-06-28", end: "2027-09-18" },
  { start: "2027-07-14", end: "2027-09-11" },
  { start: "2027-09-27", end: "2027-12-11" },
];

/** Vacations CALI Classic : heures de début, du lundi au vendredi, 1 h 50 de cours. */
export const classicSlotHours = [6, 8, 10, 12, 14, 16, 18] as const;

/** Créneaux PowerEnglish : [HORAIRE] à fournir par le client. */
export const powerEnglishSlots = ["monWed", "tueThu", "saturday"] as const;
