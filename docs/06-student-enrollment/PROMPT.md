# Module 06 · Inscription à un programme (Apprenant)

> Prompt pour Claude Code. Il s'appuie sur le module 03 (socle de style monday.com, `AppHeader`, composants `ui/`, tokens, route vide `/apprenant/inscription`) et sur les modules 04 et 05. Ne touchez pas aux autres pages, sauf les deux corrections de l'accueil du §11.

> ## Périmètre
>
> - **À faire** :
>   - le parcours d'inscription d'un apprenant dont le level est déjà accordé, de la session jusqu'à la confirmation, sur ordinateur et sur mobile ;
>   - la réservation de place pendant 20 minutes ;
>   - le paiement par mobile money ou carte Visa, à travers une couche prestataire ;
>   - le reçu, et le statut « En attente d'affectation ».
> - **Hors périmètre** :
>   - la réservation et le paiement du test de niveau (module à venir) ;
>   - l'attribution du level et l'affectation dans une classe et une salle, qui relèvent du futur espace Administration (prévoyez seulement le point d'entrée, §7) ;
>   - la page Paiements et reçus ;
>   - les coupons de réduction : il n'y en a pas.

## 0. Méthode

1. Relisez `docs/03-layout-student-home/design/principes-ui-espace.md` : ce sont les règles UI de tous les espaces.
2. **Proposez un plan avant de coder**. Il doit couvrir :
   - les fichiers ;
   - le modèle de données ;
   - la réservation de place et sa concurrence ;
   - la couche de paiement et les webhooks.

   Attendez la validation avant de coder.
3. Réutilisez les tokens et les composants existants. N'ajoutez une couleur que si elle est listée au §2.
4. À la fin, `npm run build` et le lint doivent passer, et les tests du §8 aussi. Listez les fichiers touchés et les écarts avec les captures.

## 1. Le dossier `design/`

| Élément | Contenu |
| --- | --- |
| `apercu-inscription-v1.pdf` | Aperçu validé par le client. |
| `captures/` | La référence visuelle, sur ordinateur (`ordi-…`, 1440 px) et sur mobile (`mobile-…`, 390 px), avec 6 écrans pour chacun : `1-session`, `2-campus`, `3-creneau`, `4-paiement`, `5-attente`, `6-confirmation`. |
| `maquettes/` | `InscriptionApprenant.dc.html` et `InscriptionApprenantMobile.dc.html`. La prop `etape` ne sert qu'à la démo. Les fichiers `AccueilApprenant*-maj.dc.html` montrent l'accueil corrigé (§11). |

## 2. Tokens ajoutés

| Token | Valeur | Usage |
| --- | --- | --- |
| `availability-ok` | fond `#E6F6EF`, texte `#00754A` | « 24 places », « Inscriptions ouvertes » |
| `availability-few` | fond `#FDF1E1`, texte `#9A5B00` | Peu de places (≤ 5, configurable) |
| `availability-full` | fond `#F3F4F8`, texte `#8A90A0` ; option à 55 % d'opacité, non cliquable | « Complet » |
| `hold-banner` | fond `#F4EEDF`, texte `#7A5F2A` | Bandeau « Votre place est gardée pendant 19:42 » |
| `option-selected` | bordure `#0D132D` 1 px + ombre interne 1 px `#0D132D`, fond `#F8F9FC` | Option choisie (session, campus, créneau, moyen de paiement, opérateur) |
| `step-done` | `#00A86B` | Étape terminée : rond avec une coche, et le trait vers l'étape suivante |
| `status-pending-assignment` | fond `#F2A33A`, texte blanc | Pastille « En attente d'affectation » |

Les vignettes des opérateurs sont des carrés de 30 px avec l'initiale, sur la couleur de l'opérateur : M-Pesa `#E60000`, Orange Money `#FF7900`, Airtel Money `#ED1C24`, Afrimoney `#6A2C91`. Si le prestataire fournit les logos officiels, utilisez-les à la place.

## 3. Routes

- `/[locale]/apprenant/inscription?programme=[id]&session=[id]` : la page du parcours. L'étape est dans l'URL : `&etape=session|campus|creneau|paiement`. Le bouton Retour du navigateur revient à l'étape précédente.
- `/[locale]/apprenant/inscription/paiement/[paymentId]` : l'attente de confirmation du mobile money, et le retour de la page carte.
- `/[locale]/apprenant/inscription/confirmation/[inscriptionId]` : la confirmation.
- L'accueil (cas « sans programme ») envoie déjà vers la première route avec le bouton « S'inscrire ».
- Dans la sidebar, « Accueil » reste actif. Header (`AppHeader`) : titre « Inscription », sous-titre « CALI Classic English · Level 3 · Session de février 2027 ».
- Sur mobile, le header devient : bouton retour, « Inscription » et « Programme · Level », puis « Étape n sur 4 · Nom » avec une barre de 4 segments. La barre d'onglets est remplacée par une barre fixe : « Total 305 $ » et le bouton principal.

## 4. Conditions d'accès

- **Level** : l'apprenant ne choisit **jamais** son level. L'administration l'accorde après le test de niveau (`LevelGrant`). Le parcours utilise le dernier level accordé pour ce programme, qui n'a pas encore d'inscription payée.
- **Sans level accordé** : n'affichez pas le parcours. Affichez un état vide : « Passez d'abord le test de niveau. L'administration vous accordera votre level. » Le bouton « Réserver le test de niveau » mène à une route vide (module à venir).
- **Déjà inscrit** à ce programme pour cette session : redirigez vers la confirmation existante.
- **Réservation en cours** non expirée : reprenez le parcours à l'étape Paiement, avec le temps restant.

## 5. Le parcours (de haut en bas)

Sur ordinateur, une carte « barre d'étapes » s'affiche en haut. En dessous, deux colonnes : l'étape (flexible) et le **Récapitulatif** (320 px, collant). Le Récapitulatif contient Programme, Level, Session, Campus et Créneau (« — » tant que ce n'est pas choisi), puis les frais du niveau, le total et la mention « Paiement unique, en dollars américains. »

