/** Les 18 écoles partenaires (CALI Partner Schools), en deux bandes. */
export interface PartnerSchool {
  name: string;
  sub: string;
  initials: string;
}

export const schoolsRowA: PartnerSchool[] = [
  { name: "ASCITECH", sub: "Kinshasa", initials: "A" },
  { name: "Collège Bosembo", sub: "Kinshasa", initials: "CB" },
  { name: "Collège Mater Vitae", sub: "Kinshasa", initials: "MV" },
  { name: "Collège REKA", sub: "Kinshasa", initials: "R" },
  { name: "CS Cardinal Monsengwo", sub: "Complexe scolaire", initials: "CM" },
  { name: "CS Mgr Moke", sub: "Complexe scolaire", initials: "MM" },
  { name: "École Saint Luc", sub: "Kinshasa", initials: "SL" },
  { name: "La Source de Vie", sub: "Écoles chrétiennes", initials: "SV" },
  { name: "Kingdom Heritage", sub: "Model School", initials: "KH" },
];

export const schoolsRowB: PartnerSchool[] = [
  { name: "L’Âge d’Or", sub: "Lubumbashi", initials: "AO" },
  { name: "Lycée Liziba", sub: "Kinshasa", initials: "LL" },
  { name: "Lycée Omisalisa", sub: "Lycée technique", initials: "LO" },
  { name: "Marie Reine des Anges", sub: "Kinshasa", initials: "MR" },
  { name: "Saint Augustin", sub: "Kinshasa", initials: "SA" },
  { name: "Saint Joseph de Cuneo", sub: "Kinshasa", initials: "SJ" },
  { name: "Saint Michel", sub: "Kinshasa", initials: "SM" },
  { name: "Saint Noé Mawaggali", sub: "Kinshasa", initials: "SN" },
  { name: "Saint Pie X", sub: "Kinshasa", initials: "PX" },
];
