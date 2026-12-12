import type { Role } from "@/lib/roles";
import type { ProfileValues } from "@/lib/schemas/signup";

/**
 * Comptes FACTICES en mémoire (perdus au redémarrage du serveur).
 * À remplacer par l'API des comptes.
 */
/**
 * Un formateur doit être validé par le CALI avant d'accéder à son espace
 * (`en_attente`). Le blocage reste à confirmer avec le client : pour l'instant
 * le statut est seulement enregistré.
 */
export type AccountStatus = "actif" | "en_attente";

export interface Account {
  identifier: string;
  role: Role;
  status: AccountStatus;
  profile: ProfileValues;
  createdAt: number;
}

const globalForAccounts = globalThis as { __caliAccounts?: Map<string, Account> };
const accounts = (globalForAccounts.__caliAccounts ??= new Map<string, Account>());

export function findAccount(identifier: string): Account | undefined {
  return accounts.get(identifier);
}

/**
 * Compte utilisé à la connexion. MODE MAQUETTE : un identifiant inconnu entre
 * comme apprenant de démonstration. À brancher : l'API répondra « aucun compte
 * avec ce numéro » et l'interface proposera de créer un compte.
 */
export function accountForLogin(identifier: string): Pick<Account, "identifier" | "role"> {
  return findAccount(identifier) ?? { identifier, role: "apprenant" };
}

export function createAccount(identifier: string, role: Role, profile: ProfileValues): Account {
  const status: AccountStatus = role === "formateur" ? "en_attente" : "actif";
  const account = { identifier, role, status, profile, createdAt: Date.now() };
  accounts.set(identifier, account);
  return account;
}
