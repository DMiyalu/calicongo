# Module 01 · Connexion et création de compte CALI

> Prompt pour Claude Code. Le projet Next.js existe déjà et les premières pages sont en place. Ce module **ne modifie que les pages de connexion et de création de compte**. Ne touchez pas aux autres pages.

## 0. Comment travailler dans le projet existant

1. Lisez d'abord le projet : la configuration Tailwind (tokens), `src/components/`, les routes `src/app/[locale]/`, les messages `next-intl` et un éventuel middleware.
2. **Réutilisez** ce qui existe déjà : tokens de couleur, polices, boutons, liens à flèche ou soulignés, composants shadcn/ui. Ne créez un composant que s'il manque. Si un token ci-dessous n'existe pas, ajoutez-le au thème plutôt que de coder la couleur en dur.
3. Si une page de connexion existe déjà, **remplacez-la** par ce module, en gardant ses URL ou en ajoutant une redirection depuis l'ancienne.
4. À la fin, `npm run build` et le lint doivent passer. Donnez la liste des fichiers modifiés et des écarts éventuels avec les captures.

## 1. Le dossier `design/`

| Dossier | Contenu |
| --- | --- |
| `design/captures/` | **La référence visuelle.** Les captures de chaque état, sur ordinateur (`ordi-*.jpg`, 1440 px) et sur mobile (`mobile-*.jpg`, 390 px). Reproduisez-les fidèlement. |
| `design/maquettes/` | Les sources interactives (`.dc.html`) des 4 écrans, pour lire les valeurs exactes : espacements, tailles, couleurs, textes. Le HTML est dans `<x-dc>`, les styles globaux dans `<helmet><style>`, et la logique dans la classe `Component` en bas du fichier. `{{ x }}` est une valeur calculée par `renderVals()`, `<sc-if>` une condition et `<sc-for>` une boucle. Les images `/_blob/<id>` correspondent aux fichiers du tableau ci-dessous. Ne copiez pas les styles inline tels quels : traduisez-les en classes Tailwind. |
| `design/assets/` | Les images à placer dans `public/` (sauf si le projet les a déjà) : `students.jpg` (photo), `logo-cali-blanc.png`, `ambassade-blanc.png`, `ets-toefl-gre-blanc.png` et `flags/*.svg` (drapeaux du paquet npm `flag-icons`, sous licence MIT ; vous pouvez aussi installer ce paquet). |

Les 4 maquettes partagent la même logique. Seuls l'état de départ (`startMode` : `login` ou `signup`) et la mise en page (ordinateur ou mobile) changent.

| Maquette | Écran |
| --- | --- |
| `AccesConnexion.dc.html` | Connexion, ordinateur |
| `AccesInscription.dc.html` | Création de compte en 2 étapes, ordinateur |
| `AccesConnexionMobile.dc.html` | Connexion, mobile |
| `AccesInscriptionMobile.dc.html` | Création de compte, mobile |

Correspondance des images dans les maquettes :

| id `/_blob/…` | fichier |
| --- | --- |
| fcd188bb4b6decb523c543eb64f4d3a1 | students.jpg |
| 4179183d3bd747e1346440bca6cd395a | logo-cali-blanc.png |
| 8812a2497f637509f68541dba4a2f5a8 | ambassade-blanc.png |
| 4f1361845dc283ec7a7e28a1ad92fb3f | ets-toefl-gre-blanc.png |
| 98d0ec296870d94b841198b2e1ac429c | flags/cd.svg |
| 3affe3e61e17af542851c520637aa543 | flags/cg.svg |
| 52e5978c6ef9dc2e469ea0c63a9a45fc | flags/ao.svg |
| 7c372ae1fd2b9248a1356d378a75f41c | flags/zm.svg |
| 9dab28e6907b6dfd5ab9dc3c1d6475d8 | flags/rw.svg |
| 6eaba60012076418da25138a28d75af5 | flags/bi.svg |
| fa64cbe7e0ac2b0895c2ca782c664cd3 | flags/ug.svg |
| cbf55372809d1d242c1749ae6e98738d | flags/za.svg |
| 76cbd8f3bc2bc5d73691942543d49a64 | flags/be.svg |
| d3f010f2a9409fb7cc88739d37ffbf74 | flags/fr.svg |
| 65377108ee3e553eb1bf1d5bb5ecee6e | flags/gb.svg |
| db04c592763cddd5cd92fc1a7a785f76 | flags/us.svg |

## 1 bis. Tokens UI utilisés par ce module

