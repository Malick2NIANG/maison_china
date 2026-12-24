# Maison Chine

Marketplace multi-domaines (cosmétique, habillement, électronique, maison, accessoires… et tout domaine que la Gérante créera), mobile-first. Projet dédié, indépendant de SenYummies.

```
.
├── backend/            API Spring Boot 4.1 (Java 17) + MySQL 8, Flyway
├── frontend-client/    App Client (React + Vite) : catalogue public et panier, sans connexion
├── frontend-manager/   Maison Chine Manager (React + Vite) : connexion, menus par rôle, catalogue de la Gérante
├── contrat_api/        openapi.yaml : contrat de référence, écrit avant le code
├── docs/               modèle de données, journal des décisions
├── scripts/            verifier-api.py : vérification de bout en bout
└── docker-compose.yml  MySQL + backend (projet Docker "maisonchine")
```

## Démarrer (développement)

Prérequis : Docker Desktop. Java et Maven ne sont pas nécessaires (le build se fait dans Docker).

```bash
cp .env.example .env        # puis remplacer chaque change_me
docker compose up -d --build
```

| Service | URL |
|---|---|
| API | http://localhost:8180/api/v1 |
| Santé | http://localhost:8180/api/v1/health |
| Swagger (généré depuis le code, profil dev) | http://localhost:8180/api/v1/swagger-ui.html |
| MySQL (cette machine uniquement) | 127.0.0.1:3316 |

Le profil `dev` charge un catalogue de démonstration (5 domaines, 10 catégories, 13 produits) et, avec `APP_AUTH_SEED_ENABLED=true`, un compte par rôle : `gerante`, `manager`, `vendeur`, `preparation`, `livreur` (mots de passe dans `.env`).

Vérification complète de l'API (111 contrôles : catalogue, rôles, cycle de commande, comptes, photos) :

```bash
python scripts/verifier-api.py
```

Back-office (port 5184) :

```bash
cd frontend-manager && npm install && npm run dev
```

App Client (port 5183) :

```bash
cd frontend-client && npm install && npm run dev
```

Arrêter : `docker compose down` (ajouter `-v` pour effacer aussi la base et les photos).

> Toujours lancer `docker compose` depuis ce dossier, **sans `-p`** : le nom de projet `maisonchine` est fixé dans le fichier pour ne jamais toucher aux conteneurs SenYummies, Luum ou AlloAppart présents sur le poste.

## À lire

- [docs/modele-donnees.md](docs/modele-donnees.md) — schéma du catalogue dynamique et justification
- [docs/decisions.md](docs/decisions.md) — décisions techniques et ce qui est reporté
- [contrat_api/openapi.yaml](contrat_api/openapi.yaml) — contrat d'API (toute évolution commence ici)