La barre d'étapes affiche 4 étapes. On peut revenir à une étape terminée en cliquant dessus, mais plus une fois le paiement lancé. En bas de la carte se trouvent « Retour » (contour) et « Continuer » (navy). Sur mobile, ces actions sont dans la barre fixe.

1. **Session**
   - Fiche du programme : le nom en or foncé, le level en grand, « 8 niveaux : Foundation, puis Level 1 à 7 · 10 semaines par niveau », et une étiquette « Level accordé le 5 déc. 2026 ».
   - Puis une liste radio des sessions dont les inscriptions sont ouvertes : nom, dates, « 10 semaines », et la pastille `availability-ok`.
2. **Ville et campus**
   - Un sélecteur segmenté : Kinshasa ou Lubumbashi. Il ne montre que les villes qui ont un campus ouvert pour ce programme et cette session.
   - Puis des cartes radio, en 2 colonnes sur ordinateur et 1 sur mobile : « Campus de Gombe », l'adresse avec l'icône de repère or, et les places restantes. Un campus complet est désactivé.
   - Les campus : Gombe (81 bis, av. Goma), Limete (3, av. Saint Christophe, Bibliothèque urbaine), Pigeon (41, av. Kananga, ASCITECH), Kinkole (2, av. Mpongo, Nsele) à Kinshasa ; Lubumbashi (av. Tabora / Mama Yemo, imm. Hypnose).
   - Changer de ville efface le campus et le créneau choisis.
3. **Créneau**
   - Les vacations du campus pour la session, en lignes radio. Sur ordinateur : période (Matin, Après-midi, Soir), jours, heures, places. Sur mobile : heures en gras, puis « période · jours ».
   - États : `availability-ok`, `availability-few` ou `availability-full` (désactivé).
   - Sous la liste : « Votre classe et votre salle vous seront attribuées après le paiement. »
