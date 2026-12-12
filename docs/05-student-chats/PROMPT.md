# Module 05 · Page « Chats » de l'Apprenant

> Prompt pour Claude Code. Il s'appuie sur le module 03 (socle révisé de style monday.com, `AppHeader`, composants `ui/`, tokens) et sur le module 04 (tableaux, pastilles de statut). Ne touchez pas aux autres pages.

> ## Périmètre
>
> - **À faire** : la rubrique **Chats** de l'Apprenant (`/[locale]/apprenant/chats` et `/[locale]/apprenant/chats/[canal]`), sur ordinateur et sur mobile. Elle comprend les canaux, la conversation, les fils de réponses, les réactions, les pièces jointes, les non-lus et le temps réel.
> - **Hors périmètre** : la création des canaux et l'affectation des membres (le système et l'administration s'en chargent, côté back-office), la modération, les messages privés, et les espaces Formateur et Administration (ils réutiliseront ces composants plus tard).

## 0. Méthode

1. Relisez `docs/03-layout-student-home/design/principes-ui-espace.md` : ce sont les règles UI de tous les espaces.
2. **Proposez un plan avant de coder** : les fichiers, le modèle de données, la couche temps réel et les droits. Attendez la validation.
3. Réutilisez les tokens et les composants des modules 03 et 04. N'ajoutez une couleur que si elle est listée au §2.
4. À la fin, `npm run build` et le lint doivent passer. Listez les fichiers touchés et les écarts avec les captures.

## 1. Le dossier `design/`

| Élément | Contenu |
| --- | --- |
| `apercu-chats-v2.pdf` | Aperçu validé par le client. |
| `captures/` | La référence visuelle : `ordi-01` canal de classe avec le fil ouvert, `ordi-02` #général en lecture seule (1440 px) ; `mobile-01` liste des canaux, `mobile-02` conversation (390 px). |
| `maquettes/` | `Chats.dc.html` et `ChatsMobile.dc.html`, au même format que les modules 03 et 04. Les props `canal`, `filOuvert` et `ecran` ne servent qu'à la démo : en production, c'est l'URL et l'état qui décident. |

## 2. Tokens ajoutés

| Token | Valeur | Usage |
| --- | --- | --- |
| `unread-badge` | fond `#B2975E`, texte `#0D132D` | Compteur de non-lus (canal, sidebar, onglet mobile) |
| `new-messages-line` | trait `#B2975E`, texte `#7A5F2A` | Ligne « Nouveaux messages » |
| `system-message` | fond `#F4EEDF`, texte `#7A5F2A` | Notification du système dans le fil (changement de salle…) |
| `role-trainer` | fond `#E3E9F3`, texte `#0A3161` | Badge « Formateur » |
| `role-admin` | fond `#0D132D`, texte blanc | Badge « Administration » |
| `role-me` | fond `#F4EEDF`, texte `#7A5F2A` | Badge « Vous » |
| `reaction-mine` | bordure `#0A3161`, fond `#EEF2F8` | Réaction que j'ai posée |
| `tag-suspended` | fond `#FDF1E1`, texte `#9A5B00` | Repère « Suspendu » sous un canal |

## 3. Les canaux : règles métier

- **Création automatique** : le système crée un canal par **classe**. Il y ajoute les apprenants inscrits, et l'administration y ajoute le formateur. Il existe aussi un canal **#général**, dont tout le monde est membre.
- **Nom du canal** = `programme-level-salle`, en minuscules, sans accents ni espaces (slug). Exemples : `classic-level-3-boston`, `powerenglish-level-2-houston`, `classic-foundation-sanpedro`.
  - Les salles CALI portent des noms de villes américaines (Boston, Chicago, San Pedro…). Une salle reçoit plusieurs classes de programmes et de levels différents : programme + level + salle rend le nom unique.
  - ⚠️ **À confirmer par l'école** : deux classes du même programme et du même level dans la même salle, à des vacations différentes. En attendant, si le slug existe déjà pour une session active, ajoutez le suffixe de vacation (`classic-level-3-boston-matin`). Mettez cette règle dans `src/config/chat.ts` (`CHANNEL_NAME_PATTERN`, `ON_COLLISION = 'append-vacation'`).
  - Le nom est fixé à la création. Un changement de salle ponctuel ne renomme pas le canal : il produit une notification système dans le fil.
