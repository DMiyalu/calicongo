import { randomUUID } from "node:crypto";

/**
 * Comptes FACTICES en mémoire (perdus au redémarrage du serveur), utilisés
 * seulement par la maquette de src/lib/server/auth-api.ts quand `API_URL` est absent.
 * Même forme que les réponses de l'API (GET /me) : voir docs/api/auth.md.
 */

export interface MockStudent {
  id: string;
  studentNo: string;
  firstName: string;
  lastName: string;
  postName: string | null;
  birthDate: string | null;
  sex: string | null;
  profession: string | null;
  city: string | null;
  commune: string | null;
}

export interface MockAccount {
  id: string;
  /** Identifiant CALI, ex. `CE26-00042`. */
  identifier: string;
  phone: string | null;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  createdAt: string;
  student: MockStudent | null;
}

interface Store {
  byIdentifier: Map<string, MockAccount>;
  byContact: Map<string, MockAccount>;
  next: number;
}

const globalForAccounts = globalThis as { __caliMockAccounts?: Store };
const store = (globalForAccounts.__caliMockAccounts ??= {
  byIdentifier: new Map(),
  byContact: new Map(),
  next: 42,
});

/** Contact : `+243812345678` ou e-mail en minuscules. */
export function findAccountByContact(contact: string): MockAccount | undefined {
  return store.byContact.get(contact);
}

export function findAccount(identifier: string): MockAccount | undefined {
  return store.byIdentifier.get(identifier);
}

/** Nouveau compte apprenant, avec un identifiant CALI de l'année en cours. */
export function createAccount(
  contact: string | null,
  firstName: string | null,
  lastName: string | null,
): MockAccount {
  const year = String(new Date().getUTCFullYear()).slice(-2);
  const identifier = `CE${year}-${String(store.next++).padStart(5, "0")}`;
  return saveAccount(identifier, contact, firstName, lastName);
}

/** Compte de la maquette sous un identifiant donné (connexion d'un identifiant inconnu). */
export function saveAccount(
  identifier: string,
  contact: string | null,
  firstName: string | null,
  lastName: string | null,
): MockAccount {
  const account: MockAccount = {
    id: randomUUID(),
    identifier,
    phone: contact?.startsWith("+") ? contact : null,
    email: contact && !contact.startsWith("+") ? contact : null,
    firstName,
    lastName,
    createdAt: new Date().toISOString(),
    student: {
      id: randomUUID(),
      studentNo: identifier,
      firstName: firstName ?? "",
      lastName: lastName ?? "",
      postName: null,
      birthDate: null,
      sex: null,
      profession: null,
      city: null,
      commune: null,
    },
  };
  store.byIdentifier.set(identifier, account);
  if (contact) store.byContact.set(contact, account);
  return account;
}