4. **Paiement**
   - Le bandeau `hold-banner` avec le compte à rebours (mm:ss).
   - Deux options : **Mobile money** et **Carte Visa**.
   - **Mobile money** :
     - une grille des opérateurs (4 colonnes sur ordinateur, 2 sur mobile) : M-Pesa (Vodacom), Orange Money, Airtel Money, Afrimoney (Africell) ;
     - puis le champ « Numéro [opérateur] » : un préfixe fixe « 🇨🇩 +243 » et le numéro (9 chiffres, sans le 0 initial), avec l'aide « Une demande de paiement arrivera sur ce téléphone. Validez-la avec votre code PIN. » ;
     - le bouton « Payer 305 $ ».
   - **Carte Visa** :
     - un encadré avec un bouclier : « Vous serez redirigé vers la page sécurisée de notre partenaire de paiement (3-D Secure). CALI ne voit jamais les numéros de votre carte. » ;
     - le bouton « Payer 305 $ par carte ».
     - **Aucun champ de carte n'est saisi chez CALI.**
5. **Attente (mobile money)**
   - Contenu centré :
     - une icône qui tourne ;
     - « Confirmez le paiement sur votre téléphone » ;
     - le montant, le numéro et l'opérateur ;
     - le compte à rebours.
   - Actions : « Vérifier le paiement » (navy) et « Changer de moyen de paiement » (contour). En dessous : « Rien reçu ? Vérifiez que votre téléphone est allumé et que le solde suffit. »
   - La page interroge le statut toutes les 3 s pendant 2 min, puis s'arrête. Le webhook reste la source de vérité. La page passe seule à la confirmation, ou à un message d'échec qui garde les choix et permet de réessayer.
6. **Confirmation**
   - Une coche verte, puis « Inscription confirmée ».
   - « Paiement de 305 $ reçu par [moyen]. Reçu n° CALI-2026-04821, aussi disponible dans Paiements et reçus. »
   - Une carte qui contient la pastille « En attente d'affectation » et le texte « L'administration vous affecte à une classe et une salle. Vous recevrez une notification, et le canal de votre classe apparaîtra dans Chats. »
   - Les boutons « Télécharger le reçu » et « Retour à l'accueil ».
   - Si l'affectation est déjà faite (affectation automatique), la carte affiche la classe, la salle et un lien vers le canal.

**Échecs et expiration**

- Paiement refusé ou annulé : un bandeau rouge clair en haut de l'étape Paiement, avec le motif du prestataire s'il est fourni et le bouton « Réessayer ».
- Réservation expirée : une modale qui dit « Votre place a été libérée », avec le bouton « Reprendre ». Il refait la réservation si une place est encore libre, sinon il ramène à l'étape Créneau.

## 6. Modèle de données et règles

Créez un service serveur `src/server/learner/enrollment.ts`, avec un mock `enrollment.mock.ts` qui reprend les données des maquettes :

```ts
type Money = { amount: number; currency: 'USD' };            // montant en cents côté base

type EnrollmentOffer = {                                     // tout ce qu'il faut pour l'étape 1
  program: { id: string; name: string; levelsLabel: string };
  grantedLevel: { id: string; label: string; grantedAt: string } | null;
  sessions: { id: string; name: string; start: string; end: string; weeks: number; open: boolean }[];
  price: Money;                                              // 305 USD par niveau pour Classic English
};

type CampusOption = { id: string; name: string; address: string; city: 'Kinshasa' | 'Lubumbashi' | string;
                      online?: boolean; remaining: number };
type SlotOption = { id: string; period: 'morning' | 'afternoon' | 'evening'; days: ('mon'|'tue'|'wed'|'thu'|'fri'|'sat')[];
                    start: string; end: string; remaining: number };   // 'HH:mm'

type Reservation = { id: string; learnerId: string; sessionId: string; levelId: string; campusId: string; slotId: string;
                     price: Money; expiresAt: string; status: 'held' | 'paid' | 'expired' | 'cancelled' };

type Payment = { id: string; reservationId: string; method: 'mobile_money' | 'card';
                 operator?: 'mpesa' | 'orange' | 'airtel' | 'afrimoney'; msisdn?: string;   // +243XXXXXXXXX
                 amount: Money; status: 'pending' | 'succeeded' | 'failed' | 'expired';
                 providerRef?: string; failureReason?: string; createdAt: string };

type Enrollment = { id: string; learnerId: string; programId: string; levelId: string; sessionId: string;
                    campusId: string; slotId: string; paymentId: string; receiptNumber: string;
                    status: 'pending_assignment' | 'en_cours' | 'suspendu' | 'acheve';
                    classId: string | null; roomName: string | null };
```

