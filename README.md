# 🕵️ Undercover

Jeu de société **Undercover** jouable en ligne, en temps réel, depuis plusieurs téléphones. Un joueur crée une partie et obtient un code à 4 caractères ; les autres le rejoignent avec ce code. Chacun reçoit un rôle secret (Civil ou Undercover) et un mot associé, généré par IA. Indices, discussion, vote, élimination, victoire, score et classement — le tout synchronisé côté serveur.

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
  server.ts                    # bootstrap HTTP + Socket.IO + Next.js
  prisma/schema.prisma          # modèle de données
  src/
    app/                        # pages (App Router) + routes API REST
      api/auth/...               # inscription, connexion, invité, session
      api/games/[code]/my-role   # lecture du rôle du joueur courant (privé)
      api/leaderboard
      game/[code]/                # écran de jeu (SPA pilotée par le statut de partie)
    server/
      auth/                     # JWT, bcrypt, cookies de session
      database/                 # client Prisma (singleton, driver adapter pg)
      ai/                       # génération de thèmes : prompt, validation, fallback
      game/                     # moteur : machine à états, rôles, scoring, votes, victoire
      websocket/                # handlers Socket.IO, ne fait que router vers le moteur
    components/, hooks/, lib/    # UI partagée, hooks socket/identité, types
  tests/                        # Vitest (logique pure + intégration moteur/DB)
```

Le moteur de jeu (`src/server/game/engine.ts`) est la seule source de vérité pour les transitions de phase :

```
LOBBY → REVEAL → CLUES → DISCUSSION → VOTING → RESULTS → NEXT_ROUND → GAME_OVER
                                                        ↳ (ou retour à CLUES si pas de vainqueur)
```

Chaque transition est déclenchée soit par une action serveur validée (hôte lance la partie, joueur vote...), soit par un minuteur serveur (`setTimeout`) — jamais par le client. Le frontend ne fait qu'afficher l'état reçu par Socket.IO et envoyer des actions ; il n'a aucune logique de jeu.

**Confidentialité** : `toPublicState()` (`src/server/game/public.ts`) est le seul point qui transforme l'état serveur en JSON envoyé aux clients, et ne contient jamais `role`/`word`. Le rôle de chaque joueur est envoyé uniquement à son propre socket (`io.to(socketId).emit('role:reveal', ...)`) et via la route `GET /api/games/[code]/my-role`, protégée par le cookie de session — jamais via l'état broadcasté à toute la salle.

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

Couverture actuelle (50 tests) :
- attribution des rôles (répartition, mots corrects, aléatoire)
- conditions de victoire (Civils / Undercover, égalités)
- calcul des scores
- validation et bornage de la configuration de partie
- validation du contenu généré par l'IA (mots interdits, mots identiques/trop proches)
- banque de secours (aucun doublon, tout le contenu passe la validation)
- moteur de jeu de bout en bout contre une vraie base Postgres locale : création, jointure, reconnexion, démarrage, ordre des indices, votes (double vote, vote pour soi, cible invalide, égalité), élimination, victoire, persistance

## Hébergement

Le jeu a besoin d'un **process Node persistant** (pour Socket.IO) + **PostgreSQL**. Comparatif fait en analysant les offres actuelles (2026) de trois plateformes adaptées :

| | Render | Railway | Fly.io |
|---|---|---|---|
| Niveau gratuit | Oui (service web + Postgres 1 Go), mais le service **s'endort après 15 min d'inactivité** (redémarrage ~30-60s) et la base gratuite expire après quelques semaines | Non (crédit d'essai de 5$ seulement) | Non (essai limité à 2h/7 jours) |
| Coût réaliste always-on (web + Postgres) | ~13$/mois (7$ web + 6$ Postgres 256 Mo) | ~10-15$/mois, **facturation à l'usage sans plafond dur** | ~8-13$/mois |
| WebSockets | Supportés nativement sur les services web | Supportés nativement | Supportés nativement |
| Simplicité de déploiement | Très simple (`render.yaml` inclus dans ce repo, déploiement Git) | Très simple (CLI + dashboard) | Plus technique (CLI `flyctl`, `fly.toml`, Docker) |
| Prévisibilité du prix | Élevée (tarifs fixes par plan) | Plus faible (facturation à la ressource) | Élevée |

**Choix retenu : Render.** Tarif prévisible, niveau gratuit pour valider le déploiement avant de payer, déploiement Git direct, et un fichier `render.yaml` (fourni à la racine de ce repo) qui décrit tout (service web + base Postgres + variables d'environnement) pour un déploiement en un clic depuis le dashboard Render ("Blueprint").

### Déployer sur Render — étapes

**Ces étapes nécessitent un compte externe et doivent être faites par vous : je ne peux ni créer de compte à votre place, ni entrer vos identifiants.**

1. Pousser ce projet sur un dépôt GitHub (privé ou public).
2. Créer un compte sur [render.com](https://render.com) (peut se faire avec un compte GitHub).
3. Dans le dashboard Render : **New → Blueprint**, sélectionner ce dépôt GitHub. Render détecte automatiquement `render.yaml` et propose de créer le service web `undercover` et la base `undercover-db`.
4. Avant de valider, renseigner la variable d'environnement `AI_API_KEY` (optionnelle — laissez vide pour rester sur la banque de mots locale) dans les paramètres du service.
5. Valider. Render construit (`npm install && npx prisma generate && npm run build`) puis démarre (`npx prisma migrate deploy && npm run start`) — les migrations s'appliquent automatiquement à chaque déploiement.
6. Une fois le déploiement terminé, Render fournit une URL du type `https://undercover-xxxx.onrender.com`. C'est l'URL à partager pour jouer depuis plusieurs téléphones.
7. (Optionnel) Domaine personnalisé : dans les paramètres du service Render, section "Custom Domains".

### Alternative : Railway ou Fly.io

Le code ne dépend d'aucune spécificité Render : `server.ts` écoute simplement sur `process.env.PORT`, et toute la configuration passe par des variables d'environnement standard. Railway (déploiement par simple `railway up` ou connexion GitHub) ou Fly.io (`fly launch` + `fly deploy`, nécessite un `Dockerfile` — non fourni ici mais trivial à ajouter avec `FROM node:20-alpine`) fonctionnent aussi bien.

## Roadmap (préparé, non développé)

L'architecture laisse la place à, sans que ce soit fait aujourd'hui : rôle Mr White, plusieurs Undercover simultanés, parties publiques/matchmaking, chat vocal, réactions emoji, thèmes personnalisés, mode classé, saisons, amis/invitations, notifications, cosmétiques.
