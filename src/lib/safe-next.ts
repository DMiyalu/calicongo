/**
 * Chemin de retour après connexion, limité à l'espace du rôle choisi.
 * Toute autre valeur (URL absolue, //hôte, autre espace, autre locale)
 * renvoie l'accueil de l'espace : pas de redirection ouverte possible.
 * Retourne un chemin SANS préfixe de locale (ajouté par next-intl).
 */
export function safeNextPath(next: string, locale: string, role: string): string {
  const fallback = `/${role}`;
  const base = `/${locale}/${role}`;
  const inSpace = next === base || next.startsWith(`${base}/`) || next.startsWith(`${base}?`);
  if (!inSpace || /[\\\s]/.test(next) || next.includes("//")) return fallback;
  return next.slice(locale.length + 1);
}
