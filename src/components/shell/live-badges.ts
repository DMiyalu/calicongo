"use client";

import { useSyncExternalStore } from "react";
import type { Counter } from "./types";

/**
 * Valeurs EN DIRECT des badges de la navigation (ex. non-lus des Chats mis à jour par le
 * temps réel). La coque affiche la valeur du serveur tant qu'un module n'a rien publié ;
 * la dernière valeur publiée reste ensuite affichée, même après avoir quitté le module.
 */
const values = new Map<string, Counter>();
const listeners = new Set<() => void>();

export function setLiveBadge(key: string, counter: Counter): void {
  const current = values.get(key);
  if (current && current.count === counter.count && current.label === counter.label) return;
  values.set(key, counter);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Valeur en direct du badge `key`, ou undefined si aucun module ne l'a publiée. */
export function useLiveBadge(key: string): Counter | undefined {
  return useSyncExternalStore(
    subscribe,
    () => values.get(key),
    () => undefined,
  );
}