| Token | Valeur | Usage ici |
| --- | --- | --- |
| `navy` | `#0D132D` | Texte principal, bouton principal, fond du panneau photo, éléments sélectionnés |
| `glory` | `#0A3161` | Survol du bouton, focus des champs, liens |
| `gold` | `#B2975E` | Point final du grand titre, indicateur d'étapes |
| `gold-light` | `#D9C59A` | Icône du profil sélectionné |
| `mist` | `#F3F4F7` | Fond du contrôle segmenté, profil sélectionné, case du code remplie |
| `slate` | `#3D4559` | Texte secondaire |
| `muted` | `#5A6170` | Aides, libellés discrets, chevrons |
| bordure de champ | `#D5D8E0` | 1,5 px |
| filets | `#E4E6EC` | Séparateurs, barre d'étape inactive |
| erreur | `#B42318` | Bordure et message d'erreur |
| bouton désactivé | `#C9CDD6` | Fond |

- Polices : **Plus Jakarta Sans** pour les titres (800) et **Inter** pour le texte (400 à 700).
- Champs : 54 px de haut, coins de 12 px, texte de 16 px (au moins 16 px pour éviter le zoom iOS). Focus : bordure `glory` et halo `0 0 0 4px rgba(10,49,97,.12)`.
- Bouton principal : pilule de 56 px, texte de 16 px en graisse 700, flèche à droite qui avance de 3 px au survol.
- Titre du formulaire : 40 px, graisse 800, interlettrage -0.03em. Grand titre du panneau photo : 104 px sur ordinateur et 52 px sur mobile, graisse 800, interlettrage -0.045em.

## 2. Règles métier (décidées par le client, à respecter strictement)

1. **Connexion et création de compte se font toujours par code OTP.** Il n'y a **jamais de mot de passe**, ni de connexion Google.
2. L'utilisateur **choisit le canal : SMS ou e-mail**, comme sur TikTok, avec un sélecteur segmenté « SMS / E-mail ».
   - **SMS** : un sélecteur d'indicatif avec **drapeau et indicatif** (RD Congo +243 par défaut), puis un champ pour la suite du numéro. On ne peut y saisir **que des chiffres** : tout autre caractère est retiré à la frappe.
   - **E-mail** : un champ e-mail validé par une regex.
3. La **connexion** ne demande **pas de profil**. Elle n'a pas non plus de lien « Tester mon niveau ».
4. La **création de compte** se fait en **2 étapes** :
   - **Étape 1, profil et vérification** : choix du profil (Apprenant, Formateur, Entreprise / tuteur), choix du canal, identifiant, puis saisie du code OTP.
   - **Étape 2, informations personnelles** : prénom, nom, post-nom (facultatif), date de naissance (trois listes : jour, mois, année), commune de résidence.
5. **Ne jamais écrire « myCALI »** : l'application ne porte plus ce nom.
6. Il n'y a **pas d'onglets** « Se connecter / Créer un compte ». Le titre « Connectez-vous » ou « Créez votre compte » s'affiche en premier. On passe d'une page à l'autre par le lien en bas du formulaire (« Pas encore de compte ? Créer un compte », ou « Vous avez déjà un compte ? Se connecter »).
7. **Pas de Mister Zola** sur ces pages, et le moins possible de texte secondaire.

## 3. Routes

```
src/app/[locale]/(auth)/
  layout.tsx                → mise en page partagée : panneau photo + colonne formulaire
  connexion/page.tsx        → startMode = login
  creer-un-compte/page.tsx  → startMode = signup
```

- Le bouton « Se connecter » du header de la landing pointe vers `/[locale]/connexion`.
- Une fois connecté, ou le compte créé, l'utilisateur est redirigé vers l'espace correspondant à son profil : `/apprenant`, `/formateur` ou `/entreprise`. Si un paramètre `?next=` est présent, c'est lui qui l'emporte, à condition d'être un chemin interne (refuser toute URL externe).
- Un utilisateur déjà connecté qui ouvre ces pages est redirigé vers son espace (middleware).

## 4. Machine à états du formulaire

Un seul composant client `AuthFlow` (`"use client"`) porte toute la logique, avec la prop `mode: 'login' | 'signup'`.

```
login  : id ──(code envoyé)──▶ otp ──(code valide)──▶ redirection vers l'espace
signup : id ──(code envoyé)──▶ otp ──(code valide)──▶ info ──(compte créé)──▶ redirection
              ▲                  │
              └── « Modifier le numéro / l'e-mail » (retour à id, le code est vidé)
```

État :

```ts
type Channel = 'sms' | 'email';
type Step = 'id' | 'otp' | 'info';
type Profile = 'apprenant' | 'formateur' | 'entreprise';
```

