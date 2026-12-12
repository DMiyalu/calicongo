# Module 03 · Layout révisé (style monday.com) et page d'accueil de l'Apprenant

> Prompt pour Claude Code. Le projet Next.js existe déjà : landing, connexion par OTP (module 01), socle layout + navigation (module 02). Ne touchez pas aux autres pages.

> ## ⚠️ Deux chantiers dans ce module, dans cet ordre
>
> 1. **Révision du socle layout (module 02)**, validée par le client le 12 déc. : on passe à un style **inspiré de monday.com**. Le socle reste **commun aux 4 profils** (Apprenant, Formateur, Entreprise, Tuteur). Seules les rubriques changent par profil, via `src/config/navigation.ts`. Ce module ne change que l'apparence et le header.
> 2. **Page d'accueil de l'Apprenant** : son contenu et sa logique, avec deux cas, « sans programme » et « inscrit ».
>
> Rien d'autre : les pages Mes cours, Chats, Paiements, Certificats et Profile restent vides (« Module à venir »). Le parcours d'inscription n'est **pas** dans ce module : le bouton « S'inscrire » pointe vers une route prévue (§6.4).

## 0. Méthode

1. Lisez d'abord le code du module 02 (`src/components/shell/*`, `src/config/navigation.ts`, `src/app/[locale]/apprenant/*`), les tokens Tailwind et les messages `next-intl`.
2. **Proposez un plan avant de coder** : les fichiers à modifier et à créer, puis le modèle de données. Attendez la validation.
3. Réutilisez les composants et tokens existants. Ajoutez les tokens du §2, ne codez pas les couleurs en dur.
4. À la fin, `npm run build` et le lint doivent passer. Listez les fichiers touchés et les écarts avec les captures.

## 1. Le dossier `design/`

| Élément | Contenu |
| --- | --- |
| `apercu-accueil-apprenant-v5.pdf` | Aperçu validé : les principes UI, puis les écrans ordinateur et mobile. |
| `principes-ui-espace.md` | **Les règles UI/UX de tous les espaces connectés.** À lire en premier. |
| `captures/` | La référence visuelle : `ordi-01` inscrit, `ordi-02` sans programme, `ordi-03` menu replié (1440 px) ; `mobile-01` et `mobile-02` (390 px). |
| `maquettes/` | `AccueilApprenant.dc.html` (ordinateur) et `AccueilApprenantMobile.dc.html`. Ce sont des sources interactives où lire les valeurs exactes : le HTML est dans `<x-dc>`, les styles globaux dans `<helmet><style>`, la logique dans `class Component`. `{{ x }}` est une valeur calculée, `<sc-if>` une condition. La prop `etape` (inscrit / sans programme) ne sert qu'à la démo : en production, l'état vient des données (§5). |
| `icons/` | Les 7 icônes au trait (24 px, trait 1,7, `currentColor`). **Trois ont changé** depuis le module 02 : `accueil.svg` (maison arrondie avec porte en arche), `mes-cours.svg` (livre ouvert), `certificats.svg` (toque). |
| `assets/` | `sceau-cali.png`, et trois photos de programme qui servent de valeurs par défaut tant que l'API ne fournit pas d'image. |

Images dans les maquettes : `/_blob/8907179a…` = `sceau-cali.png`, `/_blob/1588496c…` = `programme-classic.jpg`, `/_blob/9d2ca39e…` = `programme-powerenglish.jpg`, `/_blob/d367d86f…` = `programme-toefl.jpg`.

## 2. Tokens (remplacent ceux du module 02 quand ils diffèrent)

