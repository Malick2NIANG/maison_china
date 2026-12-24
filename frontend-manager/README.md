# Maison Chine Manager

Back-office React 18 + Vite 6 du personnel de Maison Chine. Connexion JWT, redirection et menu par rôle (GERANT, MANAGER, VENDEUR, PREPARATION, LIVREUR).

**État (v0.1)** : connexion (y compris le remplacement obligatoire du mot de passe temporaire), coquille de navigation des 5 rôles, et gestion complète du catalogue par la Gérante. Les écrans des autres rôles sont des pages « bientôt ».

## Lancer

Le backend doit tourner (`docker compose up -d` à la racine du dépôt).

```bash
npm install
npm run dev        # http://localhost:5184 (l'API passe par le relais Vite /api -> localhost:8180)
```

| Commande | Rôle |
|---|---|
| `npm run lint` | ESLint |
| `npm test` | Tests unitaires (Vitest + Testing Library) |
| `npm run build` | Build de production dans `dist/` |
| `npm run e2e` | Tests de bout en bout Playwright **contre le vrai backend Docker** (comptes de dev lus dans `../.env`) |

`VITE_API_BASE_URL` (facultatif, défaut `/api/v1`) pointe vers une autre API.

## Organisation

```
src/
  api/          client.js (jeton, format d'erreur { code, message, field }, 401 -> déconnexion), catalogue.js
  auth/         AuthContext, Connexion (mot de passe temporaire), roles.js (menus et accès par rôle)
  components/   Coquille (menu du rôle), RouteProtegee, Fenetre, Notification, Marque
  features/catalogue/
                DomainesPage > CategoriesPage > ProduitsPage, formulaires, changement de statut
                statuts.js : textes d'avertissement (masquage en cascade)
  pages/        AVenir (écrans des autres rôles, à construire)
e2e/            roles, catalogue de bout en bout, garde-fou mobile 360 px
```

## Règles reprises du backend

- Aucune liste de domaines ou de catégories dans le code : tout vient de l'API.
- Visibilité calculée : désactiver ou archiver un domaine (ou une catégorie) masque tout son contenu. La fenêtre de confirmation compte ce qui sera masqué et l'écrit en clair ; archiver un conteneur non vide demande en plus de cocher une case.
- Déconnexion automatique sur `401` uniquement ; un `403` signale un rôle insuffisant.
- Verrou optimiste : chaque modification envoie la `version` lue ; un `409 VERSION_CONFLICT` invite à recharger.

`.npmrc` active `legacy-peer-deps` (npm 10 plante sur les dépendances peer optionnelles de vitest).