Le passage d'une page à l'autre (lien en bas) remet l'état à `id` et vide le code.

## 5. Détail des écrans

### 5.1 Mise en page commune (`AuthLayout`)

- **Ordinateur** : deux colonnes en `flex-wrap`.
  - **Panneau photo** (`flex: 1 1 560px`) : photo `students.jpg` en `object-cover` avec le même dégradé que le hero de la landing (`rgba(0,0,0,.6)` en haut, puis `navy` à 97 % en bas). On y trouve le logo blanc (lien vers l'accueil). En bas, un très grand titre : **« Welcome back. »** pour la connexion, **« Let's begin. »** pour la création de compte, avec le point en `gold`. Ce titre fait 104 px, graisse 800, interlettrage -0.045em, comme le hero. Il est suivi d'une phrase d'accroche, d'un filet, puis des logos ambassade et ETS en blanc, à 80 % d'opacité.
  - **Colonne formulaire** (`flex: 1.25 1 560px`, fond blanc) : en haut, « ← Retour au site » (lien avec soulignement animé, comme le menu de la landing) et « FR / EN ». Au centre, le formulaire (largeur max. 460 px). En bas, « © 2026 CALI · Un programme d'Accel Academies of Congo asbl ».
- **Mobile** (moins de 900 px) : la photo devient un bandeau de 270 px environ. Il contient un bouton retour rond, le logo blanc, FR/EN et le grand titre (52 px). Le formulaire se trouve dans une feuille blanche aux coins arrondis de 24 px qui chevauche la photo de 24 px.
- Les phrases d'accroche du panneau photo :
  - connexion : « Retrouvez vos cours, vos horaires et votre progression, du premier jour au certificat. »
  - création : « Un seul compte pour vous inscrire, payer en ligne et suivre votre progression dans nos cinq campus. »

### 5.2 Étape `id`

- **Titre** (`h1`, Plus Jakarta Sans 800, 40 px) : « Connectez-vous » ou « Créez votre compte ».
- Pour la **création uniquement** :
  - sous-titre : « Choisissez votre profil, puis vérifiez votre numéro ou votre e-mail avec un code. » ;
  - indicateur d'étapes (2 barres de 4 px : `gold` si l'étape est faite ou en cours, sinon gris `#E4E6EC`), avec les libellés « 1 · Profil et vérification » et « 2 · Informations personnelles » ;
  - « Je suis » : 3 cartes radio (`fieldset` avec `legend`). Chaque carte contient une icône dans un rond de 44 px, un nom, une description et une pastille radio. Une fois sélectionnée, la carte a une bordure `navy`, un fond `mist`, une icône or sur rond navy et une pastille pleine.
    - Apprenant : « Mes cours, mes horaires, ma progression »
    - Formateur : « Mes classes, présences et notes »
    - Entreprise / tuteur : « Le suivi de mes apprenants »
- **« Recevoir mon code par »** : contrôle segmenté en pilule (fond `mist`). L'option active est sur fond blanc avec une ombre légère. Il y a deux options avec icônes : SMS (téléphone) et E-mail (enveloppe). C'est un `tablist` accessible.
- **Canal SMS**, libellé « Numéro de téléphone » :
  - **Sélecteur d'indicatif** : un bouton qui affiche le drapeau (26×19,5 px, coins de 3 px, fin contour), l'indicatif en gras et un chevron **avec au moins 14 px d'espace avant la bordure**. Au clic, une liste s'ouvre (`role="listbox"`, 290 px de large, hauteur max. 320 px avec défilement, ombre). Chaque option affiche le drapeau, le nom du pays et l'indicatif. L'option choisie est en gras sur fond `mist`. Utiliser un composant accessible (Popover + Command de shadcn, ou Radix Select avec un rendu personnalisé), avec navigation au clavier, fermeture sur Échap et au clic à l'extérieur, et une recherche par nom si la liste s'allonge.
  - Pays, dans cet ordre, avec le nombre de chiffres attendus après l'indicatif :

    | Pays | Indicatif | Chiffres |
    | --- | --- | --- |
    | RD Congo (par défaut) | +243 | 9 |
    | Congo-Brazzaville | +242 | 9 |
    | Angola | +244 | 9 |
    | Zambie | +260 | 9 |
    | Rwanda | +250 | 9 |
    | Burundi | +257 | 8 |
    | Ouganda | +256 | 9 |
    | Afrique du Sud | +27 | 9 |
    | Belgique | +32 | 8 à 9 |
    | France | +33 | 9 |
    | Royaume-Uni | +44 | 10 |
    | États-Unis / Canada | +1 | 10 |

    Mettez cette liste dans `src/content/countries.ts`. En production, la validation finale du numéro peut s'appuyer sur `libphonenumber-js` (version `min`) plutôt que sur ce tableau.
  - **Champ numéro** : `type="tel"`, `inputMode="numeric"`, `pattern="[0-9]*"`, `autoComplete="tel-national"` et `maxLength` égal au maximum du pays. À chaque frappe ou collage : `value.replace(/\D/g, '')`. Le placeholder est un exemple de numéro du pays (`812345678` pour la RDC). Changer de pays vide le champ.
  - **Aide sous le champ** : « Chiffres uniquement, sans le 0 du début. » Si le champ a perdu le focus et que le numéro est incomplet, l'aide passe en rouge `#B42318`, avec une bordure rouge : « Numéro incomplet : 9 chiffres attendus après +243. »
