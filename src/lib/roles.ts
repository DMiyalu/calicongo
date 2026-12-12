/** Profils myCALI. Fichier neutre : importable côté client comme côté serveur. */
export const roles = ["apprenant", "formateur", "entreprise"] as const;
export type Role = (typeof roles)[number];

/**
 * Espaces connectés (layout et navigation). `tuteur` est un espace distinct, mais la
 * création de compte regroupe encore « Entreprise / tuteur » sous `entreprise` : il n'est
 * donc pas (encore) un rôle de session.
 */
export const spaceRoles = [...roles, "tuteur"] as const;
export type SpaceRole = (typeof spaceRoles)[number];

export function isSpaceRole(value: string): value is SpaceRole {
  return (spaceRoles as readonly string[]).includes(value);
}

/**
 * Profils qui peuvent créer leur compte eux-mêmes. L'API ne crée encore que des comptes
 * apprenant (et parent) : « Formateur » et « Entreprise / tuteur » attendent une décision.
 */
export const signupRoles: readonly Role[] = ["apprenant"];