Règles, appliquées côté serveur :

- **Le prix vient toujours du serveur.** Il est dans `src/config/pricing.ts` (`CLASSIC_LEVEL_PRICE_USD = 305`). Le client n'envoie jamais de montant. Il n'y a pas de coupon.
- **Réservation** : elle est créée quand l'apprenant passe de l'étape Créneau à l'étape Paiement. Elle dure 20 minutes (`HOLD_MINUTES = 20`).
  - Les places restantes = la capacité du créneau − les inscriptions payées − les réservations `held` non expirées.
  - La création se fait dans une **transaction**, avec un verrou sur le créneau, pour qu'il n'y ait pas de surréservation.
  - Une seule réservation active par apprenant, programme et session : une nouvelle réservation remplace l'ancienne.
  - Une tâche, ou une vérification paresseuse à chaque lecture, fait passer les réservations dépassées à `expired`.
- **Paiement**
  - L'API du prestataire est isolée derrière une interface `PaymentProvider` :
    - `initMobileMoney({ operator, msisdn, amount, reference })` ;
    - `initCard({ amount, reference, returnUrl })`, qui renvoie une URL de redirection ;
    - `getStatus(ref)` ;
    - `verifyWebhook(req)`.
  - Codez une implémentation mock. L'agrégateur réel n'est pas encore choisi : prévoyez des variables d'environnement, et aucun secret dans le code.
  - **Idempotence** : il y a une seule `Payment` `pending` par réservation, et la référence envoyée au prestataire est l'id de la réservation.
  - Le **webhook** (`/api/payments/webhook`) vérifie la signature et met à jour la `Payment`. Si elle a réussi et que la réservation n'est pas expirée, il crée l'`Enrollment` `pending_assignment`, le reçu et la notification, et passe la réservation à `paid`. Il est rejouable sans effet en double.
  - Paiement réussi **après** l'expiration : honorez-le si une place est encore libre. Sinon, marquez le paiement « à rembourser » pour l'administration, et prévenez l'apprenant.
- **Numéro** : 9 chiffres après +243, sans 0 initial (`^[1-9]\d{8}$`). Ne bloquez pas sur les préfixes des opérateurs. Ils peuvent servir d'indice, dans `src/config/mobile-money.ts`, à confirmer.
- **Reçu** : son numéro est unique et séquentiel par année (`CALI-2026-04821`). Il est téléchargeable par une route protégée, et il sera listé dans le futur module Paiements et reçus.

## 7. Affectation (point d'entrée seulement)

- Après le paiement, l'inscription est `pending_assignment`. Créez une fonction `assignEnrollment(enrollmentId, { classId, roomName })`, appelée plus tard par l'espace Administration ou par la répartition automatique.
  - Elle passe l'inscription à `en_cours` (ou au statut prévu par la session).
  - Elle ajoute l'apprenant au canal de la classe (module 05), dont le nom suit la règle `programme-level-salle`.
  - Elle envoie une notification.
- Ajoutez `AUTO_ASSIGN = false` dans `src/config/enrollment.ts`. À `true`, le webhook appelle une stratégie `autoAssign(enrollment)`. Laissez-la non implémentée : elle renvoie `null`, ce qui laisse l'inscription en attente. L'algorithme de répartition viendra avec l'espace Administration.

## 8. Tests

Écrivez des tests unitaires pour :

- le calcul des places restantes ;
- l'expiration d'une réservation ;
- le remplacement d'une réservation active ;
- l'idempotence du webhook ;
- un paiement réussi après l'expiration ;
- la validation du numéro ;
- la condition « sans level accordé ».

## 9. i18n (`next-intl`)

Clés à ajouter, en français et en anglais :

