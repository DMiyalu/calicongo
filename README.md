# CALI — site public et plateforme myCALI

Application Next.js du **Congo American Language Institute** : site vitrine bilingue (FR/EN), pages campus et programmes, inscription en ligne, connexion et espace myCALI.

## Installation

Prérequis : Node 24 (`.nvmrc`), pnpm via corepack, et [gitleaks](https://github.com/gitleaks/gitleaks) (obligatoire pour commiter).

```bash
corepack enable              # active la version de pnpm épinglée dans package.json
brew install gitleaks        # Linux : voir le dépôt gitleaks
pnpm install                 # installe aussi les hooks Git (husky)
cp .env.example .env.local   # facultatif
pnpm dev                     # http://localhost:3000 → redirige vers /fr
```

| Script            | Rôle                                                           |
| ----------------- | -------------------------------------------------------------- |
| `pnpm dev`        | Serveur de développement (Turbopack)                           |
| `pnpm build`      | Build de production                                            |
| `pnpm start`      | Sert le build de production                                    |
| `pnpm lint`       | ESLint, 0 warning toléré (`pnpm lint:fix` pour corriger)       |
| `pnpm typecheck`  | Types des routes Next + `tsc --noEmit`                         |
| `pnpm test`       | Vitest en mode watch (`pnpm test:ci` : une passe + couverture) |
| `pnpm format`     | Prettier (avec tri des classes Tailwind)                       |
| `pnpm audit:deps` | Vulnérabilités hautes/critiques des dépendances de prod        |
| `pnpm check`      | Tout ce que la CI vérifie, dans l'ordre                        |

## Règles qualité et sécurité (bloquantes)

Les contrôles sont exécutés par des hooks Git, puis **rejoués en CI** (`.github/workflows/ci.yml`) : contourner un hook avec `--no-verify` ne sert à rien, la pull request restera rouge.

| Moment       | Contrôles                                                                               |
| ------------ | --------------------------------------------------------------------------------------- |
| `pre-commit` | gitleaks (secrets) → ESLint + Prettier sur les fichiers indexés → typecheck complet     |
| `commit-msg` | [Conventional Commits](https://www.conventionalcommits.org/fr/) via commitlint          |
| `pre-push`   | push direct sur `main` refusé → tests + couverture → `pnpm audit` → build               |
| CI (PR)      | tout ce qui précède + Semgrep, CodeQL, gitleaks sur l'historique, revue des dépendances |

**Messages de commit** : `<type>(<portée>)?: <sujet>`, types `feat`, `fix`, `perf`, `refactor`, `style`, `test`, `docs`, `build`, `ci`, `chore`, `revert`, `security`. Exemple : `feat(inscription): ajoute le récapitulatif de paiement`.

**ESLint** : règles Next + TypeScript typé (`no-explicit-any`, promesses non gérées…), sécurité (`eslint-plugin-security`, `react/no-danger`), accessibilité (`jsx-a11y`). Une exception doit être locale et justifiée : `// eslint-disable-next-line <règle> -- <raison>` (les exceptions inutiles sont elles-mêmes des erreurs).

**Variables d'environnement** : uniquement via `@/env` (`src/env.ts`, validé par Zod). Lire `process.env` ailleurs est une erreur de lint. Ajouter toute nouvelle variable au schéma et à `.env.example`.

**Commit refusé ?** Lire le message : `pnpm lint:fix` et `pnpm format` corrigent la plupart des cas. Pour un faux positif gitleaks, ajuster `.gitleaks.toml` dans une PR revue, jamais en désactivant le hook.

### Variables d'environnement

| Variable                    | Défaut                  | Rôle                                                  |
| --------------------------- | ----------------------- | ----------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`      | `https://calicongo.org` | URL absolue : canonical, sitemap, Open Graph, JSON-LD |
| `NEXT_PUBLIC_ZOLA_PROVIDER` | `scripted`              | `api` pour que Mister Zola interroge `/api/zola`      |

Aucune clé secrète n'est lue côté client. Pour brancher un vrai modèle sur Mister Zola, ajouter la clé côté serveur et compléter `src/app/api/zola/route.ts`.

## Stack

Next.js 16 (App Router, Cache Components, TypeScript strict) · Tailwind CSS 4 · shadcn/ui (Radix) · next-intl · TanStack Query · React Hook Form + Zod · next/font (Plus Jakarta Sans, Inter) · PWA (manifeste + `public/sw.js`). Pas de Framer Motion : les animations sont en CSS et coupées avec `prefers-reduced-motion`.

## Structure

```
messages/fr.json, en.json      tous les textes (aucun texte en dur dans les composants)
public/images/                 brand/ (logos), photos/ (programmes), campus/, reserve/
public/sw.js, icons/           PWA
src/
  proxy.ts                     i18n + garde myCALI (cookie) + 404 des slugs inconnus
  i18n/                        routing (fr par défaut, en), request, navigation
  content/                     données typées : site, campuses, programs, sessions, schools, registration
  app/
    [locale]/layout.tsx        polices, métadonnées, lien d'évitement, providers
    [locale]/(site)/           pages avec header + footer + Mister Zola
      page.tsx                 landing
      campus/[slug]/           5 pages campus
      programmes/, programmes/[slug]/
    [locale]/inscription/      parcours en 4 étapes
    [locale]/connexion/        connexion (SMS ou mot de passe)
    [locale]/(mycali)/         apprenant, formateur, entreprise (protégés)
    [locale]/[...rest]/        404
    api/zola/route.ts          réponses de Mister Zola côté serveur
    sitemap.ts, robots.ts, manifest.ts
  components/                  ArrowLink, UnderlineLink, SiteHeader, Hero, ReferencesGrid,
                               ProgramCarousel/ProgramCard, LevelTestBlock, CampusAccordion,
                               SchoolsMarquee, SiteFooter, MisterZola/, campus/, forms/,
                               inscription/, connexion/, mycali/, ui/ (shadcn)
  lib/                         utils (cn), seo, dates, session, schemas/ (zod), actions/, zola/, mock-api
```

Les composants sont des Server Components par défaut. Seuls les éléments interactifs (header, carrousel, Mister Zola, formulaires, tableau de bord) sont en `"use client"`.

## Design system

Les tokens sont déclarés dans `src/app/globals.css`, bloc `@theme`, et s'utilisent comme classes Tailwind (`bg-navy`, `text-gold`, `text-section`, `shadow-card-hover`…).

- **Couleurs principales** : `navy` #0D132D, `navy-deep`, `navy-soft`, `glory`, `gold`, `gold-light`, `ivory`, `mist`, `ink`, `slate`, `muted`.
- **Couleurs secondaires** (campus, formulaires) : `cream`, `paper`, `sand`, `bronze`, `line`, `stone`, `sky`, `success`, `danger`, `whatsapp`.
- **Typographie** : `font-heading` (Plus Jakarta Sans), `font-sans` (Inter). Tailles fluides : `text-display` (titre du hero), `text-section`, `text-page-title`, `text-title`, `text-card-title`, `text-lead`, `text-link`, `text-small`, `text-caption`…
- **Ombres, rayons, animation** : `shadow-card-hover`, `shadow-header`, `shadow-zola` ; `rounded-card`, `rounded-panel`, `rounded-field` ; courbe `ease-cali` ; animations `rise`, `marquee`, `pulse-gold`.
- **Utilitaires** : `.container-cali` (largeur max 1320 px), `.u-grow` / `.u-trigger` (soulignement animé), `veil-hero`, `veil-card` (voiles sur les photos).

Toute nouvelle taille de texte ajoutée au `@theme` doit aussi être déclarée dans `src/lib/utils.ts` (groupe `font-size`), sinon `cn()` la confond avec une couleur.

## Ajouter un campus

1. `src/content/campuses.ts` : ajouter l'id dans `campusIds`, puis l'objet `Campus` (slug, adresse, téléphone, images, `hasPowerEnglish`, `geo` si connu).
2. `messages/fr.json` et `messages/en.json` : ajouter `campuses.items.<id>` (mêmes clés que les autres campus).
3. Déposer les photos dans `public/images/campus/`.

La page `/[locale]/campus/<slug>`, l'onglet, la carte de la landing, le sitemap et le formulaire d'inscription se mettent à jour automatiquement.

## Ajouter un programme

1. `src/content/programs.ts` : ajouter l'id dans `programIds`, puis l'objet `Program` (slug, image, marque ou logo, `nextDate`, `campusIds`, `registration` s'il est ouvert à l'inscription en ligne).
2. `messages/*.json` : ajouter `programs.items.<id>` (nom, accroche, description, points…).
3. Si le programme s'inscrit en ligne, l'ajouter aussi à `src/content/registration.ts` et au schéma `src/lib/schemas/registration.ts`.

## Connexion et myCALI (maquette fonctionnelle)

L'authentification est **factice** et doit être remplacée par le vrai back-end :

- `src/lib/actions/auth.ts` (server action) pose un cookie httpOnly `cali_session` contenant le rôle.
- `src/proxy.ts` redirige `/apprenant`, `/formateur`, `/entreprise` vers `/connexion?next=…` sans cookie.
- Pour tester : n'importe quel numéro ou e-mail valide, puis un code à 6 chiffres. Un identifiant contenant `000000` affiche l'erreur « compte introuvable ».
- Les données de l'espace apprenant viennent de `src/lib/mock-api.ts` via TanStack Query : remplacer les fonctions de ce fichier par les appels API.

L'inscription garde un brouillon dans `localStorage` à chaque étape. Le paiement est simulé (référence de démonstration).

## Contenus encore à fournir

Les repères `[PRIX]`, `[HORAIRE]`, `[À CONFIRMER]`, `[DATE]`, `[NUMÉRO]`, `[MONTANT]`, `[ENSEIGNANTE]` sont volontairement visibles sur le site. Les retrouver avec :

```bash
grep -rn "\[PRIX\]\|\[HORAIRE\]\|\[À CONFIRMER\]\|\[DATE\]\|\[NUMÉRO\]\|\[MONTANT\]\|\[ENSEIGNANTE\]" messages src/content
```
