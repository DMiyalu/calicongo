# API d'authentification : ce que le site utilise

Le contrat de référence est celui de l'API. En cas de doute, l'ordre de priorité est le suivant :

1. le Swagger (`http://localhost:4000/api/docs`, JSON sur `/api/docs-json`) ;
2. le document de l'équipe backend « Brancher le site CALI (Next.js) sur l'API », état au 12 décembre 2026 ;
3. ce fichier, qui résume l'usage du site et ses écarts volontaires.

L'ancien contrat proposé par le front (`/auth/otp/send`, `/auth/otp/verify`, `/auth/register`) est abandonné.

## Où est le code

| Fichier | Rôle |
|---|---|
| `src/lib/server/auth-api.ts` | Client HTTP (`httpAuthApi`) et maquette (`mockAuthApi`) sur la même interface |
| `src/lib/actions/auth.ts` | Server actions : parcours de connexion et de création de compte |
| `src/lib/session.ts` | Cookie signé du site `cali_web_session` (`__Host-` en production) |
| `src/lib/server/space.ts` | `getShellUser` lit `GET /me` |
| `src/app/api/session/expired/route.ts` | Efface le cookie du site quand l'API a fermé la session |

`API_URL` contient le préfixe complet : `http://localhost:4000/api/v1` en local. Quand `API_URL` est absent, la maquette prend le relais. Elle ne vérifie que le format, et tout code de 6 chiffres passe.

## Règles

- L'API est appelée **par le serveur Next.js uniquement**, jamais depuis le navigateur.
- La session de l'API est la paire `cali_session=…` (ou `__Host-cali_session=…`) de son `Set-Cookie`.
  - Elle est rangée dans le champ `token` du cookie signé du site, puis renvoyée dans l'en-tête `Cookie`.
  - Elle ne va jamais au navigateur.
  - Le cookie du site porte un autre nom (`cali_web_session`), car les cookies de `localhost` sont partagés entre les ports.
- Les erreurs sont au format RFC 9457 (`application/problem+json`). Le site décide **sur le champ `code`** seulement, jamais sur `detail`. Un code inconnu ou une réponse 5xx donne `unavailable`.
- Les corps sont stricts : aucune clé en trop. Un champ facultatif vide n'est pas envoyé (`null` et `""` sont refusés).

## Routes appelées

| Parcours | Route | Corps |
|---|---|---|
| Inscription, envoi du code | `POST /auth/signup/code` | `{ phone }` ou `{ email }` |
| Inscription, vérification | `POST /auth/signup/verify` | contact + `{ code }` |
| Inscription, création | `POST /auth/signup/complete` | `{ signupToken, firstName, lastName }` |
| Inscription, fiche | `PATCH /me/students/{id}` | `birthDate`, `postName?`, `city?`, `commune?` |
| Connexion, envoi du code | `POST /auth/login/code` | `{ identifier }` |
| Connexion, vérification | `POST /auth/login/code/verify` | `{ identifier, code }` |
| Rôle et identité | `GET /me` | aucun |
| Identifiant oublié | `POST /auth/identifier/recover` | `{ phone }` ou `{ email }` |
| Lien de confirmation d'e-mail | `POST /auth/email/verify` | `{ token }` |
| Déconnexion | `POST /auth/logout` | aucun |

Réponses de `signup/verify` :

- `verified` : le `signupToken` est gardé 15 minutes dans un cookie signé.
- `existing` : le site affiche l'identifiant CALI et un lien vers la connexion. **Aucune session n'est ouverte.**

## Correspondance des erreurs

| `code` de l'API | Erreur du site |
|---|---|
| `VALIDATION_FAILED` | `phone` ou `email` à l'envoi d'un code vers un contact, sinon `invalid` |
| `OTP_INVALID` | `code` |
| `OTP_EXPIRED`, `TOKEN_INVALID` | `expired` (`linkExpired` pour les liens reçus par e-mail) |
| `UNAUTHENTICATED` | retour à la connexion via `/api/session/expired` |
| `FORBIDDEN` | `forbidden` |
| `CONTACT_TAKEN` | `contactTaken` |
| `RATE_LIMITED` | `tooMany`, avec le délai `retryAfter` |
| `INTERNAL`, inconnu, réseau | `unavailable` (la session est gardée) |

## Espace ouvert après connexion

Le rôle de l'espace est lu dans `GET /me`, champ `roles` :

| Rôle | Espace |
|---|---|
| `STUDENT` avec une fiche (`student` non nul) | `apprenant` |
| `TEACHER` | `formateur` |
| `COMPANY` | `entreprise` |
| Parent (`STUDENT` sans fiche) ou personnel | Aucun espace : erreur `noSpace`, puis `POST /auth/logout` |

## Écarts volontaires

- **Pas de mot de passe.** La règle métier reste « code uniquement » (docs/login/PROMPT.md). Les routes suivantes existent mais ne sont pas branchées : `login/password`, `password/forgot`, `password/reset` et `PUT /me/password`.
- **Formateur et Entreprise / tuteur** ne peuvent pas encore créer leur compte. Leurs cartes sont visibles mais désactivées (« Bientôt disponible »). Seul « Apprenant » s'inscrit, en `accountType` par défaut (`student`).

## Questions ouvertes pour le backend

1. **Limites par adresse IP.** Tous les appels viennent du serveur Next.js : les visiteurs partagent les mêmes limites (5 connexions par minute, 20 codes par heure pour tout le site). Il faut définir comment transmettre l'adresse du visiteur. Le site n'ajoute pas `X-Forwarded-For` de son propre chef.
2. **Formateur et entreprise.** Comment ces comptes sont-ils créés ? Faut-il un statut « en attente » ?
3. **Comptes parents.** Faut-il un espace « tuteur » sur le site ?
4. **Adresse de production** de l'API, avec le chemin `/api/v1`.
