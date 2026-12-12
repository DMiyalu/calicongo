/**
 * Limitation de débit en mémoire (fenêtre glissante). Suffit pour un seul
 * serveur ; avec plusieurs instances, passer à un stockage partagé (Redis…).
 */
const globalForLimits = globalThis as { __caliLimits?: Map<string, number[]> };
const hits = (globalForLimits.__caliLimits ??= new Map<string, number[]>());

export interface Limit {
  max: number;
  windowMs: number;
}

/** Enregistre une tentative ; `retryAfter` en secondes si la limite est dépassée. */
export function hit(key: string, { max, windowMs }: Limit): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return { ok: false, retryAfter: Math.ceil(((recent[0] ?? now) + windowMs - now) / 1000) };
  }
  recent.push(now);
  hits.set(key, recent);
  return { ok: true, retryAfter: 0 };
}

/** Vérifie plusieurs limites d'un coup ; s'arrête à la première dépassée. */
export function hitAll(entries: [key: string, limit: Limit][]) {
  for (const [key, limit] of entries) {
    const result = hit(key, limit);
    if (!result.ok) return result;
  }
  return { ok: true, retryAfter: 0 };
}
