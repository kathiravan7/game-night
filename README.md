# 🎮 Game Night

Plateforme de jeux de société à jouer entre amis. L'accueil (`/`) est un sélecteur de jeux ; chaque jeu vit sous `/games/<nom-du-jeu>` avec sa propre identité visuelle et, si besoin, sa propre architecture technique.

## Les jeux

### 🕵️ Undercover (`/games/undercover`)

Jeu de bluff **en ligne, en temps réel, entre plusieurs téléphones**. Un joueur crée une partie et obtient un code à 4 caractères ; les autres le rejoignent avec ce code. Chacun reçoit un rôle secret (Civil ou Undercover) et un mot associé, généré par IA. Indices, discussion, vote, élimination, victoire, score et classement — le tout synchronisé côté serveur.

### 🔢 0 → 100 (`/games/0-100`)

Jeu de classement secret **en local, pass-and-play sur un seul appareil**. Un thème est affiché, chaque joueur reçoit un nombre secret entre 0 et 100, et doit trouver un mot qui y correspond. Le groupe discute et reconstitue l'ordre des nombres à partir des mots seuls, puis les nombres sont révélés. Contrairement à Undercover, ce jeu ne nécessite ni serveur ni compte : toute la logique tourne côté client (voir `src/lib/zeroToCent/`), avec une persistance `sessionStorage` pour survivre à un rafraîchissement accidentel.

## Stack technique

| Domaine | Choix | Pourquoi |
|---|---|---|
| Framework | Next.js 16 (App Router) + TypeScript | Un seul projet pour le frontend et l'API REST |
| Temps réel | Socket.IO sur un serveur Node custom (`server.ts`) | Nécessite un process persistant (pas de serverless) — voir plus bas |
| Base de données | PostgreSQL + Prisma ORM | Relationnel, fiable, migrations versionnées |
| Auth | JWT (cookie httpOnly) + bcrypt, maison | Contrôle total sur le mode invité et la fusion invité → compte |
| IA | Service découplé `/src/server/ai`, compatible OpenAI/Anthropic | Fournisseur interchangeable, validation stricte, fallback local |
| UI | Tailwind CSS v4, mobile-first, sombre | Gros boutons, animations, lisible sur téléphone |
| Tests | Vitest | Logique de jeu, scoring, confidentialité, IA |

### Pourquoi un serveur Node custom plutôt que Vercel ?

Le jeu a besoin d'un état serveur autoritaire (rôles secrets, machine à états, minuteurs) partagé en temps réel entre plusieurs joueurs. Cela demande un **process qui reste vivant** entre les requêtes — ce que les fonctions serverless de Vercel ne permettent pas nativement pour des WebSockets à grande échelle. `server.ts` attache Socket.IO directement au serveur HTTP de Next.js, ce qui oriente naturellement l'hébergement vers une plateforme à process persistant (Render, Railway, Fly.io — voir la section Hébergement).

**Limite connue** : l'état des parties vit en mémoire dans un seul process Node (`src/server/game/store.ts`). C'est volontairement simple pour du hobby/MVP ; pour scaler au-delà d'une seule instance il faudrait déporter cet état vers Redis (ou équivalent) et adapter le "broadcaster" (`src/server/game/events.ts`) en pub/sub distribué. Le code est structuré pour rendre ce changement localisé.

## Architecture du code

```
undercover/
  server.ts                          # bootstrap HTTP + Socket.IO + Next.js
  prisma/schema.prisma                 # modèle de données (Undercover uniquement)
  src/
    app/
      page.tsx                         # hub : sélection du jeu
      api/auth/...                     # inscription, connexion, invité, session (Undercover)
      api/games/[code]/my-role         # lecture du rôle du joueur courant (privé)
      api/leaderboard
      games/
        undercover/                     # tout Undercover : lobby, partie, compte, classement
          game/[code]/                   # écran de jeu (SPA pilotée par le statut de partie)
        0-100/                          # tout le jeu 0→100 : setup, tour par tour, classement
          _components/
    server/                           # backend Undercover uniquement (rien à voir avec 0→100)
      auth/, database/, ai/, game/, websocket/
    lib/
      types.ts                         # types partagés (identité, etc.)
      zeroToCent/                      # moteur PUR et client du jeu 0→100 : thèmes, nombres,
                                        # classement, scoring, machine à états (reducer)
    hooks/                            # useGame/useIdentity (Undercover), useZeroToCentGame
    components/                       # UI partagée entre jeux (boutons, cartes... via globals.css)
  tests/                              # Vitest — un fichier par domaine, prefixé zero-to-cent-*
                                       # pour le nouveau jeu
```

