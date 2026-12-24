-- V1 : comptes du personnel (5 roles : GERANT, MANAGER, VENDEUR, PREPARATION, LIVREUR).
CREATE TABLE `personnel` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `identifiant` varchar(50) NOT NULL,
  `prenom` varchar(60) DEFAULT NULL,
  `nom` varchar(60) DEFAULT NULL,
  `telephone` varchar(16) DEFAULT NULL,
  `mot_de_passe_hash` varchar(255) NOT NULL,
  `role` varchar(20) NOT NULL,
  `actif` bit(1) NOT NULL DEFAULT b'1',
  `doit_changer_mot_de_passe` bit(1) NOT NULL DEFAULT b'0',
  `version` bigint NOT NULL DEFAULT 0,
  `cree_le` datetime(6) NOT NULL,
  `modifie_le` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_personnel_identifiant` (`identifiant`),
  CONSTRAINT `ck_personnel_role` CHECK (`role` IN ('GERANT', 'MANAGER', 'VENDEUR', 'PREPARATION', 'LIVREUR'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
