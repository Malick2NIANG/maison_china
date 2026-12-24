-- V3 : commandes (panier multi-domaines), lignes figees, historique des statuts.

CREATE TABLE `commandes` (
  -- Numero affiche (sequentiel a partir de 1001). Devinable : le client
  -- n'accede a sa commande qu'avec son jeton de suivi.
  `id` bigint NOT NULL AUTO_INCREMENT,
  `canal` varchar(10) NOT NULL,
  `mode` varchar(10) NOT NULL,
  `statut` varchar(16) NOT NULL,
  `moyen_paiement` varchar(15) NOT NULL,
  `statut_paiement` varchar(12) NOT NULL,
  `reference_paiement` varchar(100) DEFAULT NULL,
  `client_nom` varchar(120) DEFAULT NULL,
  `client_telephone` varchar(16) DEFAULT NULL,
  `adresse_livraison` varchar(200) DEFAULT NULL,
  `note` varchar(300) DEFAULT NULL,
  -- F CFA entiers, recalcules par le serveur
  `sous_total` bigint NOT NULL,
  `frais_livraison` bigint NOT NULL,
  `total` bigint NOT NULL,
  `livreur` varchar(50) DEFAULT NULL,
  `remboursement_a_signaler` bit(1) NOT NULL DEFAULT b'0',
  `jeton_suivi_empreinte` char(64) DEFAULT NULL,
  `cree_par` varchar(50) DEFAULT NULL,
  `version` bigint NOT NULL DEFAULT 0,
  `cree_le` datetime(6) NOT NULL,
  `modifie_le` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `ix_commandes_statut` (`statut`, `cree_le`),
  KEY `ix_commandes_cree_le` (`cree_le`),
  KEY `ix_commandes_livreur` (`livreur`, `cree_le`),
  KEY `ix_commandes_telephone` (`client_telephone`, `cree_le`),
  CONSTRAINT `ck_commandes_canal` CHECK (`canal` IN ('EN_LIGNE', 'COMPTOIR')),
  CONSTRAINT `ck_commandes_mode` CHECK (`mode` IN ('LIVRAISON', 'RETRAIT')),
  CONSTRAINT `ck_commandes_statut` CHECK (`statut` IN ('CREEE', 'PAYEE', 'EN_PREPARATION', 'PRETE', 'EN_LIVRAISON', 'LIVREE', 'RETIREE', 'ANNULEE')),
  CONSTRAINT `ck_commandes_moyen` CHECK (`moyen_paiement` IN ('WAVE', 'ORANGE_MONEY', 'MIXX_BY_YAS', 'CARTE', 'ESPECES')),
  CONSTRAINT `ck_commandes_paiement` CHECK (`statut_paiement` IN ('EN_ATTENTE', 'PAYE', 'ECHOUE')),
  CONSTRAINT `ck_commandes_montants` CHECK (`sous_total` >= 0 AND `frais_livraison` >= 0 AND `total` = `sous_total` + `frais_livraison`)
) ENGINE=InnoDB AUTO_INCREMENT=1001 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `lignes_commande` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `commande_id` bigint NOT NULL,
  `position` int NOT NULL,
  `produit_id` bigint NOT NULL,
  -- Instantane du catalogue au moment de la commande (nom, prix, rayon).
  `nom` varchar(120) NOT NULL,
  `categorie_id` bigint NOT NULL,
  `categorie_nom` varchar(120) NOT NULL,
  `domaine_id` bigint NOT NULL,
  `domaine_nom` varchar(120) NOT NULL,
  `prix_unitaire` bigint NOT NULL,
  `quantite` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `ix_lignes_commande` (`commande_id`, `position`),
  KEY `ix_lignes_domaine` (`domaine_id`),
  CONSTRAINT `fk_lignes_commande` FOREIGN KEY (`commande_id`) REFERENCES `commandes` (`id`) ON DELETE CASCADE,
  -- Les produits ne sont jamais supprimes (archives) : la reference reste valide.
  CONSTRAINT `fk_lignes_produit` FOREIGN KEY (`produit_id`) REFERENCES `produits` (`id`),
  CONSTRAINT `ck_lignes_quantite` CHECK (`quantite` BETWEEN 1 AND 50),
  CONSTRAINT `ck_lignes_prix` CHECK (`prix_unitaire` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `historique_statuts_commande` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `commande_id` bigint NOT NULL,
  `statut` varchar(16) NOT NULL,
  `horodatage` datetime(6) NOT NULL,
  `acteur` varchar(50) NOT NULL,
  `role` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `ix_historique_commande` (`commande_id`, `horodatage`),
  CONSTRAINT `fk_historique_commande` FOREIGN KEY (`commande_id`) REFERENCES `commandes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
