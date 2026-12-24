# Décisions techniques — Maison China

Journal des décisions (la plus récente en bas). Chaque entrée : contexte, décision, conséquence.

## 24/12/2026 — Projet dédié, monorepo
- **Contexte** : SenYummies fige le catalogue dans un fichier de config par client ; Maison China exige un catalogue vivant et multi-domaines.
- **Décision** : code source entièrement nouveau (pas une branche SenYummies), dans **un seul dépôt** : `backend/`, `frontend-client/`, `frontend-manager/`, `contrat_api/`. Un seul développeur pour l'instant : un monorepo évite de synchroniser trois dépôts et permet de faire évoluer contrat + backend + fronts dans le même commit.
- **Repris de SenYummies** (briques éprouvées, réécrites) : JWT par rôle relu en base à chaque requête, format d'erreur `{code, message, field}`, préfixe `/api/v1`, 401 vs 403 explicites, Flyway + Hibernate `validate`, montants entiers en F CFA, lignes de commande figées, jeton de suivi invité (empreinte SHA-256 seule en base), interface `PaymentProvider` avec prestataire simulé, comptes de dev par variable d'environnement, vérification de configuration en profil prod.

## 24/12/2026 — Catalogue : 3 tables à hiérarchie fixe
Voir [modele-donnees.md](modele-donnees.md). Visibilité calculée à la lecture (élément + parents ACTIF), archivage au lieu de suppression.

## 24/12/2026 — Rôles et routes
- 5 rôles : `GERANT`, `MANAGER`, `VENDEUR`, `PREPARATION` (équivalent générique de `CUISINE`), `LIVREUR`.
- Écriture du catalogue : Gérante seule (cahier des charges 4.2), sauf disponible/rupture (voir 24/12/2026 — Rupture par le Vendeur).
- Vocabulaire de l'API en français (`/domaines`, `/commandes`, `/personnel`…), champs en camelCase français.

## 24/12/2026 — Commandes
- Statut unique par commande, même multi-domaines (voir modele-donnees.md §7).
- Transitions : PREPARATION prépare (PAYEE→EN_PREPARATION→PRETE) ; LIVREUR prend en charge puis livre (il devient seul responsable de « LIVREE ») ; VENDEUR remet les retraits ; seuls MANAGER/GERANT annulent (CREEE ou PAYEE ; une commande payée annulée est marquée « remboursement à signaler »). CREEE→PAYEE n'est jamais manuel.
- Canal déduit de l'appelant : sans jeton = `EN_LIGNE` (nom + téléphone obligatoires, paiement en ligne uniquement) ; jeton VENDEUR/MANAGER/GERANT = `COMPTOIR` (espèces acceptées, encaissées immédiatement).
- Frais de livraison : forfait unique configurable (`APP_LIVRAISON_FRAIS`, 1 500 F CFA par défaut) en attendant des zones tarifaires.

