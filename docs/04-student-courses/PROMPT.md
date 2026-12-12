# Module 04 · Page « Mes cours » de l'Apprenant

> Prompt pour Claude Code. Il s'appuie sur le module 03 (socle révisé de style monday.com, `AppHeader`, composants `ui/`, tokens). Ne touchez pas aux autres pages.

> ## Périmètre
>
> - **À faire** : la rubrique **Mes cours** de l'Apprenant (`/[locale]/apprenant/cours` et `/[locale]/apprenant/cours/[inscriptionId]`), sur ordinateur et sur mobile, avec ses données, ses calculs et le téléchargement des bulletins.
> - **Hors périmètre** : la saisie des présences et des notes, côté formateur (un futur module de l'espace Formateur), le contenu pédagogique en ligne (il n'y en a pas : le cours se suit en classe), et l'inscription.

## 0. Méthode

1. Relisez `docs/03-layout-student-home/design/principes-ui-espace.md` : ce sont les règles UI de tous les espaces.
2. **Proposez un plan avant de coder** : les fichiers, le modèle de données et les calculs. Attendez la validation.
3. Réutilisez les tokens et les composants du module 03 : `AppHeader`, `StatusCell`, `StatusPill`, le style des tableaux, les cartes `crd`, les boutons et les icônes. N'ajoutez une couleur que si elle est listée au §2.
4. À la fin, `npm run build` et le lint doivent passer. Listez les fichiers touchés et les écarts avec les captures.

## 1. Le dossier `design/`

| Élément | Contenu |
| --- | --- |
| `apercu-mes-cours-v1.pdf` | Aperçu validé par le client. |
| `captures/` | La référence visuelle : `ordi-01` suivi hebdomadaire, `ordi-02` notes et bulletin (1440 px) ; `mobile-01` et `mobile-02` (390 px). |
| `maquettes/` | `MesCours.dc.html` et `MesCoursMobile.dc.html`, avec le même format que le module 03. La prop `vue` (suivi ou notes) ne sert qu'à la démo : en production, c'est l'onglet qui choisit. |

## 2. Tokens ajoutés