| Token | Valeur | Usage |
| --- | --- | --- |
| `app-bg` | `#FFFFFF` | **Un seul fond blanc partout**, sidebar comprise |
| `line` | `#E1E4EC` | Ligne verticale de la sidebar, bordures des cartes et des tableaux |
| `header-line` | `3px solid rgba(103,110,128,.12)` | Trait doux sous le header |
| `navy` | `#0D132D` | Titres, bouton principal, tuile de date |
| `glory` | `#0A3161` | Liens, canaux (#général), barre de groupe des tableaux |
| `gold` / `gold-text` / `gold-tint` | `#B2975E` / `#7A5F2A` / `#F4EEDF` | Barre de l'élément actif, badges, points non lus ; texte or ; fond des notifications |
| `ink` | `#323848` | Texte courant |
| `muted` | `#676E80` | Textes secondaires, en-têtes de colonnes |
| `nav-active` / `nav-hover` | `#EDEFF5` / `#F3F4F8` | Fond de l'élément de menu actif ou survolé |
| `status-active` | `#00A86B`, texte blanc | Statut « En cours », pastille « Ouvertes » |
| `status-paused` | `#F2A33A`, texte blanc | Statut « Suspendu » |
| `status-done` | `#C3C6D4`, texte `#323338` | Statut « Achevé », pastille « Fermées » (`#E1E4EC`) |
| `danger` | `#B42318` | « Se déconnecter » |

Rayons : **8 px** pour les cartes et les tableaux, **6 px** pour les vignettes et les éléments de menu, **4 px** pour les boutons et les étiquettes. Ronds pour les avatars et les compteurs. Polices inchangées : Plus Jakarta Sans pour les titres, Inter pour le texte.

## 3. Révision du socle (tous profils)

Voir `principes-ui-espace.md` et `captures/ordi-03-menu-replie.jpg`. Les écarts avec le module 02 :

- **Fond blanc partout.** La sidebar n'est plus une carte : plus d'ombre, plus de coins de 28 px, plus de fond gris.
- Une **ligne verticale de 1 px `line`** sépare la sidebar du contenu, **du haut jusqu'en bas de l'écran**.
- **Zone logo de la sidebar : le sceau seul (42 px), sans aucun texte.** Elle fait 64 px de haut, alignée sur le header. N'écrivez plus « CALI », « Espace apprenant » ni rien d'autre à côté du logo.
- **Flèche de repli** : un bouton rond de 26 px (fond blanc, bordure `#D5D9E3`, ombre légère) posé **sur la ligne**, à `top: 19px`, `right: -13px`. Chevron vers la gauche, qui pivote de 180° une fois repliée. Largeurs : 248 px ouverte, 64 px repliée (icônes seules, centrées). L'état est mémorisé. Transition de 0,3 s.
- **Éléments de menu** : 38 px de haut, padding `0 12px`, gap 12 px, rayon 6 px, icône de 19 px, libellé de 14 px en `ink`, 400. Survol : `nav-hover`. **Actif** : fond `nav-active`, texte `navy` 600, et barre `gold` de 3 px collée à gauche (`top/bottom: 8px`). Le badge Chats est une pastille or avec le texte navy.
- Le groupe « Mon dossier » est précédé d'une ligne fine, puis d'un titre de 13 px 600 `muted`.
- En bas, après une ligne fine : la **ligne profil** (avatar rond de 34 px, nom de 14 px 600, sous-titre de 12 px `muted`, chevron), puis **« Se déconnecter »** sur sa propre ligne, en `danger`. Plus de cartes ni de fonds colorés.
- **Header (nouveau), seulement à droite de la ligne** : 64 px de haut, padding `0 20px 0 36px`, bordure basse `header-line`.
  - À gauche : le **titre de la page** (Plus Jakarta Sans, 22 px, 700, `navy`), puis sur la même ligne un **sous-titre** de 14 px `muted`, tronqué si besoin.
  - Dans le coin droit : **Notifications** (cloche, compteur or) et **Aide** (point d'interrogation), des boutons de 36 px, rayon 6, avec un fond `nav-hover` au survol. **Pas de recherche.**
  - Le titre vient de la configuration de navigation. Le sous-titre est fourni par la page, et il est optionnel.
  - Les pages n'affichent donc **plus de H1 dans leur contenu**. Remplacez `PageHeader` par un `AppHeader` partagé, qui reçoit le titre et le sous-titre de chaque page (par exemple via un `generateMetadata`, un contexte ou un slot).
- **Contenu** : padding `28px 36px 48px`, centré, largeur maximale de 1180 px.
- **Mobile** : fond blanc.
  - **Barre du haut** de 58 px, avec la bordure basse `header-line` : sceau de 32 px, **titre de la page** (18 px, 700), puis les notifications et l'aide à droite.
  - **Barre d'onglets** blanche **pleine largeur** (elle ne flotte plus), avec une ligne `line` en haut et 5 onglets. L'onglet actif a une barre or de 26 × 3 px en haut, et un libellé `navy` 700.
  - Icônes : celles de `design/icons/`.
- `navigation.ts` reste la seule source des rubriques : seuls les noms d'icônes changent (`home`, `courses` = livre, `certificates` = toque).

## 4. Contenu de l'accueil Apprenant

Le cours se suit en classe, au campus. L'accueil n'est pas un lecteur de cours : il dit à l'apprenant **ce qui l'attend, où il en est, et ce qui se passe**. Les deux cas sont choisis par les données, sans aucune bascule visible.

Toutes les sections ont un **titre de 18 px précédé d'un chevron** qui les replie ou les déplie (comme chez monday). L'état replié de chaque section est mémorisé (`localStorage`).

### 4.1 Cas « sans programme » (aucune inscription, jamais)

- Sous-titre du header : « Choisissez un programme et inscrivez-vous à la prochaine session ».
- Section **Nos programmes** : une grille de 3 colonnes sur ordinateur, une colonne sur mobile. **Une carte par programme ouvert à l'inscription** (aujourd'hui : CALI Classic English, PowerEnglish, TOEFL & GRE). Chaque carte contient :
  1. Une vignette photo de 150 px (130 px sur mobile), rayon 6.
  2. Le nom (18 px, 700) et une description courte.
  3. Les **campus et villes**, derrière une icône de repère or (exemple : « Gombe, Limete, Pigeon, Kinkole (Kinshasa) · Lubumbashi »).
  4. Deux lignes de session, séparées par des lignes fines :
     - la **session en cours** (dates, pastille « Fermées ») ;
     - la **prochaine session** (dates, pastille « Ouvertes » si les inscriptions sont ouvertes).
     - Pour TOEFL & GRE : « Prochain test » et « Test suivant », avec les dates de test.
  5. Les **frais** (par exemple « Par niveau [PRIX] $ », « Test de niveau 10 $ »).
  6. Deux boutons de même largeur : « Voir le programme » (contour) et **« S'inscrire »** (navy plein).

### 4.2 Cas « inscrit » (au moins une inscription, quel que soit son statut)

- Sous-titre du header : « {date du jour longue} · {n} programme(s) en cours », par exemple « Samedi 12 décembre · 2 programmes en cours ».
- **Ma prochaine séance**, dans une carte horizontale. À gauche, une tuile de date navy de 64 × 68 px (jour abrégé en or, numéro, mois). Puis l'**heure de début et de fin** (26 px), et le jour en toutes lettres. À droite, séparées par des lignes verticales : **Programme**, **Classe · Level**, **Campus · Ville**, **Salle**.
  - Sur mobile, la carte passe en 2 lignes avec une grille de 2 × 2.
  - S'il n'y a pas de séance à venir : la carte affiche « Aucune séance prévue » et un lien vers les programmes (cas d'un apprenant dont toutes les inscriptions sont achevées ou suspendues).
- **Mes programmes** : un **tableau de type monday**, avec une barre `glory` de 6 px à gauche. Colonnes : Programme · Level · Classe · Campus · Ville · Période · Apprenants · **Statut**. Le statut est une **cellule pleine couleur** : En cours, Suspendu ou Achevé.
  - Ordre : En cours, puis Suspendu, puis Achevé ; à statut égal, du plus récent au plus ancien.
  - Sur mobile, chaque ligne devient une carte (barre de 5 px à gauche, level en titre, programme en sous-titre, statut en pastille pleine, et une grille de 2 × 2 : Classe, Période, Campus · Ville, Apprenants).
  - Un clic sur une ligne ouvre `Mes cours` sur ce programme : `/apprenant/cours/[inscriptionId]`. La page de détail viendra plus tard.
- **Annonces** : un compteur navy des non lus à côté du titre, et le bouton contour « Tout voir dans Chats » à droite. Puis un **fil de cartes**, les 5 éléments les plus récents, chacun de l'un des deux types :
  - **message de chat**, venant de **n'importe quel canal** de l'apprenant (`#général` ou un canal de classe comme `#classe-3b`) : avatar rond, nom de l'auteur, nom du canal en lien `glory`, texte ;
  - **notification** du système (changement de salle, reçu disponible…) : icône de cloche sur un fond `gold-tint`, étiquette « Notification », source, texte.
  - À droite de chaque élément : l'heure relative avec une horloge (« 10:42 », « Hier », « Jeu. »), et un **point or** si l'élément n'est pas lu. Un élément non lu a un texte en 500.
  - Clic : un message ouvre le canal sur ce message (`/apprenant/chats/[canalId]?m=[messageId]`) ; une notification ouvre sa cible et passe à l'état lu.

## 5. Modèle de données et logique

Créez un service serveur typé, `src/server/learner/home.ts`, qui renvoie tout l'accueil en **un seul appel**. Si le projet a déjà une couche d'API, branchez-vous dessus. Sinon, mettez le service derrière une interface avec un **adaptateur de démonstration** (`home.mock.ts`, avec les données des maquettes), facile à remplacer par le vrai backend.

```ts
type EnrollmentStatus = 'en_cours' | 'suspendu' | 'acheve';

type LearnerHome =
  | { state: 'sans_programme'; programs: ProgramOffer[]; unreadNotifications: number }
  | { state: 'inscrit'; nextSession: NextSession | null; enrollments: EnrollmentRow[];
      feed: FeedItem[]; feedUnread: number; activeCount: number; unreadNotifications: number };

type Place = { campus: string; city: string | null; online?: boolean };   // online : « En ligne (Zoom) »

type NextSession = {
  enrollmentId: string; program: string; level: string; classCode: string;
  place: Place; room: string | null;
  start: string; end: string;   // ISO avec fuseau du campus
};

type EnrollmentRow = {
  id: string; program: string; level: string; classCode: string; place: Place;
  periodStart: string; periodEnd: string; learnersCount: number; status: EnrollmentStatus;
};

type FeedItem =
  | { kind: 'chat'; id: string; channelId: string; channelName: string;   // '#général', '#classe-3b'
      author: { name: string; initials: string; role: 'admin' | 'formateur' | 'apprenant' };
      text: string; at: string; unread: boolean }
  | { kind: 'notification'; id: string; source: string; text: string; href: string; at: string; unread: boolean };

type ProgramOffer = {
  id: string; name: string; description: string; imageUrl: string | null;
  places: Place[];
  kind: 'cours' | 'test';                          // TOEFL & GRE = 'test'
  current: { start: string; end?: string; registrationOpen: boolean; full?: boolean } | null;
  next: { start: string; end?: string; registrationOpen: boolean } | null;
  fees: { label: string; amount: number | null; currency: 'USD' }[];   // null → « [PRIX] » tant que non fixé
  detailsUrl: string;                              // page du programme sur le site public
};
```

Règles :

- **État** : `inscrit` dès que l'apprenant a au moins une inscription, quel que soit son statut. Sinon, `sans_programme`.
- **Prochaine séance** : la séance de date future la plus proche, **tous programmes confondus**, parmi les inscriptions `en_cours`. Les séances annulées sont exclues. Une séance en ligne affiche « En ligne (Zoom) » dans Campus, sans salle.
- **Fuseaux horaires** : affichez les heures dans le fuseau du campus. Kinshasa est en `Africa/Kinshasa` (UTC+1), Lubumbashi en `Africa/Lubumbashi` (UTC+2). Formatez avec `Intl.DateTimeFormat` dans la langue active.
- **Annonces** : fusionnez les notifications de l'apprenant et le dernier message de chaque canal dont il est membre. Triez du plus récent au plus ancien et gardez-en 5. `feedUnread` compte les non-lus de ce fil.
  - Les canaux sont **créés automatiquement par le système** : un canal général, et un canal par classe. Les apprenants y sont **affectés automatiquement** à l'inscription, et le formateur est ajouté par l'administration. L'accueil ne fait que lire ces canaux.
  - Les annonces officielles de l'administration passent par `#général`.
- **Compteurs** : la cloche du header affiche `unreadNotifications`. Le badge Chats de la navigation garde sa source (messages non lus).
- **Offres** : seuls les programmes publiés apparaissent. « Ouvertes » s'affiche si `registrationOpen` est vrai, « Fermées » sinon, et « complet » si `full`. Les montants inconnus s'affichent « [PRIX] » tant que l'école ne les a pas fixés.
- **S'inscrire** : un lien vers `/[locale]/apprenant/inscription?programme=[id]&session=[id]`. Créez seulement cette route vide (« Module à venir ») : le parcours d'inscription (programme → niveau → campus → vacation → coupon → paiement par carte ou Mobile Money, place gardée 20 min) sera le module suivant.
- **Rendu** : `page.tsx` est un server component qui appelle le service. Seuls les chevrons repliables, le tableau (ligne cliquable) et le fil sont des client components. Ajoutez un `loading.tsx` avec des squelettes aux formes des cartes, et une `error.tsx` sobre.
- **Images** : passez par `next/image`, avec une taille fixe et en `lazy` hors du premier écran. Utilisez les photos de `design/assets/` quand `imageUrl` est vide.

## 6. Composants à créer

```
src/components/shell/
  AppHeader.tsx            → titre + sous-titre + notifications + aide (remplace PageHeader)
  (Sidebar, BottomTabs, MobileTopBar, NavIcon, ProfileCard, LogoutButton : mis à jour selon le §3)
src/components/ui/
  CollapsibleSection.tsx   → titre + chevron, état mémorisé par clé
  StatusCell.tsx / StatusPill.tsx   → En cours / Suspendu / Achevé, Ouvertes / Fermées
  DateTile.tsx             → tuile navy jour / numéro / mois
src/components/learner/home/
  NextSessionCard.tsx
  EnrollmentsTable.tsx     → tableau (ordinateur) + cartes (mobile)
  AnnouncementsFeed.tsx    → FeedItem chat | notification
  ProgramOfferCard.tsx
src/server/learner/home.ts (+ home.mock.ts)
src/app/[locale]/apprenant/page.tsx         → accueil (les deux cas)
src/app/[locale]/apprenant/inscription/page.tsx → « Module à venir »
```

Les composants `ui/` sont génériques : les espaces Formateur, Entreprise et Tuteur s'en serviront.

## 7. i18n (`next-intl`)

Nouvelles clés, en français et en anglais :

- `shell.notifications`, `shell.help`
- `home.subtitle.new`, `home.subtitle.enrolled` (avec `{date}` et `{count}` au pluriel)
- `home.next.title`, `home.next.none`
- `home.programs.mine`, `home.programs.offer`
- les colonnes : `home.col.program`, `level`, `class`, `campus`, `city`, `period`, `learners`, `status`
- les statuts : `status.active`, `status.paused`, `status.done`, `status.open`, `status.closed`, `status.full`
- les annonces : `home.feed.title`, `home.feed.all`, `home.feed.notification`
- les actions : `home.cta.enroll`, `home.cta.details`
- les sessions et frais : `home.session.current`, `home.session.next`, `home.test.next`, `home.test.following`, `home.fee.perLevel`, `home.fee.perSession`, `home.fee.perTest`, `home.fee.levelTest`

## 8. Accessibilité

- Le chevron de chaque section est un `<button aria-expanded>`, et la section porte `aria-labelledby` vers son titre.
- Le tableau utilise un vrai `<table>` avec ses `<th scope="col">`. Le statut doit être lisible sans la couleur (son texte est dans la cellule).
- Les points non lus ont un texte masqué « non lu ». Les compteurs ont un `aria-label` (« 2 notifications non lues »).
- Contraste : les textes blancs sur `status-active` et `status-paused` sont en 600 et en 14 px au minimum.
- Focus visible : un anneau de 2 px `glory`.

## 9. Critères d'acceptation

- [ ] Le socle est révisé selon le §3 pour les 4 profils : fond blanc, ligne verticale du haut jusqu'en bas, sceau seul, flèche sur la ligne, header à droite avec titre, sous-titre, notifications et aide, sans recherche, et trait doux en bas.
- [ ] Les icônes Accueil, Mes cours et Certificats sont celles de `design/icons/`.
- [ ] Sur mobile : fond blanc, barre du haut avec titre, notifications et aide, et barre d'onglets pleine largeur.
- [ ] L'accueil affiche automatiquement le cas « sans programme » ou « inscrit » selon les données, sans aucune bascule visible.
- [ ] Sans programme : 3 cartes avec photo, campus et villes, session en cours, prochaine session (ouvertes ou fermées), frais, et les boutons « Voir le programme » et « S'inscrire ».
- [ ] Inscrit : la prochaine séance (programme, classe, jour et date, début et fin, campus, ville, salle), le tableau des programmes avec le statut en cellule pleine couleur, et le fil des annonces (chats de tous les canaux et notifications, non lus, lien vers Chats).
- [ ] Les sections se replient et leur état est mémorisé.
- [ ] Les heures sont affichées dans le fuseau du campus. Le texte est traduit en FR et en EN.
- [ ] Le service renvoie tout l'accueil en un seul appel, avec un adaptateur de démonstration remplaçable.
- [ ] Les autres rubriques sont intactes, et la route `/apprenant/inscription` existe (vide).
- [ ] `npm run build` et le lint passent.