- **Sous-titre d'un canal** : « Salle Boston · Gombe ». Dans l'en-tête de la conversation : « Classic English · Level 3 · Salle Boston · Campus de Gombe ».
- **Groupes dans la liste** :
  1. **Général** : #général (icône mégaphone) ;
  2. **Mes classes** : les canaux des inscriptions en cours ou suspendues (repère « Suspendu ») ;
  3. **Archivés** : les canaux des niveaux achevés (icône cadenas, texte grisé, repère « Archivé »), en **lecture seule**.
- **Droits** (dans `src/config/chat.ts`, à confirmer par l'école) :
  - `#général` : seule l'administration publie. L'apprenant peut **réagir**, mais pas écrire ni répondre en fil. La zone d'écriture est remplacée par la mention « Seule l'administration publie dans #général. Vous pouvez réagir aux annonces. »
  - Canal de classe : les membres écrivent, répondent en fil, réagissent et envoient des pièces jointes (`STUDENT_ATTACHMENTS = true`).
  - Canal suspendu : lecture et écriture comme d'habitude (à confirmer : `SUSPENDED_WRITABLE = true`).
  - Canal archivé : lecture seule, sans réactions.
  - **Pas de messages privés** (`DIRECT_MESSAGES = false`).
- Le contrôle des droits se fait **côté serveur** à chaque action. L'interface ne fait que refléter ces droits.

## 4. Routes et navigation

- `/apprenant/chats` ouvre, sur ordinateur, le premier canal de classe avec des non-lus, sinon #général. Sur mobile, cette route affiche la **liste des canaux**.
- `/apprenant/chats/[canal]` ouvre la conversation (le slug est dans l'URL). `?fil=[messageId]` ouvre le fil de discussion à droite (sur mobile, en plein écran).
- « Chats » reste actif dans la navigation. Son compteur (sidebar et onglet mobile) = la somme des non-lus de tous les canaux.
- **Header** (`AppHeader`) : titre « Chats », sous-titre « Les canaux de vos classes et de l'école ».
- Le bloc Annonces de l'accueil (module 03) renvoie vers le message concerné : `/apprenant/chats/[canal]#m-[messageId]`.

## 5. Mise en page

### 5.1 Ordinateur (une carte de hauteur `calc(100vh - 67px - 40px)`, trois colonnes)

1. **Canaux** (272 px, bordure droite) : titre « Canaux », champ « Rechercher un canal » (filtre local sur le nom et la salle), puis les groupes repliables par chevron. Une ligne = icône (# / mégaphone / cadenas), nom (ellipse), et en dessous « Salle · Campus » + repère éventuel ; compteur de non-lus à droite. Canal actif : fond `nav-active` et trait or à gauche, comme la sidebar. Nom en 600 si non-lus. En bas, la note : « Les canaux sont créés par CALI : un par classe, nommé programme-level-salle. Vous rejoignez le vôtre à l'inscription. »
2. **Conversation** (flexible) :
   - En-tête de 60 px : `#nom`, sous-titre, bouton membres (icône + nombre ; ouvre la liste des membres en panneau), épinglés, recherche dans le canal.
   - Messages, avec défilement : séparateurs de jour (« Lundi 7 décembre », « Hier », « Aujourd'hui »), ligne « Nouveaux messages » au premier non-lu, messages regroupés par auteur s'ils se suivent de moins de 5 min.
   - Un message = avatar (initiales, couleur stable par personne), nom, badge de rôle, heure, texte, pièces jointes (carte : icône de type, nom, type · taille), réactions (pastilles avec compteur), lien de fil « 3 réponses · dernière à 10:05 » avec les avatars des répondants.
   - Au survol d'un message : petite barre d'actions (réagir, répondre en fil).
   - Notifications système centrées (fond `system-message`, icône cloche).
   - Zone d'écriture : champ multiligne « Écrire dans #nom », barre gras / italique / lien / pièce jointe / émoji, bouton d'envoi navy. Entrée envoie, Maj+Entrée va à la ligne.
3. **Fil de discussion** (340 px, bordure gauche, fermable) : en-tête « Fil de discussion » + `#nom`, message d'origine, « n réponses », les réponses, et une zone d'écriture « Répondre… ».

### 5.2 Mobile

- **Écran liste** : header mobile habituel (sceau, « Chats », notifications, aide), recherche, groupes. Une ligne = carré de 40 px avec l'icône (navy plein pour #général), `#nom` en ellipse + heure, puis repère éventuel + dernier message (« Auteur : texte ») + compteur.
- **Écran conversation** : en-tête avec retour, `#nom`, « 19 membres · Salle Boston · Gombe », membres et recherche. La barre d'onglets est masquée et remplacée par la zone d'écriture (pièce jointe, émoji, envoi).
- Le fil s'ouvre en plein écran avec un bouton retour.

## 6. Modèle de données

Service serveur `src/server/learner/chats.ts`, avec un adaptateur de démonstration `chats.mock.ts` qui reprend les données des maquettes :

```ts
type ChannelKind = 'general' | 'class';
type ChannelState = 'active' | 'suspended' | 'archived';
type Role = 'learner' | 'trainer' | 'admin';

type ChannelSummary = {
  id: string; slug: string; kind: ChannelKind; state: ChannelState;
  program: string | null; level: string | null;
  room: string | null; campus: string | null; city: string | null;
  memberCount: number; unreadCount: number; lastReadMessageId: string | null;
  lastMessage: { authorName: string; text: string; createdAt: string } | null;
  permissions: { canPost: boolean; canReply: boolean; canReact: boolean; canAttach: boolean };
};

type Attachment = { id: string; name: string; mimeType: string; size: number; url: string };

type Message = {
  id: string; channelId: string; parentId: string | null;        // parentId = réponse en fil
  type: 'user' | 'system';
  author: { id: string; name: string; initials: string; role: Role; isMe: boolean } | null;
  text: string;                                                   // texte simple + gras / italique / liens
  attachments: Attachment[];
  reactions: { emoji: string; count: number; mine: boolean }[];
  thread: { replyCount: number; lastReplyAt: string; participants: { initials: string }[] } | null;
  createdAt: string; editedAt: string | null;
};
```

Fonctions du service : `listChannels()`, `getChannel(slug)`, `listMessages(channelId, { before?, limit: 50 })`, `listThread(messageId)`, `postMessage(channelId, { text, parentId?, attachmentIds })`, `toggleReaction(messageId, emoji)`, `markRead(channelId, messageId)`, `uploadAttachment(file)`, `listMembers(channelId)`.

## 7. Temps réel et non-lus

- Isolez le transport derrière une interface `ChatRealtime` (`subscribe(channelIds, onEvent)`), avec une implémentation mock. Proposez dans le plan la technique réelle (WebSocket ou SSE selon le backend) ; n'en codez qu'une.
- Événements : `message.created`, `message.updated`, `reaction.updated`, `thread.updated`, `channel.updated` (état, membres), `unread.updated`.
- Envoi **optimiste** : le message apparaît tout de suite, grisé, puis confirmé ; en cas d'échec, mention « Non envoyé · Réessayer ».
- **Lu** : quand le bas de la conversation est visible et l'onglet actif, appelez `markRead` (avec un délai court). La ligne « Nouveaux messages » reste jusqu'au changement de canal.
- Défilement : chargement des messages plus anciens en remontant (50 par page), sans saut de position. À l'arrivée d'un message, défilez en bas seulement si l'utilisateur y est déjà ; sinon, affichez une pastille « Nouveaux messages ↓ ».

## 8. Pièces jointes

- Types acceptés : PDF, images (JPG, PNG, WebP), documents Office. Taille max dans `src/config/chat.ts` (`MAX_ATTACHMENT_MB = 10`, à confirmer).
- L'envoi passe par une route serveur protégée. Le téléchargement aussi : la route vérifie que l'apprenant est membre du canal, puis renvoie le fichier ou une URL signée de courte durée.
- Les images s'affichent en vignette ; les autres fichiers en carte (cf. maquette).

## 9. i18n (`next-intl`)

Clés à ajouter, en français et en anglais :

- **Page et liste** : `chats.title`, `chats.subtitle`, `chats.channels`, `chats.search`, `chats.group.general`, `chats.group.classes`, `chats.group.archived`, `chats.tag.suspended`, `chats.tag.archived`, `chats.footnote`, `chats.everyone` (« Toute l'école »)
- **Conversation** : `chats.members` (« {n} membres »), `chats.pinned`, `chats.searchIn`, `chats.today`, `chats.yesterday`, `chats.newMessages`, `chats.writeIn` (« Écrire dans #{name} »), `chats.send`, `chats.readOnlyGeneral`, `chats.readOnlyArchived`, `chats.notSent`, `chats.retry`
- **Fil** : `chats.thread`, `chats.replies` (« {n, plural, one {# réponse} other {# réponses}} »), `chats.lastReply` (« dernière à {time} »), `chats.reply`
- **Rôles** : `role.trainer`, `role.admin`, `role.me`
- **Pièces jointes** : `chats.attach`, `chats.attachTooLarge`, `chats.attachType`

Les noms de canaux ne se traduisent pas. Les dates et heures suivent la langue et le fuseau du campus.

## 10. Rendu et performance

- La page est un **server component** qui charge la liste des canaux et la première page de messages. Sont des client components : la liste (filtre, compteurs en direct), la conversation (défilement, temps réel, envoi), le fil, la zone d'écriture.
- Virtualisez la liste des messages au-delà de 200 messages.
- `loading.tsx` avec squelettes (liste + messages) et `error.tsx` sobre.

## 11. Accessibilité

- La liste des messages est un `role="log"` avec `aria-live="polite"` pour les nouveaux messages. Chaque message est un `<article>` avec l'auteur, le rôle et l'heure lisibles.
- Les réactions sont des boutons avec `aria-pressed` et un libellé (« J'aime, 12 personnes, dont vous »).
- Les compteurs de non-lus ont un libellé (« 9 messages non lus »).
- Le fil s'ouvre en panneau avec focus dessus ; Échap le ferme et rend le focus au lien « 3 réponses ».
- Focus visible : anneau de 2 px `glory`.

## 12. Liens avec les autres modules

- Le module 04 (« Mes cours ») affiche une classe sous la forme « Classe 3B ». Pour rester cohérent avec les canaux, affichez désormais la **salle** (« Salle Boston ») partout où la classe est nommée, si la donnée existe. Signalez les endroits concernés dans votre plan, sans les modifier sans validation.

## 13. Critères d'acceptation

- [ ] Les canaux sont groupés (Général, Mes classes, Archivés), nommés `programme-level-salle`, avec salle, campus, repère d'état et non-lus.
- [ ] Le canal et le fil ouverts sont dans l'URL ; mobile : liste → conversation → fil, avec retour.
- [ ] Messages : jours, « Nouveaux messages », rôles, pièces jointes, réactions, fils, notifications système.
- [ ] Envoi optimiste, temps réel par l'interface `ChatRealtime`, non-lus mis à jour (canal, sidebar, onglet mobile).
- [ ] Droits respectés côté serveur : #général lecture seule (réactions seules), archivés en lecture seule, pas de messages privés ; règles dans `src/config/chat.ts`.
- [ ] Pièces jointes envoyées et téléchargées par des routes protégées.
- [ ] FR et EN, fuseau du campus, accessibilité du §11, `npm run build` et lint OK.