**Ajouter un nouveau jeu** : créer `src/app/games/<nom>/page.tsx` (+ `_components/`), l'ajouter au tableau `GAMES` dans `src/app/page.tsx`, et si le jeu a besoin de logique propre, un dossier dédié sous `src/lib/<nom>/` (state machine pure) plutôt que de toucher au code d'Undercover ou de 0→100. Le style partagé (`.card`, `.btn-*`, palette de couleurs) vit dans `src/app/globals.css` ; chaque jeu peut y ajouter ses propres accents (ex. le dégradé ambre/rose de 0→100) sans toucher au reste.

### Undercover : moteur serveur-autoritaire

Le moteur de jeu (`src/server/game/engine.ts`) est la seule source de vérité pour les transitions de phase :

```
LOBBY → REVEAL → CLUES → DISCUSSION → VOTING → RESULTS → NEXT_ROUND → GAME_OVER
                                                        ↳ (ou retour à CLUES si pas de vainqueur)
```

Chaque transition est déclenchée soit par une action serveur validée (hôte lance la partie, joueur vote...), soit par un minuteur serveur (`setTimeout`) — jamais par le client. Le frontend ne fait qu'afficher l'état reçu par Socket.IO et envoyer des actions ; il n'a aucune logique de jeu.

**Confidentialité** : `toPublicState()` (`src/server/game/public.ts`) est le seul point qui transforme l'état serveur en JSON envoyé aux clients, et ne contient jamais `role`/`word`. Le rôle de chaque joueur est envoyé uniquement à son propre socket (`io.to(socketId).emit('role:reveal', ...)`) et via la route `GET /api/games/[code]/my-role`, protégée par le cookie de session — jamais via l'état broadcasté à toute la salle.

### 0 → 100 : moteur client (reducer pur)

Pas de serveur, pas de secrets réseau : `src/lib/zeroToCent/engine.ts` est un reducer pur (`(state, action) => newState`) piloté depuis `src/hooks/useZeroToCentGame.ts`.

```
SETUP → REVEAL_NUMBER → ANSWER → RANKING → REVEAL_RESULT → ROUND_SUMMARY → (NEXT_ROUND ↺ ou FINAL_SCORE)
```

- `REVEAL_NUMBER` et `ANSWER` couvrent chacun un tour privé par joueur (`turnOrder`, avec un index de progression) ; l'écran affiche d'abord un écran de passation ("Passe le téléphone à X") avant de révéler quoi que ce soit — remonté à chaque tour via une `key` React sur le composant, pas une action du reducer.
- `numbers.ts` tire des entiers **distincts** sans remise dans `[0, 100]`, donc aucune égalité n'est jamais générée par le jeu (mais `ranking.ts` reste défensif si ce n'était plus vrai).
- `ranking.ts` compare le classement proposé (ordre croissant) au classement réel et détecte les inversions adjacentes pour un message clair ("X et Y ont été inversés").
- `scoring.ts` exporte une table de paliers (`RANKING_SCORE_TIERS`) éditable pour changer les règles de points sans toucher au reste du moteur.
- Le classement étant une décision collective, les points d'une manche sont partagés par toute la table — l'écran de score final gère explicitement le cas (fréquent) où tout le monde est à égalité, plutôt que d'annoncer un vainqueur arbitraire.
- **Persistance** : `useZeroToCentGame` mémorise l'état dans `sessionStorage` après chaque action et le recharge au montage — mais uniquement dans un `useEffect`, jamais pendant le rendu initial, pour éviter un mismatch d'hydratation Next.js (le rendu serveur ne peut pas connaître le contenu de `sessionStorage`).

## Lancer en local

### Prérequis

- Node.js 20+
- PostgreSQL (local ou distant)