| Token | Valeur | Usage |
| --- | --- | --- |
| `attendance-present` | `#00A86B` | Séance où l'apprenant était présent (comme `status-active`) |
| `attendance-late` | `#F2A33A` | Retard (comme `status-paused`) |
| `attendance-absent` | `#E2445C` | Absent |
| `attendance-upcoming` | `#E1E4EC`, texte `#8A90A0` | Séance à venir |
| `week-current` | `#0A3161`, texte blanc | Semaine en cours (statut, et segment de la barre d'avancement) |

## 3. Routes et navigation

- `/apprenant/cours` redirige vers le cours par défaut : la première inscription `en_cours`, sinon la plus récente. S'il n'y a aucune inscription, la page affiche un état vide (« Vous n'êtes inscrit à aucun cours ») avec un bouton vers l'accueil, qui montre les programmes.
- `/apprenant/cours/[inscriptionId]` affiche le cours. L'élément « Mes cours » reste actif dans la navigation.
- L'onglet est dans l'URL : `?vue=suivi` (par défaut) ou `?vue=notes`, pour que l'apprenant puisse partager ou recharger la page.
- L'accueil (module 03) envoie déjà vers `/apprenant/cours/[inscriptionId]` quand on clique une ligne du tableau « Mes programmes ».
- **Header** (`AppHeader`) : le titre est « Mes cours ». Le sous-titre donne le cours affiché : « CALI Classic English · Level 3 · Classe 3B ».

## 4. Contenu de la page (de haut en bas)

### 4.1 Choix du cours

- **Un bouton par inscription**, sur une seule ligne qui défile horizontalement sur mobile : pastille de couleur du statut, « Programme · Level », puis « · Statut » en gris.
- Ordre : En cours, Suspendu, Achevé ; à statut égal, du plus récent au plus ancien.
- Bouton actif : bordure `navy`, fond `#F3F4F8`, texte en 600. Bouton inactif : bordure `line`, fond blanc. Hauteur 36 px (34 px sur mobile), rayon 6.
- Un clic change l'URL (`/apprenant/cours/[id]`), sans recharger toute la page.

### 4.2 Fiche du cours (carte)

- En haut à gauche : le programme en or foncé (13 px), puis « Level 3 · Classe 3B » (26 px, 700). En haut à droite : le statut en pastille pleine.
- Une ligne d'informations, chacune avec une petite icône or : **Formateur**, **Horaire** (jours et heures de la vacation, par exemple « Lun · Mer · Ven · 08:00 – 09:50 »), **Campus · Ville**, **Salle**, **Période**. Sur mobile, ces informations passent en grille de 2 colonnes.
- Un cours en ligne affiche « En ligne (Zoom) » à la place de Campus. La salle est alors remplacée par un bouton « Rejoindre » si un lien Zoom est fourni.
- **Avancement** : « Semaine n sur 10 » et « Fin du niveau le … ». La barre de 8 px montre les semaines terminées en vert et la semaine en cours en `week-current`.
- Pour un cours **suspendu**, un bandeau orange clair sous la fiche donne le motif s'il est fourni (« Cours suspendu : … »). Pour un cours **achevé**, la barre est pleine et la date de fin est passée.

### 4.3 Indicateurs (4 cartes)

| Carte | Valeur | Sous-texte |
| --- | --- | --- |
| Présence | `90 %` | « 9 séances sur 10 » |
| Participation | `3,8 / 5` | « moyenne des semaines » |
| Devoirs | `4,3 / 5` | « moyenne des semaines » |
| Moyenne | `B · 84` | « provisoire », ou « finale » après l'examen final |

C'est une grille de 4 colonnes sur ordinateur, et de 2 × 2 sur mobile. Une valeur encore inconnue s'affiche « — ».

### 4.4 Onglets

Ce sont des onglets de type monday : texte de 14 px, trait `navy` de 2 px sous l'onglet actif, et une ligne `line` sous l'ensemble. Utilisez `role="tablist"`, `role="tab"` et `aria-selected`, avec la navigation au clavier par les flèches.

#### Onglet « Suivi hebdomadaire »

- Une légende : Présent, Retard, Absent, À venir.
- Sur ordinateur, un **tableau** (barre `glory` de 6 px à gauche) avec les colonnes : Semaine · Dates · Présence (lun · mer · ven) · Participation · Devoirs · Statut.
  - **Présence** : un carré de 22 px par séance, avec l'initiale du jour, coloré selon l'état. Le nom complet est en infobulle et en `aria-label` (« Mercredi 2 déc. : retard »).
  - **Participation** et **Devoirs** : une note sur 5 par semaine (« 4,5 / 5 »). Affichez « — » pour la semaine en cours si la note n'est pas encore saisie, et rien pour les semaines à venir.
  - **Statut** : une cellule pleine couleur, « Terminée » (vert), « En cours » (`week-current`) ou « À venir » (gris).
  - La semaine 10 porte en plus la mention « + examen final ».
- Sur mobile, une **carte par semaine** : le numéro et les dates, le statut en pastille, les carrés de présence, puis « Particip. x / 5 · Devoirs y / 5 ». Affichez les 6 premières semaines, puis un bouton « Voir les semaines 7 à 10 » qui déplie le reste.

#### Onglet « Notes et bulletin »

- Sur ordinateur, un **tableau** (barre `gold` à gauche) avec les colonnes : Évaluation · Quand · Note · Lettre · Statut.
  - Les lignes : **Quiz 1**, **Quiz 2**, **Présentation**, **Examen final**. « Quand » donne la semaine, et la date une fois l'évaluation passée. La note est sur 100. Le statut est « Publiée » (vert) ou « À venir » (gris).
  - Dernière ligne en gras : **Moyenne provisoire**, qui devient « Moyenne finale » une fois toutes les notes publiées.
- Sur mobile, une carte-liste avec une ligne par évaluation : le nom et la semaine à gauche, « 84 · B » ou « À venir » à droite.
- Puis la section **Bulletins** :
  - celui du **niveau en cours** est verrouillé (icône de cadenas, bouton « Télécharger le bulletin » désactivé, avec le texte « Disponible en PDF après la publication de l'examen final ») ;
  - ceux des **niveaux achevés** du même programme ont un bouton navy « Télécharger » et affichent la date de fin et la moyenne finale.

## 5. Modèle de données

Un service serveur `src/server/learner/courses.ts` (avec un adaptateur de démonstration, `courses.mock.ts`, reprenant les données des maquettes), dans le même esprit que `home.ts` :

```ts
type AttendanceState = 'present' | 'late' | 'absent' | 'upcoming' | 'cancelled';

type CourseSummary = {               // pour le choix du cours
  enrollmentId: string; program: string; level: string; status: 'en_cours' | 'suspendu' | 'acheve';
};

type CourseDetail = {
  enrollmentId: string; program: string; level: string; classCode: string;
  status: 'en_cours' | 'suspendu' | 'acheve'; suspensionReason?: string;
  trainer: { name: string } | null;
  schedule: { days: ('mon'|'tue'|'wed'|'thu'|'fri'|'sat')[]; start: string; end: string };   // 'HH:mm'
  place: { campus: string; city: string | null; online?: boolean; meetingUrl?: string };
  room: string | null;
  periodStart: string; periodEnd: string; timezone: string;   // 'Africa/Kinshasa' | 'Africa/Lubumbashi'
  weeks: {
    number: number; start: string; end: string; finalExam?: boolean;
    sessions: { date: string; attendance: AttendanceState }[];
    participation: number | null;    // sur 5
    homework: number | null;         // sur 5
  }[];
  assessments: { key: 'quiz1' | 'quiz2' | 'presentation' | 'final'; week: number; date: string | null;
                 score: number | null; letter: string | null; published: boolean }[];
  reportCards: { level: string; enrollmentId: string; endedAt: string; finalScore: number; finalLetter: string; url: string }[];
};
```

## 6. Calculs (côté serveur, dans une fonction pure et testée)

- **Statut d'une semaine** : « Terminée » si sa fin est passée, « En cours » si aujourd'hui est dans la semaine, « À venir » sinon. Utilisez le fuseau du campus.
- **Présence** = (séances `present` + séances `late`) ÷ séances passées non annulées. Le résultat est arrondi à l'unité. Le sous-texte donne « x séances sur y ».
  - ⚠️ **À confirmer par l'école** : un retard compte-t-il comme une présence ? Le mock dit oui. Mettez ce choix dans une constante de configuration (`LATE_COUNTS_AS_PRESENT = true`).
- **Participation** et **Devoirs** : la moyenne des notes hebdomadaires saisies (les `null` sont ignorés), arrondie à 0,1. Le séparateur décimal suit la langue (« 3,8 » en français, « 3.8 » en anglais).
- **Moyenne** : elle utilise les évaluations publiées.
  - ⚠️ **À confirmer par l'école** : la pondération des 4 évaluations et l'échelle des lettres. Elles ne sont pas connues. Mettez-les dans `src/config/grading.ts` (poids et seuils des lettres), avec des valeurs provisoires égales, et un commentaire `TODO école`. Si l'API fournit déjà la moyenne et la lettre, affichez-les sans recalculer.
- **Avancement** : `n` est la semaine en cours (ou 10 si le cours est achevé). La barre est en vert jusqu'à `n − 1`, puis en `week-current` pour la semaine `n`.

## 7. Bulletins

- Le téléchargement passe par une route serveur protégée, `/[locale]/apprenant/cours/[inscriptionId]/bulletin`. Elle vérifie que l'inscription appartient bien à l'apprenant connecté, puis renvoie le PDF (ou redirige vers une URL signée de courte durée).
- Le bouton est désactivé tant que `assessments.final.published` est faux.
- Ce module ne génère pas le PDF : il sert le fichier fourni par le backend. Dans le mock, servez un PDF d'exemple.

## 8. i18n (`next-intl`)

Clés à ajouter, en français et en anglais :

- **Navigation et fiche** : `courses.choose`, `courses.empty`, `courses.trainer`, `courses.schedule`, `courses.campus`, `courses.room`, `courses.period`, `courses.join`, `courses.progress` (« Semaine {n} sur {total} »), `courses.endsOn`, `courses.suspended`
- **Indicateurs** : `courses.kpi.attendance`, `courses.kpi.attendanceSub` (« {x} séances sur {y} »), `courses.kpi.participation`, `courses.kpi.homework`, `courses.kpi.average`, `courses.kpi.provisional`, `courses.kpi.final`, `courses.kpi.weeksAverage`
- **Onglets** : `courses.tab.weekly`, `courses.tab.grades`
- **Tableau des semaines** : `courses.week` (« Semaine {n} »), `courses.col.dates`, `courses.col.attendance`, `courses.col.participation`, `courses.col.homework`, `courses.col.status`
- **Présence** : `attendance.present`, `attendance.late`, `attendance.absent`, `attendance.upcoming`
- **Statut des semaines** : `week.done`, `week.current`, `week.upcoming`
- **Notes** : `courses.finalExamMark`, `grades.quiz1`, `grades.quiz2`, `grades.presentation`, `grades.final`, `grades.col.assessment`, `grades.col.when`, `grades.col.score`, `grades.col.letter`, `grades.published`, `grades.upcoming`, `grades.provisionalAverage`, `grades.finalAverage`
- **Bulletins** : `reportCard.title`, `reportCard.locked`, `reportCard.download`, `reportCard.endedOn`
- **Mobile** : `courses.showMoreWeeks` (« Voir les semaines {from} à {to} »)

## 9. Rendu et performance

- La page est un **server component**. Seuls ces éléments sont des client components :
  - le choix du cours ;
  - les onglets, qui synchronisent l'URL ;
  - le dépliage des semaines sur mobile.
- Ajoutez un `loading.tsx` avec des squelettes de la fiche, des 4 indicateurs et du tableau, et une `error.tsx` sobre.
- Les données d'un cours viennent en **un seul appel**. Le changement d'onglet ne refait pas d'appel : les deux onglets partagent les mêmes données.

## 10. Accessibilité

- Les tableaux sont de vrais `<table>`, avec `<th scope="col">`. Dans la colonne Présence, chaque carré a un `aria-label` qui donne la date et l'état. L'information ne passe jamais par la couleur seule : la lettre du jour est visible, et l'état est dans le libellé.
- Un bouton désactivé (bulletin verrouillé) garde son texte explicatif à côté, lisible par les lecteurs d'écran.
- Focus visible : un anneau de 2 px `glory`.

## 11. Critères d'acceptation

- [ ] `/apprenant/cours` ouvre le bon cours par défaut, et l'état vide fonctionne.
- [ ] Le choix du cours liste toutes les inscriptions, avec leur statut, et change l'URL.
- [ ] La fiche affiche le formateur, l'horaire, le campus et la ville (ou « En ligne »), la salle, la période et l'avancement.
- [ ] Les 4 indicateurs sont calculés selon le §6, et les règles à confirmer sont dans la configuration.
- [ ] L'onglet Suivi affiche les 10 semaines (en tableau sur ordinateur, en cartes avec dépliage sur mobile), avec la présence par séance, la participation, les devoirs et le statut.
- [ ] L'onglet Notes affiche les 4 évaluations, la moyenne et les bulletins (verrouillé, ou téléchargeable par une route protégée).
- [ ] L'onglet actif est dans l'URL, et le clavier fonctionne sur les onglets.
- [ ] FR et EN, fuseau du campus, `npm run build` et lint OK.
