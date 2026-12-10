/**
 * Données de l'inscription. Les places restantes sont FACTICES : elles
 * viendront de l'API des classes.
 */
export const registrationPrograms = [
  { id: "classic", price: "[PRIX] USD" },
  { id: "power", price: "100 USD" },
  { id: "levelTest", price: "10 USD" },
] as const;
export type RegistrationProgramId = (typeof registrationPrograms)[number]["id"];

/** Vacations de la session : début à `hour`, 1 h 50 de cours. */
export const registrationSlots = [
  { id: "h6", hour: 6, left: 6 },
  { id: "h12", hour: 12, left: 0 },
  { id: "h16", hour: 16, left: 3 },
  { id: "h18", hour: 18, left: 12 },
] as const;
export type RegistrationSlotId = (typeof registrationSlots)[number]["id"];

export const paymentMethods = [
  { id: "mpesa", kind: "mobile" },
  { id: "orange", kind: "mobile" },
  { id: "airtel", kind: "mobile" },
  { id: "card", kind: "card" },
  { id: "desk", kind: "desk" },
  { id: "share", kind: "share" },
] as const;
export type PaymentMethodId = (typeof paymentMethods)[number]["id"];

/** Référence de démonstration. */
export const demoReference = "CALI-24-08731";
