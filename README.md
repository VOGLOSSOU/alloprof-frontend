# Trouve Un Prof - Frontend

Site et application web de **Trouve Un Prof** ([trouveunprof.com](https://trouveunprof.com)) : la plateforme qui trouve un professeur de maison à un client, puis suit chaque cours avec un code de présence.

Le client fait une demande, l'admin trouve le professeur et fixe le planning, et chaque séance est validée par un code à 6 chiffres que le client donne au professeur. Trois espaces, un par rôle :

| Espace | Pour qui | Support |
|---|---|---|
| `/client` | Les familles et les adultes qui cherchent un professeur | Mobile d'abord |
| `/prof` | Les professeurs (compte créé par l'admin, activé par un lien) | Mobile d'abord |
| `/admin` | L'équipe : demandes, professeurs, assignations, paiements | Ordinateur d'abord |

Ce dépôt ne contient que le front. L'API est un projet séparé (`AlloProf-Backend`), qui porte toute la logique métier : le front affiche, collecte et appelle l'API.

## Prérequis

- **Node.js 22** (la version de l'hébergeur ; Node 24 fonctionne aussi en local).
- Une API Trouve Un Prof accessible : celle de l'équipe ou un backend lancé en local.

## Démarrer en local

```bash
npm install
cp .env.example .env.local   # puis choisir l'API visée, voir plus bas
npm run dev                  # http://localhost:3000
```

L'origine `http://localhost:3000` est déjà autorisée par l'API de l'équipe. Si tu changes de port, il faut l'ajouter à `CORS_ORIGINS` côté backend.

## Variables d'environnement

| Variable | Obligatoire | Rôle |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Oui | URL de l'API, `/api` compris. Équipe : `https://alloprof-backend.casseautojj.fr/api`. Local : `http://localhost:4000/api` |
| `NEXT_PUBLIC_SITE_URL` | Non | Adresse publique du front, pour l'aperçu de partage, le sitemap et `robots.txt`. Par défaut `https://trouveunprof.com` |

Ces variables sont intégrées **au moment du build** (préfixe `NEXT_PUBLIC_`). Après un changement : redémarrer `npm run dev`, ou redéployer.

Aucun secret n'a sa place dans le front : pas de mot de passe, pas de clé. `.env.local` et tous les fichiers `.env*` sont ignorés par git, sauf `.env.example`.

## Scripts

| Commande | Effet |
|---|---|
| `npm run dev` | Serveur de développement (Turbopack) |
| `npm run build` | Build de production, **avec Webpack** (voir Déploiement) |
| `npm run start` | Sert le build de production |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Vérification des types |

À lancer avant de pousser : `npx tsc --noEmit`, `npm run lint` et `npm run build`.

## Déploiement

Le site est déployé sur `https://trouveunprof.com`.

- **Le build utilise Webpack** (`next build --webpack`) : sur l'hébergeur, Turbopack plantait en traitant le CSS, faute de pouvoir lancer un processus Node séparé. Le mode dev garde Turbopack.
- **Définir `NEXT_PUBLIC_API_URL` avant le build** dans l'interface de l'hébergeur, sinon le site s'affiche mais ne peut pas appeler l'API.
- **Côté backend**, l'adresse du front doit figurer dans `CORS_ORIGINS` (avec et sans `www`), et `FRONT_URL` doit valoir `https://trouveunprof.com`. Le backend s'en sert pour les liens envoyés par email (`/invitation?token=`, `/reset-password?token=`).
- **Ordre** : quand une évolution touche l'API, déployer le backend avant le front.

## Stack

- **Next.js 16** (App Router, `cacheComponents` activé) et **React 19**, en **TypeScript** strict.
- **Tailwind CSS 4** (via PostCSS) et **shadcn/ui** (`components/ui/`), icônes **lucide-react**.
- **TanStack Query** pour tous les appels à l'API, **React Hook Form** et **Zod** pour les formulaires, **date-fns** pour les dates.
- La session (jeton JWT) est gardée dans `localStorage`, sous la clé historique `alloprof_token`. Ne pas la renommer : cela déconnecterait tous les utilisateurs.

Next.js 16 diffère des versions précédentes sur plusieurs points (par exemple `useSearchParams` doit être sous `<Suspense>`, et `error.tsx` reçoit `retry` et non `reset`). En cas de doute, la doc de la version installée est dans `node_modules/next/dist/docs/` (voir `AGENTS.md`).

## Organisation du code

```
app/
  (public)/        pages vitrine et authentification : accueil, à propos, crédits,
                   connexion, inscription, invitation, mot de passe oublié
  client/          espace client (demandes, code du jour, calendrier, paiements)
  prof/            espace prof (cours du jour et saisie du code, calendrier, missions)
  admin/           back-office (demandes, professeurs, assignations, paiements, référentiels)
  compte/          profil et changement de mot de passe, tous rôles
  not-found.tsx, error.tsx, global-error.tsx, robots.ts, sitemap.ts, manifest.ts
components/        composants partagés ; ui/ = shadcn, admin/, layout/, marketing/
hooks/             appels à l'API par domaine (TanStack Query)
lib/               api.ts (client HTTP), auth.tsx (session, RequireRole), types.ts,
                   labels.ts (libellés et couleurs des statuts), format.ts, forms.ts
docs/              brief, référence de l'API, écrans et parcours, identité visuelle
public/            logo, icônes, photos
```

## Conventions

- **Toute l'interface est en français.** Les valeurs d'énumération de l'API (`EN_ATTENTE`, `PREVUE`...) ne s'affichent jamais telles quelles : passer par `lib/labels.ts`.
- **Pas de tiret long** (`—`, `–`) dans les textes visibles : utiliser `-` ou `:`.
- **Montants** : toujours `formatMontant()` ; **dates** métier (`AAAA-MM-JJ`) : `parseISO`, jamais `new Date()` directement.
- **Erreurs de l'API** : afficher le `message` (en français, prêt à être lu), et tester `status` ou `code` (ex. `EMAIL_NON_VERIFIE`, `CONFLIT_PLANNING`) pour réagir dans le code, jamais le texte du message.
- **Listes** : toujours un état de chargement, un état vide et un état d'erreur avec « Réessayer ».
- **Marque** : nom, couleurs, logo et règles dans `docs/identite-visuelle/README.md`.

## Documentation

| Fichier | Contenu |
|---|---|
| `docs/01-BRIEF-FRONTEND.md` | Le produit, les rôles, la connexion avec le backend |
| `docs/02-API.md` | Toutes les routes, leurs entrées, leurs réponses et leurs erreurs |
| `docs/03-ECRANS-ET-PARCOURS.md` | Chaque écran, les appels qu'il fait et ses règles |
| `docs/identite-visuelle/` | Charte, logo, icônes, crédits des photos |

Les trois premiers fichiers sont **partagés avec le backend** (`AlloProf-Backend/docs/frontend/`) et doivent rester identiques des deux côtés : toute modification d'un côté est à reporter de l'autre.

## Comptes de test

L'API de l'équipe est un **environnement partagé** : les données créées y sont visibles par tous, et il n'existe pas de route de suppression de compte.

- Réutiliser les comptes fixes, avec le nom « TEST » et une adresse en `@e2e.test` (`prof1@e2e.test`, `prof2@e2e.test`...). Ne pas en créer en boucle.
- Leurs mots de passe sont dans `.env.e2e.local`, à la racine, ignoré par git. Ne jamais le commiter.
- Le compte admin est défini dans le `.env` du backend. Son mot de passe ne doit jamais apparaître dans ce dépôt.
- Les photos du site sont sous licence libre : garder la page `/credits` tant qu'elles sont en ligne (voir `docs/identite-visuelle/CREDITS-PHOTOS.md`).