- **Parcours et étapes** : `enroll.title`, `enroll.step.session`, `enroll.step.campus`, `enroll.step.slot`, `enroll.step.payment`, `enroll.stepOf` (« Étape {n} sur {total} · {name} »), `enroll.continue`, `enroll.back`
- **Session** : `enroll.levelGranted` (« Level accordé le {date} »), `enroll.levelNote`, `enroll.chooseSession`, `enroll.weeks`, `enroll.open`
- **Campus et créneau** : `enroll.cityCampus`, `enroll.cityCampusSub`, `enroll.campusOf` (« Campus de {name} »), `enroll.seats` (« {n, plural, one {# place} other {# places}} »), `enroll.full`, `enroll.slot`, `enroll.slotSub`, `enroll.period.morning|afternoon|evening`, `enroll.assignedLater`
- **Paiement** : `pay.title`, `pay.sub`, `pay.hold` (« Votre place est gardée pendant {time}… »), `pay.mobileMoney`, `pay.card`, `pay.operator`, `pay.number` (« Numéro {operator} »), `pay.numberHelp`, `pay.cardInfo`, `pay.payAmount` (« Payer {amount} »), `pay.payByCard`
- **Attente et échecs** : `pay.waitTitle`, `pay.waitText`, `pay.check`, `pay.change`, `pay.notReceived`, `pay.failed`, `pay.retry`, `pay.expiredTitle`, `pay.resume`
- **Confirmation** : `enroll.confirmed`, `enroll.paidBy`, `enroll.receipt`, `enroll.pendingAssignment`, `enroll.pendingText`, `enroll.downloadReceipt`, `enroll.backHome`
- **Récapitulatif et accès** : `recap.title`, `recap.fees`, `recap.total`, `recap.single`, `enroll.noLevel`, `enroll.bookTest`

Les montants sont formatés avec `Intl.NumberFormat` (USD), et les dates avec le fuseau du campus.

## 10. Accessibilité et rendu

- Chaque liste d'options est un `role="radiogroup"` avec des `role="radio"` et `aria-checked`, et la navigation au clavier se fait par les flèches. Une option complète a `aria-disabled` et sa raison dans le libellé.
- La barre d'étapes est une `<ol>`, avec `aria-current="step"` sur l'étape en cours.
- Le compte à rebours est annoncé seulement à 5 min et à 1 min (`aria-live="polite"`), pas chaque seconde.
- Les données des étapes sont chargées côté serveur. Les sélections, le compte à rebours et l'attente sont des client components.
- Prévoyez `loading.tsx` et `error.tsx`.

## 11. Corrections de l'accueil (module 03)

- Carte Classic English : la description devient « Huit niveaux, de Foundation au Level 7. Dix semaines par niveau. », et la ligne de frais « Par niveau : 305 $ ». Lisez ces valeurs dans la config ou les données, pas en dur.
- Tableau « Mes programmes » : ajoutez le statut `pending_assignment`, avec la pastille « En attente d'affectation » (`status-pending-assignment`). Les colonnes Classe, Campus et Salle affichent « — » tant que l'affectation n'est pas faite. L'accueil passe à l'état « inscrit » dès cette inscription.
- Les maquettes `AccueilApprenant*-maj.dc.html` montrent la carte corrigée.

## 12. Critères d'acceptation

- [ ] Sans level accordé, l'état « Passez d'abord le test de niveau » s'affiche. Avec un level, le parcours s'ouvre sur la bonne session.
- [ ] Les 4 étapes fonctionnent, sur ordinateur et sur mobile. L'étape est dans l'URL, et le récapitulatif se met à jour.
- [ ] Les campus et les créneaux complets sont désactivés, et les places restantes sont justes.
- [ ] La réservation de 20 min est faite dans une transaction, avec le compte à rebours, l'expiration et la reprise.
- [ ] Le mobile money (4 opérateurs, numéro validé, attente, vérification) et la carte Visa (redirection, retour) passent par `PaymentProvider`, avec le mock.
- [ ] Le webhook est signé et idempotent. Il crée l'inscription `pending_assignment`, le reçu et la notification.
- [ ] La confirmation affiche le reçu et « En attente d'affectation ». `assignEnrollment` est en place, et l'option `AUTO_ASSIGN` aussi.
- [ ] Les corrections de l'accueil du §11 sont faites.
- [ ] FR et EN, accessibilité du §10, tests du §8, `npm run build` et lint OK.
