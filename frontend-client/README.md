# Maison Chine — App Client

Vitrine publique React 18 + Vite 6, mobile d'abord, sans connexion : on parcourt le catalogue et on remplit un panier.

**État (v0.2)** : accueil, catalogue (recherche, filtres, tri, pagination), fiche produit, panier, passage de commande invité et suivi par jeton. Paiement **simulé** (confirmé immédiatement par le backend), pas de vrai prestataire.

## Lancer

Le backend doit tourner (`docker compose up -d` à la racine du dépôt).

```bash
npm install
npm run dev        # http://localhost:5183 (l'API passe par le relais Vite /api -> localhost:8180)
```

| Commande | Rôle |
|---|---|
| `npm run lint` | ESLint |
| `npm test` | Tests unitaires (Vitest + Testing Library) |
| `npm run build` | Build de production dans `dist/` |
| `npm run e2e` | Playwright **contre le vrai backend Docker** et le catalogue de démo ; captures mobile/bureau dans `e2e/captures/` (non versionnées) |

`VITE_API_BASE_URL` (facultatif, défaut `/api/v1`) pointe vers une autre API.

## Écrans

| Route | Contenu | API |
|---|---|---|
| `/` | Bannière, une tuile par domaine actif (catégories, nombre de produits), nouveautés en stock | `GET /catalogue`, `GET /produits?tri=recent` |
| `/catalogue` | Recherche, filtres domaine / catégorie / prix / en stock, tri, pagination (24 par page). Filtres dans l'URL (partageables, bouton retour) ; volet latéral sur bureau, panneau bas sur mobile | `GET /catalogue`, `GET /produits` |
| `/produits/:id` | Photo, prix en F CFA, en stock / rupture, description, quantité ; « Ajouter au panier » désactivé en rupture ; page dédiée si le produit n'est plus visible | `GET /produits/{id}` |
| `/panier` | Lignes (quantité, retrait), sous-total par domaine, total général | `GET /produits/{id}` par ligne (actualisation) |
| `/commande` | Livraison (adresse) ou retrait ; nom et téléphone ; note facultative ; moyen de paiement ; frais ajoutés au total (1 500 F CFA en livraison, gratuit en retrait) | `POST /commandes` |
| `/commande/confirmation/:id` | Numéro, statut, code de suivi (copiable), lien de suivi, détail et total confirmés par le serveur | réponse de `POST /commandes`, sinon `GET /commandes/{id}/suivi` |
| `/suivi`, `/suivi/:id` | Commandes passées depuis cet appareil, ou saisie numéro + code ; statut actuel, étapes horodatées, bouton « Actualiser » (pas de temps réel) | `GET /commandes/{id}/suivi` (en-tête `X-Jeton-Suivi`) |

## Panier

- Vit dans le navigateur (`localStorage`, clé `maisonchine_panier`, format versionné) et reste synchronisé entre onglets.
- Logique pure dans `src/panier/panier.js` (testée) : mêmes limites que le backend (50 lignes, 50 par produit), récapitulatif par domaine dans l'ordre d'apparition, comme `POST /commandes`.
- À l'ouverture du panier, chaque produit est relu : le prix est mis à jour ; un produit en rupture ou retiré du catalogue reste affiché, marqué « Indisponible », hors total. Une erreur réseau laisse la ligne telle quelle.
- Rien n'y fait foi : le serveur recalculera tout à la commande.

## Organisation

```
src/
  api/client.js      appels publics, format d'erreur { code, message, field }, urlPhoto
  panier/            panier.js (logique pure), PanierContext.jsx (état + localStorage)
  pages/             Accueil, Catalogue (+ filtres.js), FicheProduit, Panier, Introuvable
  components/        EnTete, PiedDePage, CarteProduit, Photo, Quantite, Notification, Disposition
  styles/app.css     mobile d'abord ; ruptures à 640 et 960 px
e2e/                 catalogue.spec.js (parcours), affichage.spec.js (débordement 360 px + captures)
```

## Commande et suivi

- Le formulaire vérifie les champs avant l'envoi (même règle de téléphone que le backend) ; une erreur renvoyée par le serveur (`field`) s'affiche sous le champ concerné.
- Seuls `produitId` et `quantite` sont envoyés : le serveur relit les prix et calcule les frais. La confirmation affiche **son** total.
- Commande acceptée : le panier est vidé. Refusée : le panier est conservé tel quel. `PRODUIT_INDISPONIBLE` : le panier est relu, l'article est marqué « Indisponible » et la commande reste bloquée jusqu'à son retrait.
- Le bouton « Payer » est désactivé pendant l'envoi (pas d'autre protection anti-double-envoi : `Idempotency-Key` est reporté côté backend).
- Le `jetonSuivi` (donné une seule fois par le serveur) est mémorisé sur l'appareil (`localStorage`, clé `maisonchine_commandes`, 20 dernières commandes). Le lien de suivi le porte dans le fragment (`/suivi/1001#<jeton>`) : il n'est envoyé ni au serveur web ni dans le Referer, et il est retiré de la barre d'adresse après lecture.
- Moyens de paiement : ceux du contrat (`MoyenPaiement`) sauf `ESPECES`, refusé en ligne par le backend.

## Ouvrir l'app sur un téléphone (devtunnel)

Deux tunnels Microsoft persistants, accès anonyme : `maisonchine-api` (port 8180) et `maisonchine-client` (port 5183).

```bash
# 1. CORS : ajouter l'URL du tunnel client à APP_CORS_ALLOWED_ORIGINS dans ../.env, puis
docker compose up -d backend                     # (à la racine)
# 2. Build pointé vers le tunnel API, servi sur 5183
VITE_API_BASE_URL=https://<id-api>-8180.uks1.devtunnels.ms/api/v1 npm run build
npx vite preview --host 0.0.0.0
# 3. Héberger les tunnels (un terminal chacun)
devtunnel host maisonchine-api
devtunnel host maisonchine-client
```

À la première visite, devtunnel affiche une page d'avertissement : cliquer sur « Continue ». Les appels à l'API depuis l'app ne la déclenchent pas.
