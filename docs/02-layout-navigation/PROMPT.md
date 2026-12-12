# Module 02 · Layout global et navigation des espaces connectés (socle commun), personnalisé pour l'Apprenant

> Prompt pour Claude Code. Le projet Next.js existe déjà (landing, connexion et création de compte par OTP, module 01). Ne touchez pas aux autres pages.

> ## ⭐ Principe fondamental : un seul socle pour tous les profils
>
> - **Ce layout et ce système de navigation s'appliquent à tous les profils** de la plateforme : **Apprenant, Formateur, Entreprise et Tuteur**.
> - Seules **les rubriques visibles ou accessibles changent selon le profil**. La coque (sidebar repliable, carte profil, déconnexion, barre du haut et barre d'onglets mobiles, tokens, icônes, comportements) est **la même pour tous**.
> - La plateforme doit donc mettre en place **dès maintenant ce socle générique**, piloté par une configuration de navigation par profil (§6 bis), et non un layout propre à l'apprenant.
> - **Ce chantier commence la personnalisation par le profil Apprenant** : c'est la seule configuration de navigation complète à livrer ici (§3).

> ## ⚠️ Périmètre de ce chantier : le layout principal et la navigation, rien d'autre
>
> - **À faire** : le socle générique de mise en page des espaces connectés, puis sa configuration Apprenant (sidebar repliable sur ordinateur, barre du haut et barre d'onglets sur mobile), la navigation entre les rubriques, les routes, l'état actif, la protection d'accès et la déconnexion.
> - **Hors périmètre** : le contenu de toutes les pages, et les rubriques des profils Formateur, Entreprise et Tuteur. **La page d'accueil reste entièrement vide** (aucun titre, aucune carte, aucune donnée). Les autres rubriques n'affichent que leur titre. Chaque contenu fera l'objet d'un module dédié, plus tard.
> - N'ajoutez **aucun** composant, contenu, donnée fictive ou appel d'API qui ne serve pas au layout ou à la navigation.

## 0. Comment travailler dans le projet existant

1. Lisez d'abord le projet : configuration Tailwind (tokens), `src/components/`, routes `src/app/[locale]/`, messages `next-intl`, middleware et la redirection posée par le module 01 vers `/apprenant`.
2. **Réutilisez** les tokens, polices et composants existants. Ajoutez au thème les tokens manquants listés au §2 plutôt que de coder les couleurs en dur.
3. À la fin, `npm run build` et le lint doivent passer. Donnez la liste des fichiers créés ou modifiés et les écarts éventuels avec les captures.

## 1. Le dossier `design/`

| Dossier | Contenu |
| --- | --- |
| `design/captures/` | **La référence visuelle.** `ordi-*.jpg` (1440 px) : menu ouvert, rubrique active, menu replié. `mobile-*.jpg` (390 px). |
| `design/maquettes/` | Sources interactives `.dc.html` pour lire les valeurs exactes. HTML dans `<x-dc>`, styles globaux dans `<helmet><style>`, logique dans la classe `Component`. `{{ x }}` = valeur calculée, `<sc-if>` = condition, `<sc-for>` = boucle. Traduisez les styles inline en classes Tailwind. |
| `design/icons/` | Les 7 icônes (navigation + déconnexion), en SVG **au trait** (voir §5). |
| `design/assets/` | `sceau-cali.png` : le sceau circulaire du CALI (logo de la sidebar), à placer dans `public/` s'il n'y est pas déjà. |

| Maquette | Écran |
| --- | --- |
| `EspaceShell.dc.html` | Layout ordinateur (sidebar en carte + zone de page) |
| `EspaceShellMobile.dc.html` | Layout mobile (barre du haut + barre d'onglets flottante) |

Image dans les maquettes : `/_blob/8907179a409d9766421b766c308d5f09` = `sceau-cali.png`. Les maquettes ne contiennent que le layout : l'accueil y est vide et les autres rubriques n'affichent que leur titre.

## 2. Tokens UI utilisés par ce module

| Token | Valeur | Usage |
| --- | --- | --- |
| `app-bg` | `#F2F3F6` | Fond de toute l'application (un seul thème clair) |
| `surface` | `#FFFFFF` | Sidebar, barre d'onglets, cartes |
| `line` | `#E6E8EE` | Bordure de la sidebar et de la barre d'onglets |
| `navy` | `#0D132D` | Texte principal, icône et libellé actifs |
| `glory` | `#0A3161` | Avatar, liens, anneau de focus |
| `gold` | `#B2975E` | **Barre indicatrice de l'élément actif**, badge, point final des titres |
| `gold-tint` | `#F8F6F1` | Fond très léger de l'élément actif et de la carte profil active |
| `hover` | `#F6F7F9` | Survol d'un élément de menu |
| `ink-2` | `#5A6170` | Icône et libellé de menu inactifs |
| `danger` / `danger-bg` | `#B42318` / `#FDF2F1` (survol `#FBE4E2`) | Bouton « Se déconnecter » |
| `muted` | `#6B7285` | Sous-titres, libellé d'onglet inactif |
| `label` | `#8A90A0` | Titre de groupe « Mon dossier » |

- Polices : **Plus Jakarta Sans** (titres, 700 à 800) et **Inter** (texte, 400 à 700), déjà en place.
- **Un seul thème** : pas de sidebar foncée face à un contenu clair. Le contraste vient des cartes blanches sur le fond `app-bg`.

## 3. Navigation du profil Apprenant (validée par le client)

C'est la première configuration branchée sur le socle. Les autres profils auront la leur (§6 bis).

| Ordre | Libellé FR | Libellé EN | Route | Icône | Ordinateur | Mobile |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Accueil | Home | `/[locale]/apprenant` | `accueil.svg` | groupe principal | onglet 1 |
| 2 | Mes cours | My courses | `/[locale]/apprenant/cours` | `mes-cours.svg` | groupe principal | onglet 2 |
| 3 | Chats | Chats | `/[locale]/apprenant/chats` | `chats.svg` | groupe principal, badge non lus | onglet 3, badge |
| 4 | Paiements et reçus | Payments & receipts | `/[locale]/apprenant/paiements` | `paiements.svg` | groupe « Mon dossier » | onglet 4, libellé court « Paiements » |
| 5 | Certificats | Certificates | `/[locale]/apprenant/certificats` | `certificats.svg` | groupe « Mon dossier » | depuis la page Profile |
| 6 | Profile | Profile | `/[locale]/apprenant/profile` | `profile.svg` | carte profil en bas de la sidebar | onglet 5 |

Règles :

- **Pas d'« Inscription » dans la navigation.** L'inscription à un programme se lance depuis l'accueil et les pages programmes, pas depuis le menu.
- **Pas de header global** sur ordinateur : pas de sélecteur de langue, pas de thème, pas de profil en haut. Langue et thème iront dans **Profile > Préférences** (module à venir).
- **Pas de Mister Zola** dans l'espace apprenant (il reste sur le site public).
- **Pas de bascule visible « sans programme / inscrit »** : c'est un état de l'apprenant, lu côté serveur (§7).
- L'élément actif se déduit de l'URL (`usePathname`), avec `aria-current="page"`. Une sous-page (ex. `/apprenant/cours/123`) garde « Mes cours » actif.

## 4. Mise en page

### Ordinateur (≥ 1024 px)

- Conteneur : fond `app-bg`, `padding: 16px`, `gap: 16px`, flex en ligne.
- **Sidebar = carte repliable** : fond blanc, bordure 1 px `line`, **coins de 28 px**, ombre `0 1px 2px rgba(13,19,45,.04), 0 12px 32px rgba(13,19,45,.05)`, padding `20px 16px 16px`, colonne avec `gap: 22px`. **Sticky** : `top: 16px`, hauteur `calc(100dvh - 32px)`, défilement interne si besoin.
- **Deux états, comme une vraie app** : **ouverte** (280 px) ou **repliée** (92 px, icônes seules). Un bouton rond de 36 px (bordure `line`, ombre légère, chevron) bascule l'état ; le chevron pivote de 180°. Transition de la largeur 0,35 s `cubic-bezier(.2,.7,.2,1)`. Le choix est mémorisé (cookie ou `localStorage`, lu sans clignotement). Entre 1024 et 1279 px, la sidebar démarre repliée.
  1. **Marque** (lien vers le site public) : sceau 52 × 52 px (rond, `object-contain`), puis « CALI » (Plus Jakarta Sans 18 px, 700) et « Espace apprenant » (12 px, `muted`). Le bouton de bascule est à droite. Repliée : sceau seul, bouton de bascule en dessous. Un filet `#EEF0F4` sépare la marque du menu.
  2. **Groupe principal** : Accueil, Mes cours, Chats (`gap: 4px`).
  3. **Groupe « Mon dossier »** : titre 12 px, 600, `label` (repliée : un simple filet) ; puis Paiements et reçus, Certificats.
  4. En bas (`margin-top: auto`), **deux blocs séparés** (`gap: 10px`) :
     - **Carte profil** (bouton vers Profile) : padding 10 px, coins 20 px, bordure `#ECEEF2`, fond blanc (`gold-tint` quand Profile est actif). Avatar 44 px rond (initiales, fond `#E8EEF6`, texte `glory` 15 px 700), nom (14 px, 700), sous-titre (12 px, `muted`, tronqué) : programme et niveau en cours (« Classic · Level 3 ») ou « Aucun programme », chevron à droite. Repliée : avatar seul.
     - **Bouton « Se déconnecter »**, distinct de la carte : hauteur 48 px, coins 16 px, fond `danger-bg`, texte et icône `danger`, 15 px 600. Repliée : icône seule (`aria-label`).
- **Élément de menu** : hauteur 50 px, coins 14 px, padding `0 14px`, `gap: 14px`, texte 15 px. **Pas de tuile ni de coloration de l'icône.**
  - Icône au trait 22 px (épaisseur 1,6), libellé `ink-2` 500.
  - Survol : fond `hover`, l'icône glisse de 2 px vers la droite (0,3 s).
  - **Actif** : **barre indicatrice dorée sur le bord gauche** de la carte (4 × 28 px, coins droits arrondis, collée au bord de la sidebar : `left: -16px`), fond très léger `gold-tint`, icône et libellé `navy`, libellé 700. La barre apparaît en fondu (0,3 s).
  - Badge (Chats) : pilule de 22 px minimum, fond `gold`, texte `navy` 12 px 800, masqué à 0, « 99+ » au-delà. Repliée : le badge passe en haut à droite de l'icône.
  - Repliée : icône centrée, libellé en infobulle (`title`) et en `aria-label`.
- **Zone de page** : `flex: 1`, `min-width: 0`, padding `24px 24px 48px`, contenu centré `max-width: 1180px`.

### Mobile (< 1024 px)

- **Barre du haut** : 64 px, fond `app-bg`, sticky, padding horizontal 20 px. Sceau 40 px + « CALI » (Plus Jakarta Sans 17 px, 700). Rien d'autre. Quand la page défile, ajoutez un léger flou d'arrière-plan et un filet `line` en bas.
- **Contenu** : padding `8px 16px`, avec un padding bas suffisant pour ne jamais passer sous la barre d'onglets (environ 100 px + `env(safe-area-inset-bottom)`).
- **Barre d'onglets flottante** : `position: fixed`, marges `0 12px` et `14px + env(safe-area-inset-bottom)` en bas, fond blanc, bordure `line`, **coins de 26 px**, ombre `0 10px 30px rgba(13,19,45,.10)`, padding `0 6px 4px`, 5 onglets de même largeur.
  - Onglet : hauteur 62 px, colonne, `gap: 4px`, icône au trait 24 px, libellé 11 px.
  - Actif : **petite barre dorée en haut de l'onglet** (28 × 4 px, collée au bord haut de la barre), icône et libellé `navy`, libellé 700. Inactif : `muted`, 500. Pas de pastille colorée.
  - Au toucher, l'icône se réduit légèrement (`scale(.92)`).
  - Badge Chats : 18 px, en haut à droite de l'icône.
- Sur mobile, **Certificats** s'ouvrira depuis la page Profile (lien prévu dans le module Profile, hors de ce chantier). La route `/apprenant/certificats` existe dès maintenant.

## 5. Icônes

- Les 7 icônes de `design/icons/` sont **au trait**, fluides et arrondies : épaisseur 1,6, bouts et angles ronds, `stroke="currentColor"`. Accueil = maison arrondie, Mes cours = toque de diplômé, Chats = bulle de discussion, Paiements = portefeuille, Certificats = médaille, Profile = silhouette, Se déconnecter = porte et flèche.
- Faites-en des composants React qui héritent de la couleur du texte (`currentColor`). L'état actif ne change que la couleur (`ink-2` → `navy`), jamais le fond de l'icône.
- **Ne les remplacez pas par une autre bibliothèque** : elles font partie de l'identité de l'espace.

## 6. Composants à créer (socle commun)

```
src/components/shell/          → génériques, AUCUNE référence à un profil en dur
  AppShell.tsx          → grille ordinateur / mobile ; reçoit la config de navigation du profil
  Sidebar.tsx           → carte sidebar repliable (client pour l'état actif)
  SidebarToggle.tsx     → bouton ouvrir / replier (état mémorisé)
  BottomTabs.tsx        → barre d'onglets mobile (client)
  MobileTopBar.tsx
  NavIcon.tsx           → icônes au trait
  ProfileCard.tsx       → avatar, nom, sous-titre fourni par le profil
  LogoutButton.tsx
  PageHeader.tsx        → titre H1 + sous-titre + actions optionnelles
src/config/navigation.ts       → la configuration de navigation PAR PROFIL (§6 bis)
src/app/[locale]/apprenant/    → l'espace Apprenant, branché sur le socle
  layout.tsx            → server component : vérifie la session et le profil, charge l'utilisateur, rend <AppShell role="apprenant">
  page.tsx              → Accueil : VIDE (retourne un conteneur vide, rien d'autre)
  cours/page.tsx        → <PageHeader title="Mes cours" /> seulement
  chats/page.tsx        → idem
  paiements/page.tsx    → idem
  certificats/page.tsx  → idem
  profile/page.tsx      → idem
```

- **PageHeader** : H1 Plus Jakarta Sans 34 px (28 px sur mobile), 800, interlettrage -0.025em, couleur `navy`. Sous-titre optionnel 16 px `#5A6170` (14 px sur mobile). Zone d'actions optionnelle à droite. (Les modules de contenu s'en serviront.)
- La sidebar et la barre d'onglets lisent **la même configuration**. Aucun lien de menu n'est écrit en dur dans un composant.

## 6 bis. Configuration de navigation par profil

```ts
type Role = 'apprenant' | 'formateur' | 'entreprise' | 'tuteur';

type NavItem = {
  key: string;                       // 'home', 'courses', 'chats'…
  href: string;                      // relatif à la base du profil : '' , '/cours'…
  icon: NavIconName;
  labelKey: string;                  // clé next-intl, ex. 'shell.nav.courses'
  shortLabelKey?: string;            // libellé court pour l'onglet mobile
  group: 'main' | 'record';          // groupe principal ou « Mon dossier »
  mobile: 'tab' | 'profile' | 'none';// onglet, accessible depuis Profile, ou absent
  badge?: 'unreadChats';             // source du badge, si besoin
};

type RoleNav = {
  base: string;                      // '/apprenant', '/formateur', '/entreprise', '/tuteur'
  spaceLabelKey: string;             // « Espace apprenant », « Espace formateur »…
  items: NavItem[];                  // Profile = carte profil en bas, toujours présente
};

export const NAVIGATION: Record<Role, RoleNav> = { /* … */ };
```

- **Apprenant** : la configuration complète du §3 (Accueil, Mes cours, Chats ; Mon dossier : Paiements et reçus, Certificats ; Profile).
- **Formateur, Entreprise, Tuteur** : déclarez leur entrée avec leur `base` et leur `spaceLabelKey`, et pour l'instant **seulement Accueil + Profile**. Leurs rubriques seront ajoutées quand on concevra leurs espaces. N'inventez pas de pages pour eux.
- Le module 01 regroupe aujourd'hui « Entreprise / tuteur » en un seul choix à l'inscription : gardez les deux rôles distincts dans le type, et faites pointer ce choix vers `entreprise` tant que la séparation n'est pas faite.
- Sous-titre de la carte profil : fourni par le profil (Apprenant : programme et niveau, ou « Aucun programme »). Les autres profils afficheront leur rôle (« Formateur »…) en attendant.
- Ajouter une rubrique à un profil ne doit demander **qu'une ligne de configuration et une page**, sans toucher aux composants du socle.

## 7. Logique

- **Accès (générique)** : chaque espace (`/apprenant`, `/formateur`, `/entreprise`, `/tuteur`) n'est ouvert qu'au profil correspondant, par une seule fonction de garde partagée (layout ou middleware). Sans session : `/[locale]/connexion?next=<chemin>`. Mauvais profil : redirection vers la `base` de son propre espace. Un profil ne voit et n'atteint que les rubriques de sa configuration.
- **État de l'apprenant** : `status: 'sans_programme' | 'inscrit'`, lu côté serveur (session ou API). Dans ce chantier, il ne sert qu'au sous-titre de la carte profil. Aucun contrôle visuel ne permet de le changer.
- **Badge Chats** : nombre de messages non lus, fourni par une fonction serveur (renvoyez 0 tant que le module Chats n'existe pas). Prévoyez une mise à jour côté client plus tard.
- **Déconnexion** : invalide la session (ou le cookie) et redirige vers `/[locale]/connexion`.
- **i18n** (`next-intl`), clés communes du socle : `shell.nav.home`, `shell.nav.courses`, `shell.nav.chats`, `shell.nav.payments`, `shell.nav.paymentsShort`, `shell.nav.certificates`, `shell.nav.profile`, `shell.nav.myRecord` (« Mon dossier » / « My record »), `shell.logout`, `shell.collapse` / `shell.expand`, `shell.space.apprenant` (« Espace apprenant » / « Learner space »), `shell.space.formateur` (« Espace formateur » / « Trainer space »), `shell.space.entreprise` (« Espace entreprise » / « Company space »), `shell.space.tuteur` (« Espace tuteur » / « Tutor space »), `learner.noProgram` (« Aucun programme » / « No program »).
- **Performance** : le layout reste un server component ; seuls la sidebar et la barre d'onglets sont des client components (état actif). Le sceau passe par `next/image` (`priority`, 56 px). Aucune bibliothèque d'icônes ajoutée.

## 8. Accessibilité

- `<nav aria-label="{libellé de l'espace}">` (ex. « Espace apprenant ») pour la sidebar et pour la barre d'onglets (une seule visible à la fois).
- Cibles tactiles d'au moins 44 px, focus visible (anneau 2 px `glory`, décalage 2 px).
- Badge lu par les lecteurs d'écran : « 12 messages non lus ».
- Icônes décoratives en `aria-hidden` ; sidebar repliée : le libellé passe en `aria-label` et en infobulle. Le bouton de bascule porte `aria-expanded` et « Réduire le menu » / « Agrandir le menu ».

## 9. Critères d'acceptation

- [ ] Le layout et la navigation sont un **socle générique** (`src/components/shell/` + `src/config/navigation.ts`) utilisable tel quel par les 4 profils ; aucun composant du socle ne cite un profil en dur.
- [ ] Les 4 profils ont leur entrée de configuration ; seul l'Apprenant a sa navigation complète, les autres n'ont qu'Accueil et Profile.
- [ ] La garde d'accès est commune : chaque profil n'atteint que son espace et ses rubriques.

- [ ] Sur ordinateur, la sidebar est une carte blanche arrondie, sticky, repliable (280 px / 92 px, état mémorisé), avec le sceau, les 5 rubriques en 2 groupes, la carte profil puis le bouton « Se déconnecter » séparé, en bas.
- [ ] L'élément actif n'est signalé que par la barre dorée à gauche, un fond très léger et le texte en gras : aucune icône colorée.
- [ ] Aucun header global, aucun sélecteur de langue, aucun « Inscription » dans le menu.
- [ ] Sur mobile, barre du haut (sceau + CALI) et barre de 5 onglets flottante, sans recouvrir le contenu.
- [ ] L'élément actif suit l'URL, y compris dans les sous-pages.
- [ ] Les 6 routes existent : **l'accueil est vide**, les 5 autres n'affichent que leur titre.
- [ ] Aucun contenu, donnée fictive ou composant hors layout n'a été ajouté.
- [ ] Accès protégé et déconnexion fonctionnels.
- [ ] `npm run build` et le lint passent.
