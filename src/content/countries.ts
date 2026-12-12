/**
 * Indicatifs proposés pour la connexion par SMS. Le nom du pays est affiché
 * dans la langue de l'interface via `Intl.DisplayNames`.
 * `length` = nombre de chiffres après l'indicatif, `trunk` = le 0 national
 * initial est retiré s'il est saisi, `pattern` = règle plus stricte.
 */
export interface Country {
  iso: string;
  dial: string;
  length: readonly [min: number, max: number];
  trunk?: boolean;
  pattern?: RegExp;
  example: string;
}

export const countries = [
  {
    iso: "CD",
    dial: "243",
    length: [9, 9],
    trunk: true,
    pattern: /^[89]\d{8}$/,
    example: "812345678",
  },
  { iso: "CG", dial: "242", length: [9, 9], example: "061234567" },
  { iso: "AO", dial: "244", length: [9, 9], example: "923123456" },
  { iso: "ZM", dial: "260", length: [9, 9], trunk: true, example: "955123456" },
  { iso: "RW", dial: "250", length: [9, 9], trunk: true, example: "720123456" },
  { iso: "BI", dial: "257", length: [8, 8], example: "79561234" },
  { iso: "UG", dial: "256", length: [9, 9], trunk: true, example: "712345678" },
  { iso: "TZ", dial: "255", length: [9, 9], trunk: true, example: "621234567" },
  { iso: "CM", dial: "237", length: [9, 9], example: "671234567" },
  { iso: "ZA", dial: "27", length: [9, 9], trunk: true, example: "711234567" },
  { iso: "BE", dial: "32", length: [8, 9], trunk: true, example: "470123456" },
  { iso: "FR", dial: "33", length: [9, 9], trunk: true, example: "612345678" },
  { iso: "CH", dial: "41", length: [9, 9], trunk: true, example: "781234567" },
  { iso: "GB", dial: "44", length: [10, 10], trunk: true, example: "7400123456" },
  { iso: "US", dial: "1", length: [10, 10], example: "2015550123" },
  { iso: "CA", dial: "1", length: [10, 10], example: "5062345678" },
] as const satisfies readonly Country[];

export type CountryIso = (typeof countries)[number]["iso"];
export const countryIsos = countries.map((c) => c.iso) as [CountryIso, ...CountryIso[]];
export const defaultCountry: CountryIso = "CD";

export function findCountry(iso: string): Country | undefined {
  return countries.find((c) => c.iso === iso);
}

/** Garde uniquement les chiffres et retire le 0 national initial si le pays en a un. */
export function cleanNationalNumber(iso: string, raw: string): string {
  const country = findCountry(iso);
  let digits = raw.replace(/\D/g, "");
  if (country?.trunk) digits = digits.replace(/^0+/, "");
  return digits.slice(0, country?.length[1] ?? 15);
}

export function isValidNationalNumber(iso: string, national: string): boolean {
  const country = findCountry(iso);
  if (!country || !/^\d+$/.test(national)) return false;
  const [min, max] = country.length;
  if (national.length < min || national.length > max) return false;
  return "pattern" in country && country.pattern ? country.pattern.test(national) : true;
}