- **Canal e-mail**, libellé « Adresse e-mail » : `type="email"`, `inputMode="email"`, `autoComplete="email"` et le placeholder `vous@exemple.com`.
  - Regex : `/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/`, appliquée à la valeur sans les espaces autour.
  - Erreur affichée après la perte de focus : « Cette adresse e-mail n'est pas valide. Exemple : nom@exemple.com » (`role="alert"`).
- **Connexion uniquement** : case cochée par défaut « Rester connecté sur cet appareil ».
- **Bouton principal** « Recevoir mon code → » : pilule de 56 px, fond `navy`, survol `glory`, flèche qui avance de 3 px. Il est **désactivé** (fond `#C9CDD6`) tant que l'identifiant n'est pas valide et, pour la création, tant qu'aucun profil n'est choisi.
- **Création uniquement**, sous le bouton : « En continuant, vous acceptez les conditions d'utilisation et la politique de confidentialité du CALI. » Les deux mentions sont des liens.
- **Bas du formulaire**, après un filet : « Pas encore de compte ? **Créer un compte** » ou « Vous avez déjà un compte ? **Se connecter** ».

### 5.3 Étape `otp`

- Lien retour « ← Modifier le numéro » ou « ← Modifier l'e-mail ».
- Titre : « Saisissez votre code ». Texte : « Nous avons envoyé un code à 6 chiffres par SMS au **+243 812345678**. » Pour l'e-mail : « … à **adresse** ».
- **6 cases** de 60 px de haut, qui affichent les chiffres. Elles reposent sur **un seul `<input>` invisible** placé par-dessus (`autoComplete="one-time-code"`, `inputMode="numeric"`, `maxLength={6}`, chiffres seulement). Ce choix garde le remplissage automatique du SMS sur iOS et Android, ainsi que le collage. La case en cours a une bordure `glory` et un halo. Une case remplie a une bordure `navy` et un fond `mist`. Sur Android, ajouter si possible la WebOTP API (`navigator.credentials.get({ otp })`) quand elle est disponible.
- « Vous n'avez rien reçu ? Renvoyer le code dans 0:45 » : compte à rebours de 45 s, puis lien actif. Le renvoi se fait sur le même canal.
- Bouton désactivé tant que les 6 chiffres ne sont pas saisis :
  - connexion : « Se connecter → » ;
  - création : « Vérifier et continuer → », qui mène à l'étape `info`.
- Mention : « Le code expire au bout de 10 minutes. Ne le communiquez à personne, même à un membre du CALI. »
- Pour la création, l'indicateur d'étapes reste sur l'étape 1.

### 5.4 Étape `info` (création, étape 2)

