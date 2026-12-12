/**
 * Indicatifs proposés pour la connexion par SMS, dans l'ordre d'affichage.
 * Le nom du pays vient des messages (`authFlow.countries.<iso>`).
 * `length` = nombre de chiffres après l'indicatif, `example` = placeholder.
 * En production, la validation finale peut s'appuyer sur libphonenumber-js (min).
 */
export interface Country {
  iso: string;
  dial: string;
  length: readonly [min: number, max: number];
  example: string;
}

export const countries = [
  { iso: "CD", dial: "243", length: [9, 9], example: "812345678" },
  { iso: "CG", dial: "242", length: [9, 9], example: "061234567" },
  { iso: "AO", dial: "244", length: [9, 9], example: "923123456" },
  { iso: "ZM", dial: "260", length: [9, 9], example: "955123456" },
  { iso: "RW", dial: "250", length: [9, 9], example: "781234567" },
  { iso: "BI", dial: "257", length: [8, 8], example: "79123456" },
  { iso: "UG", dial: "256", length: [9, 9], example: "712345678" },
  { iso: "ZA", dial: "27", length: [9, 9], example: "821234567" },
  { iso: "BE", dial: "32", length: [8, 9], example: "470123456" },
  { iso: "FR", dial: "33", length: [9, 9], example: "612345678" },
  { iso: "GB", dial: "44", length: [10, 10], example: "7400123456" },
  { iso: "US", dial: "1", length: [10, 10], example: "2025550123" },
] as const satisfies readonly Country[];

export type CountryIso = (typeof countries)[number]["iso"];
export const countryIsos = countries.map((c) => c.iso) as [CountryIso, ...CountryIso[]];
export const defaultCountry: CountryIso = "CD";

export function findCountry(iso: string): Country | undefined {
  return countries.find((c) => c.iso === iso);
}

/** Drapeau (paquet flag-icons, MIT) copié dans public/. */
export function flagSrc(iso: string): string {
  return `/images/flags/${iso.toLowerCase()}.svg`;
}

/** Ne garde que les chiffres, limités au maximum du pays. */
export function cleanNationalNumber(iso: string, raw: string): string {
  return raw.replace(/\D/g, "").slice(0, findCountry(iso)?.length[1] ?? 15);
}

/**
 * Numéro collé : chiffres seulement, sans l'indicatif du pays s'il est écrit
 * (« +243 81 234 5678 » ou « 00243… » → « 812345678 »).
 */
export function pastedNationalNumber(iso: string, raw: string): string {
  const dial = findCountry(iso)?.dial ?? "";
  const text = raw.trim();
  let digits = text.replace(/\D/g, "");
  if (dial && /^(\+|00)/.test(text)) {
    digits = digits.replace(/^00/, "");
    if (digits.startsWith(dial)) digits = digits.slice(dial.length);
  }
  return cleanNationalNumber(iso, digits);
}

export function isValidNationalNumber(iso: string, national: string): boolean {
  const country = findCountry(iso);
  if (!country || !/^\d+$/.test(national)) return false;
  const [min, max] = country.length;
  return national.length >= min && national.length <= max;
}
