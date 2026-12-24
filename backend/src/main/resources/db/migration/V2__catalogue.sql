-- V2 : catalogue dynamique, 3 tables a hierarchie fixe : domaines > categories > produits.
-- Tout est cree par la Gerante via l'API : aucune ligne de catalogue n'est
-- declaree dans le code ni dans un fichier de configuration (voir docs/modele-donnees.md).
--
-- statut : ACTIF (visible), INACTIF (masque temporairement), ARCHIVE (retire,
-- conserve pour l'historique). La visibilite client se calcule a la lecture :
-- un element n'est visible que si lui ET ses parents sont ACTIF.
--
-- Collation utf8mb4_0900_ai_ci : l'unicite des noms ignore casse et accents
-- ("Electronique" = "électronique"), ce qui evite les doublons de saisie.

CREATE TABLE `domaines` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `nom` varchar(120) NOT NULL,
  `description` varchar(2000) DEFAULT NULL,
  `statut` varchar(10) NOT NULL DEFAULT 'ACTIF',
  `position` int NOT NULL DEFAULT 0,
  `version` bigint NOT NULL DEFAULT 0,
  `cree_le` datetime(6) NOT NULL,
  `modifie_le` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_domaines_nom` (`nom`),
  KEY `ix_domaines_statut` (`statut`, `position`),
  CONSTRAINT `ck_domaines_statut` CHECK (`statut` IN ('ACTIF', 'INACTIF', 'ARCHIVE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `categories` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `domaine_id` bigint NOT NULL,
  `nom` varchar(120) NOT NULL,
  `description` varchar(2000) DEFAULT NULL,
  `statut` varchar(10) NOT NULL DEFAULT 'ACTIF',
  `position` int NOT NULL DEFAULT 0,
  `version` bigint NOT NULL DEFAULT 0,
  `cree_le` datetime(6) NOT NULL,
  `modifie_le` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_categories_domaine_nom` (`domaine_id`, `nom`),
  KEY `ix_categories_statut` (`statut`, `position`),
  CONSTRAINT `fk_categories_domaine` FOREIGN KEY (`domaine_id`) REFERENCES `domaines` (`id`),
  CONSTRAINT `ck_categories_statut` CHECK (`statut` IN ('ACTIF', 'INACTIF', 'ARCHIVE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `produits` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `categorie_id` bigint NOT NULL,
  `nom` varchar(120) NOT NULL,
  `description` varchar(2000) DEFAULT NULL,
  -- F CFA, entier
  `prix` bigint NOT NULL,
  `photo_url` varchar(500) DEFAULT NULL,
  -- disponible / rupture (pas de quantite en stock au MVP)
  `disponible` bit(1) NOT NULL DEFAULT b'1',
  `statut` varchar(10) NOT NULL DEFAULT 'ACTIF',
  `position` int NOT NULL DEFAULT 0,
  `version` bigint NOT NULL DEFAULT 0,
  `cree_le` datetime(6) NOT NULL,
  `modifie_le` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `ix_produits_categorie` (`categorie_id`, `statut`, `position`),
  KEY `ix_produits_prix` (`statut`, `prix`),
  CONSTRAINT `fk_produits_categorie` FOREIGN KEY (`categorie_id`) REFERENCES `categories` (`id`),
  CONSTRAINT `ck_produits_statut` CHECK (`statut` IN ('ACTIF', 'INACTIF', 'ARCHIVE')),
  CONSTRAINT `ck_produits_prix` CHECK (`prix` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
