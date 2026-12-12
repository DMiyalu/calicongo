# API d'authentification : contrat attendu par le site CALI

Ce document décrit les endpoints que le site web (Next.js) appelle pour la **connexion** et la **création de compte**. Le site est déjà branché sur ce contrat : il suffira de lui donner l'URL de base de l'API (`API_URL`). Merci de le respecter tel quel, ou de nous prévenir avant tout écart (nom de champ, code HTTP, code d'erreur).

- Version du contrat : 1.0 (12 décembre 2026)
- Côté site : `src/lib/server/auth-api.ts` (client) et `src/lib/server/auth-api.test.ts` (tests qui vérifient chaque requête décrite ici)

## 1. Vue d'ensemble

Connexion et création de compte se font **sans mot de passe**, avec un code à 6 chiffres envoyé par SMS ou par e-mail.

```
Connexion                               Création de compte
---------                               ------------------
POST /auth/otp/send  (purpose=login)    POST /auth/otp/send  (purpose=signup, role)
POST /auth/otp/verify                   POST /auth/otp/verify
  → status "authenticated"                → status "signup_required" (nouveau compte)
                                          → status "authenticated"   (compte déjà existant)
                                        POST /auth/register  (Bearer signupToken)
                                          → status "authenticated"

Déconnexion : POST /auth/logout  (Bearer accessToken)
```

| #   | Méthode et chemin        | Rôle                                            |
| --- | ------------------------ | ----------------------------------------------- |
| 1   | `POST /auth/otp/send`    | Générer et envoyer un code                      |
| 2   | `POST /auth/otp/verify`  | Vérifier le code, ouvrir la session ou autoriser l'inscription |
| 3   | `POST /auth/register`    | Créer le compte avec les informations personnelles |
| 4   | `POST /auth/logout`      | Révoquer le jeton d'accès                       |

## 2. Conventions

- **URL de base** : fournie par vous, par exemple `https://api.calicongo.org/v1`. Les chemins ci-dessous s'y ajoutent (`https://api.calicongo.org/v1/auth/otp/send`).
- **HTTPS obligatoire** en production.
- **Appels de serveur à serveur** : c'est le serveur Next.js qui appelle l'API, jamais le navigateur. Pas besoin de CORS. Les jetons ne sont jamais exposés au navigateur (le site les garde dans des cookies `httpOnly` signés).
- **JSON** en entrée et en sortie (`Content-Type: application/json`), noms de champs en **camelCase**.
- **Durées** en secondes (entiers).
- **Langue** : l'en-tête `Accept-Language: fr` ou `en` accompagne l'envoi du code. Merci de l'utiliser pour la langue du SMS ou de l'e-mail.
- **Délai** : le site abandonne un appel après **10 secondes**.
- **Erreurs** : tout code 4xx renvoie ce corps (le champ `message` est facultatif, pour vos journaux ; le site ne l'affiche pas) :

  ```json
  { "error": "invalid_code", "message": "Texte libre pour le débogage" }
  ```

  Les valeurs possibles de `error` sont listées pour chaque endpoint. Toute autre réponse (5xx, code inconnu, corps illisible, délai dépassé) est affichée comme « Service momentanément indisponible. Réessayez dans un instant. ».

## 3. Formats des données

| Donnée        | Format                                                                                              | Exemple            |
| ------------- | --------------------------------------------------------------------------------------------------- | ------------------ |
| `channel`     | `"sms"` ou `"email"`                                                                                | `"sms"`            |
| `destination` | Téléphone au format **E.164** (`+` indicatif + numéro, chiffres seulement), ou e-mail **en minuscules**, sans espaces | `"+243812345678"`, `"jean@cali.cd"` |
| `purpose`     | `"login"` (connexion) ou `"signup"` (création de compte)                                            | `"login"`          |
| `role`        | `"apprenant"`, `"formateur"` ou `"entreprise"`                                                      | `"apprenant"`      |
| `status`      | `"actif"`, ou `"en_attente"` pour un formateur pas encore validé par le CALI                        | `"actif"`          |
| `code`        | Exactement 6 chiffres (chaîne, garder les zéros en tête)                                            | `"042917"`         |
| `birthDate`   | `AAAA-MM-JJ`, date réelle, entre 1940 et l'année en cours moins 4                                   | `"2001-05-14"`     |

**Indicatifs acceptés par le site** : +243 (RDC), +242, +244, +260, +250, +257, +256, +27, +32, +33, +44, +1. Le site vérifie déjà la longueur du numéro pour chaque pays.

**Communes** (`commune`) : une des valeurs suivantes, ou `"autre"` si la personne habite ailleurs.

- Kinshasa : Bandalungwa, Barumbu, Bumbu, Gombe, Kalamu, Kasa-Vubu, Kimbanseke, Kinshasa, Kintambo, Kisenso, Lemba, Limete, Lingwala, Makala, Maluku, Masina, Matete, Mont-Ngafula, Ndjili, Ngaba, Ngaliema, Ngiri-Ngiri, Nsele, Selembao
- Lubumbashi : Annexe, Kamalondo, Kampemba, Katuba, Kenya, Lubumbashi, Rwashi

**Objet `user`** (renvoyé quand une session s'ouvre) :

```json
{ "id": "usr_8f3a2c", "role": "apprenant", "status": "actif" }
```

`id` est l'identifiant stable du compte. Le site s'en sert comme identifiant de session et choisit l'espace à ouvrir d'après `role`.

## 4. Endpoints

### 4.1 `POST /auth/otp/send` : envoyer un code

Génère un code à 6 chiffres et l'envoie par SMS ou par e-mail.

**Requête**

```http
POST /auth/otp/send
Content-Type: application/json
Accept-Language: fr
```

```json
{
  "purpose": "signup",
  "channel": "sms",
  "destination": "+243812345678",
  "role": "formateur"
}
```

| Champ         | Obligatoire              | Description                         |
| ------------- | ------------------------ | ----------------------------------- |
| `purpose`     | oui                      | `login` ou `signup`                 |
| `channel`     | oui                      | `sms` ou `email`                    |
| `destination` | oui                      | Voir les formats (section 3)        |
| `role`        | oui si `purpose=signup`  | Profil choisi. Absent pour `login`. |

**Réponse `200`**

```json
{ "requestId": "req_5b1e9d", "expiresIn": 600, "resendIn": 45 }
```

| Champ       | Description                                                                 |
| ----------- | --------------------------------------------------------------------------- |
| `requestId` | Identifiant opaque de la demande, à renvoyer avec le code (≤ 200 caractères) |
| `expiresIn` | Durée de validité du code (attendu : 600, soit 10 minutes)                  |
| `resendIn`  | Secondes avant que le site propose « Renvoyer le code » (attendu : 45)       |

Le bouton « Renvoyer le code » rappelle simplement cet endpoint avec le même corps. Un nouvel appel remplace le code précédent.

**Erreurs**

| HTTP | `error`               | Quand                                                       | Message affiché                                                  |
| ---- | --------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------- |
| 404  | `account_not_found`   | `purpose=login` et aucun compte pour cette destination      | « Aucun compte trouvé. Vérifiez la saisie ou créez un compte. »  |
| 422  | `invalid_destination` | Numéro ou e-mail refusé (format, numéro inexistant…)        | « Numéro invalide pour ce pays. » ou message e-mail invalide     |
| 422  | `validation_error`    | Autre champ manquant ou invalide (`role` absent en signup…) | « Vérifiez les informations saisies. »                           |

Pour `purpose=signup` avec une destination qui a déjà un compte : **envoyer le code normalement** (pas d'erreur). La vérification ouvrira alors la session de ce compte (voir 4.2).

### 4.2 `POST /auth/otp/verify` : vérifier le code

**Requête**

```json
{ "requestId": "req_5b1e9d", "code": "042917", "remember": true }
```

| Champ       | Description                                                                                        |
| ----------- | -------------------------------------------------------------------------------------------------- |
| `requestId` | Valeur reçue de `/auth/otp/send`                                                                   |
| `code`      | 6 chiffres saisis                                                                                  |
| `remember`  | Case « Rester connecté sur cet appareil ». `true` : jeton longue durée (30 jours conseillé). `false` : courte durée (12 h conseillé). Toujours `true` à la création de compte. |

**Réponse `200`, session ouverte** (connexion, ou création avec un compte qui existe déjà) :

```json
{
  "status": "authenticated",
  "accessToken": "eyJhbGciOi…",
  "expiresIn": 2592000,
  "user": { "id": "usr_8f3a2c", "role": "apprenant", "status": "actif" }
}
```

**Réponse `200`, inscription à terminer** (`purpose=signup`, pas encore de compte) :

```json
{ "status": "signup_required", "signupToken": "sgn_71c0…", "expiresIn": 900 }
```

`signupToken` autorise uniquement l'appel à `/auth/register` pour cette destination et ce rôle. Durée conseillée : 15 minutes.

**Erreurs**

| HTTP | `error`        | Quand                                                                  | Message affiché                                              |
| ---- | -------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------ |
| 400  | `invalid_code` | Code faux (il reste des essais)                                        | « Code incorrect. Vérifiez les 6 chiffres reçus. »           |
| 410  | `code_expired` | Code expiré, déjà utilisé, trop d'essais, ou `requestId` inconnu       | « Ce code a expiré. Demandez-en un nouveau. »                |

### 4.3 `POST /auth/register` : créer le compte

**Requête**

```http
POST /auth/register
Authorization: Bearer sgn_71c0…
Content-Type: application/json
```

```json
{
  "firstName": "Grâce",
  "lastName": "Mbuyi",
  "postName": null,
  "birthDate": "2001-05-14",
  "commune": "Gombe"
}
```

| Champ       | Obligatoire | Description                                                                                      |
| ----------- | ----------- | ------------------------------------------------------------------------------------------------ |
| `firstName` | oui         | Prénom, 1 à 60 caractères : lettres de toutes les langues, espaces, apostrophe `'`, point, tiret. Déjà nettoyé par le site (Unicode NFC, espaces réduits). |
| `lastName`  | oui         | Nom, mêmes règles                                                                                |
| `postName`  | non         | Post-nom, mêmes règles, ou `null`                                                                |
| `birthDate` | oui         | Voir section 3                                                                                   |
| `commune`   | oui         | Voir la liste en section 3                                                                       |

Le téléphone ou l'e-mail et le rôle viennent du `signupToken`, pas du corps.

**Réponse `201`** : même forme que la session ouverte de 4.2.

```json
{
  "status": "authenticated",
  "accessToken": "eyJhbGciOi…",
  "expiresIn": 2592000,
  "user": { "id": "usr_9d41b7", "role": "formateur", "status": "en_attente" }
}
```

Un compte **formateur** est créé avec `status: "en_attente"` jusqu'à sa validation par le CALI. Les autres profils sont `actif`.

**Erreurs**

| HTTP | `error`                | Quand                                  | Message affiché                                  |
| ---- | ---------------------- | -------------------------------------- | ------------------------------------------------ |
| 401  | `signup_token_invalid` | Jeton absent, faux, expiré ou déjà utilisé | « Ce code a expiré. Demandez-en un nouveau. »  |
| 422  | `validation_error`     | Champ invalide                         | « Vérifiez les informations saisies. »           |

Si un compte a été créé entre-temps pour la même destination, merci de renvoyer la session de ce compte (`201`) plutôt qu'une erreur.

### 4.4 `POST /auth/logout` : se déconnecter

```http
POST /auth/logout
Authorization: Bearer eyJhbGciOi…
```

Pas de corps. **Réponse `204`**, sans corps. Le jeton est révoqué. Le site supprime son cookie quelle que soit la réponse.

## 5. Jeton d'accès

- `accessToken` est envoyé en `Authorization: Bearer …` sur les futurs endpoints (Espace Étudiant, etc.).
- JWT ou jeton opaque, au choix. **Taille maximale : 2 000 caractères** (il est stocké dans un cookie).
- Le site garde la session au plus `expiresIn` secondes, et au plus 30 jours (« Rester connecté ») ou 12 heures (sinon). Pas de jeton de rafraîchissement pour l'instant : à l'expiration, la personne se reconnecte avec un code.

## 6. Règles attendues côté API

- Code à 6 chiffres tiré au hasard (générateur cryptographique), **stocké haché**, valable **10 minutes**, **usage unique**, **5 essais au maximum** puis `code_expired`.
- Un nouvel envoi pour la même destination invalide le code précédent.
- Le site n'impose **aucune limite de tentatives** et n'affiche pas de message de limite. Chaque SMS est facturé : si vous ajoutez une protection contre les envois en boucle, répondez `429` ; le site affichera alors le message générique d'indisponibilité.
- Normaliser les destinations reçues comme le site les envoie (E.164 et e-mail en minuscules), pour qu'un même compte ne soit jamais créé deux fois.

## 7. Branchement côté site

1. Ajouter `API_URL` aux variables d'environnement du serveur (fichier `.env.local` en local, réglages de l'hébergeur en production) :

   ```
   API_URL=https://api.calicongo.org/v1
   ```

2. Redémarrer le serveur. Sans `API_URL`, le site reste en **maquette** : aucun code envoyé, tout code de 6 chiffres accepté, un numéro sans compte entre comme apprenant.

## 8. Recette rapide (curl)

```bash
API=https://api.calicongo.org/v1

curl -s -X POST $API/auth/otp/send -H 'Content-Type: application/json' -H 'Accept-Language: fr' \
  -d '{"purpose":"login","channel":"sms","destination":"+243812345678"}'
# → 200 {"requestId":"…","expiresIn":600,"resendIn":45}  ou  404 {"error":"account_not_found"}

curl -s -X POST $API/auth/otp/verify -H 'Content-Type: application/json' \
  -d '{"requestId":"…","code":"123456","remember":true}'
# → 200 {"status":"authenticated",…}  ou  400 {"error":"invalid_code"}

curl -s -X POST $API/auth/logout -H 'Authorization: Bearer …' -o /dev/null -w '%{http_code}\n'
# → 204
```

## 9. Hors de ce contrat

L'endpoint qui renvoie le profil et les données de l'Espace Étudiant (par exemple `GET /me`) sera défini avec le module suivant.
