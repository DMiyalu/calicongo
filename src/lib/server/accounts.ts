import type { Role } from "@/lib/roles";

/**
 * Comptes FACTICES en mémoire (perdus au redémarrage du serveur), utilisés
 * seulement par la maquette de src/lib/server/auth-api.ts quand `API_URL` est absent.
 */
/**
 * Un formateur doit être validé par le CALI avant d'accéder à son espace
 * (`en_attente`). Le blocage reste à confirmer avec le client : pour l'instant
 * le statut est seulement enregistré.
 */
export type AccountStatus = "actif" | "en_attente";

/** Profil saisi à l'étape 2 de la création de compte (même forme que POST /auth/register). */
export interface AccountProfile {
  firstName: string;
  lastName: string;
  postName: string | null;
  /** AAAA-MM-JJ */
  birthDate: string;
  commune: string;
}

export interface Account {
  identifier: string;
  role: Role;
  status: AccountStatus;
  profile: AccountProfile;
  createdAt: number;
}

const globalForAccounts = globalThis as { __caliAccounts?: Map<string, Account> };
const accounts = (globalForAccounts.__caliAccounts ??= new Map<string, Account>());

export function findAccount(identifier: string): Account | undefined {
  return accounts.get(identifier);
}

export function createAccount(identifier: string, role: Role, profile: AccountProfile): Account {
  const status: AccountStatus = role === "formateur" ? "en_attente" : "actif";
  const account = { identifier, role, status, profile, createdAt: Date.now() };
  accounts.set(identifier, account);
  return account;
}
