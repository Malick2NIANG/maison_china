# Décisions techniques — Maison Chine

Journal des décisions (la plus récente en bas). Chaque entrée : contexte, décision, conséquence.

## 24/12/2026 — Projet dédié, monorepo
- **Contexte** : SenYummies fige le catalogue dans un fichier de config par client ; Maison Chine exige un catalogue vivant et multi-domaines.
- **Décision** : code source entièrement nouveau (pas une branche SenYummies), dans **un seul dépôt** : `backend/`, `frontend-client/`, `frontend-manager/`, `contrat_api/`. Un seul développeur pour l'instant : un monorepo évite de synchroniser trois dépôts et permet de faire évoluer contrat + backend + fronts dans le même commit.
- **Repris de SenYummies** (briques éprouvées, réécrites) : JWT par rôle relu en base à chaque requête, format d'erreur `{code, message, field}`, préfixe `/api/v1`, 401 vs 403 explicites, Flyway + Hibernate `validate`, montants entiers en F CFA, lignes de commande figées, jeton de suivi invité (empreinte SHA-256 seule en base), interface `PaymentProvider` avec prestataire simulé, comptes de dev par variable d'environnement, vérification de configuration en profil prod.

## 24/12/2026 — Catalogue : 3 tables à hiérarchie fixe
Voir [modele-donnees.md](modele-donnees.md). Visibilité calculée à la lecture (élément + parents ACTIF), archivage au lieu de suppression.

## 24/12/2026 — Rôles et routes
- 5 rôles : `GERANT`, `MANAGER`, `VENDEUR`, `PREPARATION` (équivalent générique de `CUISINE`), `LIVREUR`.
- Écriture du catalogue : Gérante seule (cahier des charges 4.2), y compris disponible/rupture. À rediscuter si la Gérante souhaite déléguer la rupture au Vendeur.
- Vocabulaire de l'API en français (`/domaines`, `/commandes`, `/personnel`…), champs en camelCase français.

## 24/12/2026 — Commandes
- Statut unique par commande, même multi-domaines (voir modele-donnees.md §7).
- Transitions : PREPARATION prépare (PAYEE→EN_PREPARATION→PRETE) ; LIVREUR prend en charge puis livre (il devient seul responsable de « LIVREE ») ; VENDEUR remet les retraits ; seuls MANAGER/GERANT annulent (CREEE ou PAYEE ; une commande payée annulée est marquée « remboursement à signaler »). CREEE→PAYEE n'est jamais manuel.
- Canal déduit de l'appelant : sans jeton = `EN_LIGNE` (nom + téléphone obligatoires, paiement en ligne uniquement) ; jeton VENDEUR/MANAGER/GERANT = `COMPTOIR` (espèces acceptées, encaissées immédiatement).
- Frais de livraison : forfait unique configurable (`APP_LIVRAISON_FRAIS`, 1 500 F CFA par défaut) en attendant des zones tarifaires.

## 24/12/2026 — Environnement de dev
- Projet Docker Compose nommé explicitement `maisonchine` (leçon de l'incident SenYummies du 08/10/2026 : ne jamais partager un nom de projet générique).
- Ports hôte distincts de SenYummies : backend **8180**, MySQL **127.0.0.1:3316** ; fronts prévus sur **5183** (client) et **5184** (manager), déjà autorisés en CORS.

## Reporté (prochaines étapes)
- Vrai prestataire de paiement + webhook signé (la commande restera alors `CREEE` jusqu'à notification) ; expiration des commandes non payées.
- Temps réel (SSE) pour le suivi et les écrans Préparation/Livreur.
- En-tête `Idempotency-Key` sur `POST /commandes`, limitation de débit par IP.
- Tableau de bord Manager (commandes, chiffre d'affaires).
- Tests d'intégration Testcontainers dans le build (aujourd'hui : tests unitaires + `scripts/verifier-api.py` contre l'environnement Docker).
