import { isProduction } from "@/env";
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
 * Compte utilisé à la connexion. En développement, un identifiant inconnu
 * entre comme apprenant de démonstration ; en production, il n'existe pas.
 */
export function accountForLogin(
  identifier: string,
): Pick<Account, "identifier" | "role"> | undefined {
  const account = findAccount(identifier);
  if (account) return account;
  if (!isProduction) return { identifier, role: "apprenant" };
  return undefined;
}

export function createAccount(identifier: string, role: Role, profile: ProfileValues): Account {
  const status: AccountStatus = role === "formateur" ? "en_attente" : "actif";
  const account = { identifier, role, status, profile, createdAt: Date.now() };
  accounts.set(identifier, account);
  return account;
}