- Titre : « Faisons connaissance ». Texte : « **{identifiant}** est vérifié. Ces informations figureront sur vos attestations et votre certificat. » L'indicateur d'étapes passe à l'étape 2 (deux barres or).
- Champs (labels au-dessus, hauteur de 54 px, coins de 12 px) :
  - Prénom (obligatoire), `autoComplete="given-name"`
  - Nom (obligatoire), `autoComplete="family-name"`
  - Post-nom, avec la mention « · facultatif »
  - Date de naissance : `fieldset` avec 3 listes dans une grille de proportions `0.8fr 1.4fr 1fr`. Jour (1 à 31), mois (janvier à décembre, en toutes lettres) et année (de l'année courante moins 4 à 1940). Refuser une date impossible, comme le 31 février.
  - Commune de résidence : une liste groupée **Kinshasa** (Bandalungwa, Barumbu, Bumbu, Gombe, Kalamu, Kasa-Vubu, Kimbanseke, Kinshasa, Kintambo, Kisenso, Lemba, Limete, Lingwala, Makala, Maluku, Masina, Matete, Mont-Ngafula, Ndjili, Ngaba, Ngaliema, Ngiri-Ngiri, Nsele, Selembao), **Lubumbashi** (Annexe, Kamalondo, Kampemba, Katuba, Kenya, Lubumbashi, Rwashi), puis **Ailleurs** (« Autre ville »). À placer dans `src/content/communes.ts`.
- Toutes les listes ont un chevron personnalisé **à 16 px de la bordure** (`appearance: none` et une icône positionnée), jamais collé au bord.
- Bouton « Créer mon compte → », désactivé tant qu'un champ obligatoire manque.

## 6. Validation (Zod et React Hook Form)

```ts
const phone = (min: number, max: number) =>
  z.string().regex(/^\d+$/, 'Chiffres uniquement').min(min).max(max);

export const identifierSchema = z.discriminatedUnion('channel', [
  z.object({ channel: z.literal('sms'), country: z.string(), phone: z.string() }), // longueur vérifiée selon le pays
  z.object({ channel: z.literal('email'), email: z.string().trim().regex(EMAIL_RE) }),
]);
export const otpSchema = z.object({ code: z.string().regex(/^\d{6}$/) });
export const profileSchema = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  postName: z.string().trim().max(60).optional(),
  birthDate: z.string(), // assemblée au format AAAA-MM-JJ, puis vérifiée comme date réelle
  commune: z.string().min(1),
});
```

Les messages d'erreur se trouvent dans les fichiers `next-intl` (FR et EN), avec les textes cités plus haut.

## 7. API (à brancher, données factices pour l'instant)

Routes serveur, sans aucun secret côté client :

| Route | Corps | Effet |
| --- | --- | --- |
| `POST /api/auth/otp/send` | `{ channel, destination, purpose: 'login' \| 'signup', profile? }` | Génère et envoie le code. Répond `{ requestId, resendIn: 45 }`. |
| `POST /api/auth/otp/verify` | `{ requestId, code }` | Connexion : ouvre la session. Création : renvoie un jeton d'inscription de courte durée. |
| `POST /api/auth/register` | `{ token, firstName, lastName, postName?, birthDate, commune }` | Crée le compte, ouvre la session et renvoie l'URL de l'espace du profil. |

Règles de sécurité à respecter :

- Code à 6 chiffres, stocké **haché**, valable 10 minutes, **5 essais maximum**, puis un nouveau code est nécessaire.
- Limiter le débit par destination et par IP (par exemple 3 envois par tranche de 10 minutes), et attendre 45 s entre deux renvois.
- Ne jamais révéler si un numéro ou un e-mail possède déjà un compte. Si une connexion vise un identifiant inconnu, afficher le même écran OTP. Si une création vise un identifiant existant, ouvrir la session après la vérification.
- La session se fait par cookie `httpOnly`, `secure`, `sameSite=lax`. « Rester connecté » allonge sa durée (par exemple 30 jours au lieu de la session du navigateur).
- Le profil **Formateur** devra être validé par le CALI avant d'accéder à son espace. Prévoir un statut `en_attente`, à confirmer avec le client.
- Prestataires SMS et e-mail : **à confirmer avec le client**. Prévoir une interface `OtpSender` avec une implémentation factice qui affiche le code dans la console en développement.

## 8. Accessibilité et qualité

- `h1` unique par écran, labels reliés aux champs, `fieldset` et `legend` pour le profil et la date, `aria-pressed` ou `aria-checked` sur les cartes, `aria-expanded` sur le sélecteur de pays.
- Le focus va au premier champ à chaque changement d'étape. Les erreurs sont annoncées (`role="alert"`). Les cibles tactiles font au moins 44 px.
- Animation d'apparition de chaque étape (montée de 16 px en 0,7 s), désactivée si `prefers-reduced-motion`.
- Le mobile passe en premier : la page doit tenir sur 390 px sans défilement horizontal. Le clavier numérique s'ouvre pour le téléphone et le code.

## 9. Tests à écrire

- Le champ numéro refuse les lettres et les espaces, et un collage de « +243 81 234 5678 » ne garde que les chiffres.
- Le bouton « Recevoir mon code » reste désactivé tant que le numéro ou l'e-mail est invalide, ou, pour la création, tant qu'aucun profil n'est choisi.
- Changer de pays vide le numéro et change la longueur attendue.
- Le code n'accepte que 6 chiffres, et le collage d'un code complet fonctionne.
- La création ne passe à l'étape 2 qu'après un code valide. Le post-nom est facultatif, et une date impossible est refusée.
- Aucune occurrence du texte « myCALI » dans le code ni dans les messages.
