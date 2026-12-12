/** Villes et communes de résidence proposées à l'inscription. */
export const cities = [
  {
    id: "kinshasa",
    name: "Kinshasa",
    communes: [
      "Bandalungwa",
      "Barumbu",
      "Bumbu",
      "Gombe",
      "Kalamu",
      "Kasa-Vubu",
      "Kimbanseke",
      "Kinshasa",
      "Kintambo",
      "Kisenso",
      "Lemba",
      "Limete",
      "Lingwala",
      "Makala",
      "Maluku",
      "Masina",
      "Matete",
      "Mont-Ngafula",
      "Ndjili",
      "Ngaba",
      "Ngaliema",
      "Ngiri-Ngiri",
      "Nsele",
      "Selembao",
    ],
  },
  {
    id: "lubumbashi",
    name: "Lubumbashi",
    communes: ["Annexe", "Kamalondo", "Kampemba", "Katuba", "Kenya", "Lubumbashi", "Rwashi"],
  },
] as const;

export type CityId = (typeof cities)[number]["id"];
export const cityIds = cities.map((c) => c.id) as [CityId, ...CityId[]];

export function communesOf(city: string): readonly string[] {
  return cities.find((c) => c.id === city)?.communes ?? [];
}
