# Modèle de données — Maison Chine

> Statut : V1 (MVP), décembre 2026. Schéma réel : `backend/src/main/resources/db/migration/V1..V3`.

## 1. Le besoin structurant

La Gérante doit pouvoir créer, modifier, masquer ou retirer **un produit, une catégorie ou un domaine entier**, à tout moment, depuis le back-office, sans intervention technique. Contrairement à SenYummies (catalogue préparé une fois dans un fichier de configuration par client), **aucune ligne de catalogue n'existe dans le code ni dans un fichier de config** : domaines, catégories et produits sont des lignes de base de données, gérées par l'API.

## 2. Schéma retenu : trois tables, hiérarchie fixe à 2 niveaux

```mermaid
erDiagram
    domaines ||--o{ categories : contient
    categories ||--o{ produits : contient
    produits ||--o{ lignes_commande : "référencé par (figé)"
    commandes ||--|{ lignes_commande : contient
    commandes ||--|{ historique_statuts_commande : trace

    domaines {
        bigint id PK
        varchar nom UK "unique, casse+accents ignorés"
        varchar description
        varchar statut "ACTIF | INACTIF | ARCHIVE"
        int position "ordre d'affichage"
        bigint version "verrou optimiste"
    }
    categories {
        bigint id PK
        bigint domaine_id FK
        varchar nom "unique par domaine"
        varchar description
        varchar statut
        int position
        bigint version
    }
    produits {
        bigint id PK
        bigint categorie_id FK
        varchar nom
        varchar description
        bigint prix "F CFA entier, > 0"
        varchar photo_url
        bit disponible "disponible / rupture"
        varchar statut
        int position
        bigint version
    }
```

Les trois tables partagent les mêmes colonnes de gestion (`nom`, `description`, `statut`, `position`, `version`, `cree_le`, `modifie_le`) ; côté Java elles héritent d'une même classe `ElementCatalogue`.

## 3. Pourquoi ce choix (et pas un autre)

| Option envisagée | Verdict | Raison |
|---|---|---|
| **3 tables Domaine › Catégorie › Produit** (retenu) | ✅ | Colle exactement au vocabulaire du cahier des charges et de la Gérante. Clés étrangères réelles, contraintes d'unicité simples, requêtes lisibles (`JOIN` à 2 niveaux), aucune récursivité. |
| Table unique auto-référencée (`noeuds.parent_id`, arbre de profondeur libre) | ❌ | Sur-ingénierie : le besoin est à 2 niveaux, pas N. Imposerait requêtes récursives, règles « un produit ne peut être que sur une feuille », et un back-office plus complexe pour la Gérante. |
| Domaine comme simple champ texte/enum sur la catégorie | ❌ | Un domaine a sa propre vie (description, ordre, activation/archivage en bloc) : il lui faut sa ligne. Un enum le figerait dans le code — exactement l'erreur à éviter. |
| Attributs dynamiques (EAV, JSON de caractéristiques par domaine) | ❌ (V2) | Utile pour les variantes (taille, couleur, parfum), explicitement hors MVP : chaque variante est une fiche produit séparée. |
| Produit dans plusieurs catégories (table de liaison N-N) | ❌ | Pas demandé ; compliquerait la visibilité et le récapitulatif par domaine des commandes. |

Si un jour un 3ᵉ niveau devient nécessaire (ex. sous-catégories), il s'ajoute par une table ou une colonne `parent_id` sur `categories`, sans casser l'API existante.

## 4. Cycle de vie : `statut` + visibilité calculée

Un seul champ `statut` par élément, mêmes valeurs aux trois niveaux :

- **ACTIF** — visible des clients, *si ses parents le sont aussi* ;
- **INACTIF** — masqué temporairement (saison, réassort) ; toujours dans les listes de la Gérante ;
- **ARCHIVE** — retiré du catalogue et des listes par défaut, conservé en base, restaurable.

Le produit a en plus `disponible` (vrai/faux) : **rupture ≠ masqué**. Un produit en rupture reste visible, marqué, mais ne peut pas être commandé (pas de quantité en stock au MVP).

**Règle de visibilité (le point clé) :** un élément est visible des clients si lui **et tous ses parents** sont `ACTIF`. Cette règle est **calculée à la lecture** (jointure), jamais recopiée sur les enfants. Conséquence : masquer le domaine « Électronique » masque instantanément ses catégories et produits ; le réactiver les fait revenir *exactement* dans l'état où ils étaient (un produit que la Gérante avait elle-même mis INACTIF le reste). Aucune mise à jour en cascade, donc aucun risque d'état incohérent.

Qui voit quoi :

| Appelant | Ce qu'il voit |
|---|---|
| Client (anonyme), Vendeur, Manager, Préparation, Livreur | Le visible uniquement (les rayons de la caisse suivent donc toujours le vrai catalogue du moment) |
| Gérante | ACTIF + INACTIF, et ARCHIVE avec `inclureArchives=true` |

Garde-fous : on ne range rien dans un parent archivé, et on ne restaure pas un enfant dont le parent est archivé (`409 PARENT_ARCHIVE`).

## 5. Pas de suppression physique

Le catalogue ne se supprime pas, il s'archive : les lignes de commande référencent les produits (clé étrangère), et l'historique des ventes doit rester intact. C'est aussi plus sûr pour la Gérante (une erreur se rattrape en restaurant).

## 6. Unicité des noms

- Domaine : nom unique ; catégorie : nom unique **dans son domaine** (« Femme » peut exister en Habillement et en Accessoires) ; produit : pas d'unicité (les variantes ont des noms proches).
- La collation MySQL `utf8mb4_0900_ai_ci` rend la comparaison insensible à la casse **et aux accents** : « electronique » est refusé si « Électronique » existe. Les éléments archivés comptent : la Gérante est invitée à restaurer plutôt qu'à recréer un doublon.

## 7. Commandes et panier multi-domaines

- Une commande = un panier qui peut mélanger librement tous les domaines.
- Chaque `lignes_commande` **fige** au moment de l'achat : nom, prix unitaire, catégorie (id + nom) et domaine (id + nom). Renommer, déplacer ou changer le prix d'un produit ensuite ne modifie jamais une commande passée.
- La commande garde **un statut unique** (`CREEE → PAYEE → EN_PREPARATION → PRETE → EN_LIVRAISON → LIVREE`, ou `PRETE → RETIREE`, plus `ANNULEE`) : un seul commerce, une seule équipe de préparation, un seul colis. Le domaine figé sur chaque ligne sert à préparer par rayon ; l'API renvoie un récapitulatif `domaines[]` (articles et sous-total par domaine).
- Découper une commande en sous-commandes par domaine n'aurait de sens qu'avec plusieurs vendeurs indépendants (feuille de route V3).
- `historique_statuts_commande` trace chaque passage : qui (identifiant, `client` ou `systeme`), quand, avec quel rôle.
- Montants en F CFA entiers (`bigint`), recalculés par le serveur ; contrainte `total = sous_total + frais_livraison` en base.

## 8. Évolutions prévues (sans refonte)

- **V2 variantes** : table `variantes_produit` (produit_id, libellé, prix optionnel) ; les fiches séparées actuelles restent valides.
- **V2 stock réel** : colonne `quantite_stock` sur produit (ou sur variante) ; `disponible` devient calculé.
- **V3 multi-vendeurs** : table `vendeurs` + `vendeur_id` sur produit ; c'est seulement là que des sous-commandes par vendeur deviendraient pertinentes.