### Installation

```bash
npm install
```

### Base de données

```bash
# Si Postgres n'est pas installé (macOS/Homebrew) :
brew install postgresql@16
brew services start postgresql@16
createdb undercover_dev

# Copier le fichier d'exemple et ajuster DATABASE_URL si besoin
cp .env.example .env

# Appliquer le schéma
npx prisma migrate deploy
npx prisma generate
```

### Variables d'environnement

Voir `.env.example`. Résumé :

| Variable | Obligatoire | Description |
|---|---|---|
| `DATABASE_URL` | oui | Connexion PostgreSQL |
| `JWT_SECRET` | oui | Secret de signature des sessions (`openssl rand -base64 48`) |
| `PORT` | non (def. 3000) | Port du serveur |
| `AI_API_KEY` | non | Clé du fournisseur IA. **Vide = le jeu fonctionne quand même**, avec une banque de mots de secours locale |
| `AI_PROVIDER` | non (def. `openai`) | `openai` ou `anthropic` |
| `AI_MODEL` | non | Modèle à utiliser chez ce fournisseur |

### Lancer le serveur de développement

```bash
npm run dev
```

→ [http://localhost:3000](http://localhost:3000)

### Autres commandes

```bash
npm run build        # build de production
npm run start         # démarre le serveur en mode production (après build)
npm run test           # tests Vitest
npm run lint            # ESLint
npm run db:migrate       # applique les migrations (prod-safe, non-interactif)
npm run db:studio         # interface graphique Prisma Studio
```

## Tester avec plusieurs téléphones en local

1. `npm run dev`
2. Trouver l'IP locale de votre machine (`ipconfig getifaddr en0` sur macOS)
3. Depuis un autre téléphone sur le même Wi-Fi, ouvrir `http://<votre-ip>:3000`

## Sécurité

- Mots de passe hashés avec bcrypt (12 rounds), jamais stockés en clair.
- Sessions via JWT signé en cookie **httpOnly** (inaccessible en JS côté client), `sameSite=lax`, `secure` en production.
- Toute action de jeu (démarrer, voter, indice...) est validée côté serveur avec l'identité tirée du cookie signé — jamais d'un champ envoyé par le client.
- Un joueur ne peut jamais obtenir le rôle d'un autre joueur, y compris via les DevTools : cette information n'existe simplement pas dans les messages qui lui sont envoyés.
- Clé API IA exclusivement côté serveur, jamais exposée au frontend.
- Limitation du débit d'appels IA (20/minute) + timeout (8s) + retry (3 tentatives) + repli automatique sur la banque de mots locale.
- Un vote ne peut cibler qu'un joueur vivant, existant, différent de soi, et un seul vote par joueur et par manche (contraint aussi bien côté logique que par une contrainte unique en base).

## Tests

```bash
npm run test
```

Couverture actuelle (80 tests) :

**Undercover**
- attribution des rôles (répartition, mots corrects, aléatoire)
- conditions de victoire (Civils / Undercover, égalités)
- calcul des scores
- validation et bornage de la configuration de partie
- validation du contenu généré par l'IA (mots interdits, mots identiques/trop proches)
- banque de secours (aucun doublon, tout le contenu passe la validation)
- moteur de jeu de bout en bout contre une vraie base Postgres locale : création, jointure, reconnexion, démarrage, ordre des indices, votes (double vote, vote pour soi, cible invalide, égalité), élimination, victoire, persistance

**0 → 100**
- génération des nombres secrets (toujours distincts, toujours dans [0, 100])
- comparaison de classement (parfait, erreurs partielles, détection des inversions, égalité gérée sans planter)
- table de scoring (paliers respectés, repli par défaut)
- banque de thèmes (pas de doublon, évite les thèmes déjà utilisés tant qu'il en reste)
- reducer de bout en bout : configuration minimum, tour des nombres, tour des réponses (rejette une réponse vide), classement → révélation → score, manches suivantes jusqu'au score final, réinitialisation

## Hébergement

Le jeu a besoin d'un **process Node persistant** (pour Socket.IO) + **PostgreSQL**. Deux niveaux, selon le budget :

### Option gratuite (0$/mois) — recommandée pour démarrer

**Render (service web gratuit) + Neon (Postgres gratuit).** Le point clé : la base Postgres gratuite *de Render lui-même* est **supprimée après 30 jours + 14 jours de grâce** — inutilisable pour un site qu'on veut garder. Neon, en comparaison, ne supprime jamais les données : la base se met juste en pause après 5 minutes d'inactivité et se réveille automatiquement (quelques secondes) à la prochaine requête. On héberge donc le serveur sur Render (gratuit) mais la base ailleurs, sur Neon (gratuit, pérenne).

| | Détail |
|---|---|
| Service web | Render free : 750h/mois (largement suffisant), se met en veille après 15 min sans trafic, ~30-60s de réveil au prochain visiteur |
| Base de données | Neon free : 0,5 Go, ne supprime jamais les données (juste une pause + réveil automatique) |
| WebSockets | Supportés ; le tier gratuit de Render garde même le service actif tant que des messages WebSocket circulent |
| Coût | **0$/mois**, tant que `AI_API_KEY` reste vide (banque de mots locale) |
| Compromis | Premier visiteur après une pause attend le réveil du serveur et/ou de la base (quelques secondes à ~1 minute). Acceptable pour un jeu entre amis lancé ponctuellement, pas pour un usage professionnel 24/7 |

`render.yaml` (à la racine du repo) est déjà configuré pour cette option gratuite.

#### Étapes

**Ces étapes nécessitent deux comptes externes et doivent être faites par vous : je ne peux ni les créer à votre place, ni entrer vos identifiants.**

1. Créer un compte sur [neon.com](https://neon.com) (gratuit, pas de carte bancaire requise), créer un projet, copier la chaîne de connexion (`postgres://...`).
2. Pousser ce projet sur un dépôt GitHub (privé ou public).
3. Créer un compte sur [render.com](https://render.com) (peut se faire avec un compte GitHub).
4. Dans le dashboard Render : **New → Blueprint**, sélectionner ce dépôt GitHub. Render détecte `render.yaml` et propose de créer le service web `undercover`.
5. Avant de valider, renseigner dans les variables d'environnement du service :
   - `DATABASE_URL` : coller la chaîne de connexion Neon copiée à l'étape 1
   - `AI_API_KEY` (optionnelle) : laisser vide pour rester à 0$/mois (banque de mots locale), ou coller une clé OpenAI/Anthropic pour de vrais thèmes générés par IA (coût à l'usage, de l'ordre de quelques centimes pour des dizaines de parties)
6. Valider. Render construit (`npm install && npx prisma generate && npm run build`) puis démarre (`npx prisma migrate deploy && npm run start`) — les migrations s'appliquent automatiquement à chaque déploiement.
7. Render fournit une URL du type `https://undercover-xxxx.onrender.com`. C'est l'URL à partager pour jouer depuis plusieurs téléphones.

### Option payante (~13$/mois) — si le trafic le justifie

Toujours Render, mais avec un service web "Starter" (plus de mise en veille, réponse instantanée) et une base Postgres gérée par Render directement (puisqu'on paie, l'expiration à 30 jours ne s'applique plus). La configuration correspondante est fournie en commentaire à la fin de `render.yaml` — il suffit de la décommenter (et de supprimer la version gratuite au-dessus) avant de créer le Blueprint sur Render.

### Alternative : Railway ou Fly.io

Le code ne dépend d'aucune spécificité Render : `server.ts` écoute simplement sur `process.env.PORT`, et toute la configuration passe par des variables d'environnement standard. Ni Railway ni Fly.io n'ont de niveau gratuit pérenne en 2026 (crédit d'essai limité puis facturation à l'usage, ~10-15$/mois réaliste) — ils restent de bonnes options si vous préférez leur interface, mais n'apportent rien de moins cher que la combinaison Render + Neon ci-dessus.

## Roadmap (préparé, non développé)

L'architecture laisse la place à, sans que ce soit fait aujourd'hui : rôle Mr White, plusieurs Undercover simultanés, parties publiques/matchmaking, chat vocal, réactions emoji, thèmes personnalisés, mode classé, saisons, amis/invitations, notifications, cosmétiques.
