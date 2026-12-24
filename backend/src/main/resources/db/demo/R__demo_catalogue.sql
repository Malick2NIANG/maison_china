-- Donnees de DEMONSTRATION (profil dev uniquement, jamais en prod).
-- Un point de depart pour les frontends : la Gerante modifie / archive / ajoute
-- tout cela depuis le back-office. INSERT IGNORE + ids fixes : rejouable sans doublon.
-- Prix fictifs en F CFA.

INSERT IGNORE INTO domaines (id, nom, description, statut, position, version, cree_le, modifie_le) VALUES
 (1, 'Cosmétique', 'Savons, crèmes, gommages, huiles et parfums', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (2, 'Habillement', 'Vêtements femme, homme et enfant', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (3, 'Électronique', 'Téléphones, accessoires et petit électroménager', 'ACTIF', 3, 0, NOW(6), NOW(6)),
 (4, 'Maison', 'Cuisine, décoration et linge de maison', 'ACTIF', 4, 0, NOW(6), NOW(6)),
 (5, 'Accessoires', 'Sacs, montres, bijoux', 'ACTIF', 5, 0, NOW(6), NOW(6));

INSERT IGNORE INTO categories (id, domaine_id, nom, description, statut, position, version, cree_le, modifie_le) VALUES
 (1, 1, 'Savons', NULL, 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (2, 1, 'Crèmes et laits', NULL, 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (3, 1, 'Parfums', NULL, 'ACTIF', 3, 0, NOW(6), NOW(6)),
 (4, 2, 'Femme', NULL, 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (5, 2, 'Homme', NULL, 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (6, 3, 'Téléphones', NULL, 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (7, 3, 'Écouteurs et audio', NULL, 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (8, 4, 'Cuisine', NULL, 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (9, 5, 'Sacs', NULL, 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (10, 5, 'Montres', NULL, 'ACTIF', 2, 0, NOW(6), NOW(6));

INSERT IGNORE INTO produits (id, categorie_id, nom, description, prix, photo_url, disponible, statut, position, version, cree_le, modifie_le) VALUES
 (1, 1, 'Savon au karité 200 g', 'Savon artisanal au beurre de karité', 2500, NULL, b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (2, 1, 'Savon gommant au café 150 g', NULL, 3000, NULL, b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (3, 2, 'Lait corporel éclat 400 ml', NULL, 7500, NULL, b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (4, 2, 'Crème visage hydratante 50 ml', NULL, 9000, NULL, b'0', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (5, 3, 'Eau de parfum Oud 100 ml', NULL, 25000, NULL, b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (6, 4, 'Robe longue wax - taille M', NULL, 18000, NULL, b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (7, 4, 'Robe longue wax - taille L', NULL, 18000, NULL, b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (8, 5, 'Chemise lin homme - taille L', NULL, 15000, NULL, b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (9, 6, 'Smartphone 128 Go double SIM', NULL, 95000, NULL, b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (10, 7, 'Écouteurs sans fil', NULL, 12000, NULL, b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (11, 8, 'Mixeur blender 1,5 L', NULL, 22000, NULL, b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (12, 9, 'Sac à main cuir synthétique', NULL, 20000, NULL, b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (13, 10, 'Montre acier femme', NULL, 30000, NULL, b'1', 'ACTIF', 1, 0, NOW(6), NOW(6));