## 24/12/2026 — Environnement de dev
- Projet Docker Compose nommé explicitement `maisonchine` (leçon de l'incident SenYummies du 08/10/2026 : ne jamais partager un nom de projet générique).
- Ports hôte distincts de SenYummies : backend **8180**, MySQL **127.0.0.1:3316** ; fronts prévus sur **5183** (client) et **5184** (manager), déjà autorisés en CORS.

## 24/12/2026 — Rupture par le Vendeur (validé)
- **Contexte** : c'est le Vendeur, au comptoir, qui constate en premier qu'un article est épuisé.
- **Décision** : `PATCH /produits/{id}/disponibilite` est ouvert aux rôles GERANT et VENDEUR. Tout le reste (créer, modifier, archiver un domaine, une catégorie ou un produit ; nom, prix, photo) reste réservé à la Gérante.

## 24/12/2026 — Maison China Manager v0.1 (partie Gérante)
- React 18 + Vite 6 + React Router 7, sans bibliothèque de composants : CSS maison aux couleurs du cahier des charges (blanc, rose #FF4FA3 pour les actions, texte #141414). Texte foncé sur les boutons roses (le blanc sur ce rose ne passe pas le contraste AA).
- Navigation du catalogue en trois niveaux (Domaines › Catégories › Produits) avec fil d'Ariane, plutôt qu'un écran unique : c'est le modèle mental de la Gérante et chaque liste reste courte.
- Changement de statut toujours confirmé ; pour un domaine ou une catégorie, la fenêtre compte le contenu masqué et l'écrit en clair. Archiver un conteneur non vide exige de cocher une case. « Restaurer » remet en ACTIF.
- La bascule disponible/rupture est immédiate (un clic, sans confirmation) : action fréquente et sans conséquence durable.
- Tableaux affichés en fiches empilées sous 800 px ; test e2e garde-fou : aucun débordement horizontal à 360 px.
- Tests e2e Playwright contre le vrai backend Docker (pas de simulation de l'API) ; chaque passage archive les données qu'il a créées.

## 24/12/2026 — App Client v0.1 (catalogue et panier)
- Périmètre volontairement serré : navigation du catalogue et panier. Ni commande ni paiement ; « Commander » est affiché désactivé.
- Filtres du catalogue stockés dans l'URL (`?domaineId=…&tri=…&page=…`) : liens partageables, bouton retour du navigateur fiable. Tout changement de filtre revient à la page 1 ; changer de domaine efface la catégorie.
- Panier côté navigateur uniquement (`localStorage`, format versionné, relu de façon tolérante). Prix capturés à l'ajout puis actualisés à l'ouverture du panier ; un produit passé en rupture ou retiré est conservé, signalé et sorti du total plutôt que supprimé en silence.
- Récapitulatif par domaine calculé comme le backend (ordre de première apparition). Frais de livraison non ajoutés au total : simple mention « 1 500 F CFA si livraison », le mode n'étant choisi qu'au checkout.
- Pas d'image par domaine dans le modèle : tuiles en couleurs pastel (stables par identifiant). Produits sans photo : initiales sur fond pastel.
- Tests e2e Playwright en lecture seule contre le vrai backend (catalogue de démo) ; seule la pagination est simulée (13 produits < 24 par page).

## 24/12/2026 — Branches et CI
- Même schéma que SenYummies : `develop` → `staging` → `preprod` → `main`. Branche par défaut : `develop`. On travaille sur une branche issue de `develop`, puis on promeut par Pull Request.
- Les 4 branches sont protégées : Pull Request obligatoire (sans relecture exigée pour l'instant), vérification « CI » verte obligatoire, pas de push direct (administrateur compris), pas de force push ni de suppression.
- Un seul workflow (`.github/workflows/ci.yml`) avec un job par dossier, lancé seulement si le dossier change. Filtrage dans le workflow plutôt que par `on.paths`, pour qu'une PR qui ne touche aucun dossier ne reste pas bloquée en attente d'un statut jamais publié. Le job final « CI » résume les autres.
- Backend : `mvn verify`. Fronts : ESLint, tests unitaires, `npm audit --audit-level=high`, build. Les tests e2e Playwright (qui exigent le backend Docker) restent locaux.

## 24/12/2026 — App Client v0.2 (commande et suivi)
- Commande sur une seule page (mode, coordonnées, paiement, récapitulatif), pas un tunnel en plusieurs écrans : trois blocs courts, total toujours visible.
- Frais de livraison affichés avec la constante 1 500 F CFA (même valeur que `APP_LIVRAISON_FRAIS`) ; le total qui fait foi est celui renvoyé par le serveur, affiché sur la confirmation.
- Moyens de paiement codés dans le front à partir de l'enum du contrat (sans `ESPECES`) : l'API n'a pas d'endpoint qui les liste.
- Panier vidé seulement en cas de succès. Un article indisponible bloque la commande jusqu'à son retrait (pas d'exclusion silencieuse).
- Jeton de suivi mémorisé sur l'appareil ; lien de suivi avec le jeton dans le fragment `#`. La page de suivi lit le statut à la demande (bouton « Actualiser »).
- Mention « Paiement de démonstration » visible tant que le prestataire est simulé.

## 24/12/2026 — Manager v0.2 : Préparation et Livreur
- Préparation en deux gestes, comme le cycle backend : « Commencer la préparation » (Payée → En préparation) puis « Marquer prête ». La section « En préparation » s'affiche en premier : on finit ce qu'on a commencé.
- Files triées des plus anciennes aux plus récentes (l'API trie à l'inverse : tri fait dans le front, sur les 100 premières).
- Boutons pilotés par `actionsPossibles` (renvoyé par le serveur) et limités aux actions de l'écran : une Manager ne verra jamais « Annuler » ici.
- Passages sans fenêtre de confirmation : gestes fréquents, faits en boutique ou dans la rue, un clic suffit.
- Livreur : téléphone et détail des articles affichés seulement pour ses livraisons en cours ; pour les commandes prêtes, l'adresse suffit à choisir sa course.
- « Historique » du Livreur laissé « bientôt » (hors périmètre de cette étape).

## 24/12/2026 — Identité visuelle, pied de page, catalogue de lancement
- Le logo rond de la cliente sert d'en-tête au Client et au Manager. La photo de la façade sert de bannière d'accueil au Client. Droits à confirmer, voir `CREDITS.md`.
- Pied de page du Client : adresse « Maison China, rue Mame Ndiaye Savon, Pikine, Dakar ». **Le téléphone `+221 70 000 00 00` est un numéro fictif provisoire, à confirmer avec la cliente.** Il n'est pas cliquable tant qu'il n'est pas confirmé ; la valeur est dans `frontend-client/src/utils/contact.js`.
- Réseaux sociaux : icônes TikTok, Instagram, WhatsApp et Facebook (chemins SVG de Simple Icons, licence CC0) affichées **sans lien** tant que les comptes ne sont pas connus. Aucune URL inventée. Pour rendre une icône cliquable, il suffit de renseigner son URL dans `CONTACT.reseaux` (`frontend-client/src/utils/contact.js`).
- Nom affiché : « Maison China ». Les identifiants techniques restent en `maisonchine` (base, projet Docker, paquet Java, clés localStorage, tunnels). Le slogan « Fini les voyages en Chine » parle du pays et ne change pas.
- Catalogue de lancement chargé en profil dev (`R__demo_catalogue.sql`) : 6 domaines, 16 catégories, 40 produits, tous avec une photo. Une photo Unsplash par catégorie, ce ne sont pas les vrais produits (voir `CREDITS.md`).
- Catégories des 5 nouveaux domaines (proposées par l'équipe, à valider) :
  - Habillement : Hauts & ensembles ; Robes, jupes & boubous.
  - Chaussures : Baskets & chaussures de ville ; Sandales & claquettes.
  - Électronique & accessoires : Audio ; Charge & batteries ; Montres connectées.
  - Maison & déco : Arts de la table ; Déco & rangement.
  - Bijoux & accessoires de mode : Bijoux & lunettes ; Sacs & ceintures.
- Les anciens domaines de démo 2 à 5 sont repris pour Habillement, Électronique & accessoires, Maison & déco et Bijoux & accessoires de mode : même id, nouveau nom. Leurs anciennes catégories restent archivées. Chaussures, les nouvelles catégories et les nouveaux produits utilisent des ids à partir de 1001, au-dessus des ids créés par les tests.
- Les anciennes données de démonstration sont archivées et non supprimées, car d'anciennes commandes les référencent. Le script réserve des plages d'ids (101+, 1001+) pour ne pas entrer en collision avec des données de test.
- Les tests e2e du Client créent un domaine de test temporaire (« Maison test e2e ») pour couvrir le panier multi-domaines, puis l'archivent.
- Le chargement du catalogue en production n'est pas encore décidé : saisie par la Gérante dans le Manager, ou script d'import.

## 24/12/2026 — Vente au comptoir (Vendeur) : remise immédiate, option A (validé)
- `POST /commandes` accepte `remiseImmediate: true`, uniquement pour le canal COMPTOIR (jeton du personnel) et le mode RETRAIT. Si le paiement est confirmé dans la même requête, la commande est créée directement en `RETIREE`. L'historique reste complet (CREEE → PAYEE → RETIREE) et la remise est attribuée au vendeur connecté. Elle ne passe pas par la file de préparation. Contrat 0.3.0, sans migration.
- Paiement non confirmé dans la requête (cas d'un futur vrai prestataire asynchrone) : `409 PAIEMENT_NON_CONFIRME`, toute la transaction est annulée et rien n'est enregistré. À revoir le jour où un prestataire réel est branché : un paiement initié puis refusé ici devra être annulé chez lui, ou la remise immédiate limitée aux espèces.
- Écran Caisse (Vendeur, mobile d'abord) :
  - catalogue en lecture seule (recherche, filtre par domaine, ruptures visibles mais non ajoutables) ;
  - panier (quantités 1 à 50) ;
  - espèces par défaut, Wave, Orange Money, Mixx by Yas et carte possibles ;
  - reçu à l'écran construit depuis la réponse du serveur.
- Hors périmètre de cette étape : calcul de la monnaie à rendre, impression du reçu, nom ou téléphone du client au comptoir, et panier conservé après un rechargement de la page.
- `scripts/verifier-api.py` adapté au catalogue de lancement (ses anciens ids de démonstration étaient archivés depuis la PR #5).

## Reporté (prochaines étapes)
- Vrai prestataire de paiement + webhook signé (la commande restera alors `CREEE` jusqu'à notification) ; expiration des commandes non payées.
- Temps réel (SSE) pour le suivi et les écrans Préparation/Livreur.
- En-tête `Idempotency-Key` sur `POST /commandes`, limitation de débit par IP.
- Tableau de bord Manager (commandes, chiffre d'affaires).
- CI : analyses de sécurité comme SenYummies (CodeQL, Semgrep, Trivy, ZAP) et e2e Playwright contre un backend démarré dans la CI.
- Tests d'intégration Testcontainers dans le build (aujourd'hui : tests unitaires + `scripts/verifier-api.py` contre l'environnement Docker).
