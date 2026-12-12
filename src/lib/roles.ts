/** Profils myCALI. Fichier neutre : importable côté client comme côté serveur. */
export const roles = ["apprenant", "formateur", "entreprise"] as const;
export type Role = (typeof roles)[number];
