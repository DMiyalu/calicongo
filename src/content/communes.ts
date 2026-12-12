/** Communes de résidence proposées à la création de compte, groupées par ville. */
export const OTHER_CITY = "autre";

export const communeGroups = [
  {
    id: "kinshasa",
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
    communes: ["Annexe", "Kamalondo", "Kampemba", "Katuba", "Kenya", "Lubumbashi", "Rwashi"],
  },
] as const;

/** Toutes les valeurs acceptées par le champ commune. */
export const communeValues: readonly string[] = [
  ...communeGroups.flatMap((g) => g.communes),
  OTHER_CITY,
];
