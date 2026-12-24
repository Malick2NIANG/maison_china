-- Catalogue de lancement Maison China (profil dev uniquement, jamais en prod).
-- Source : catalogue fourni par l'operateur le 15/12/2026 (ancien deploiement
-- mame-ndiaye-savon) : domaine Cosmetique, 5 categories, 17 produits ; liste
-- des 5 autres domaines (23 produits) fournie par l'operateur le 24/12/2026.
-- Total : 6 domaines, 16 categories, 40 produits. Prix a confirmer avec la
-- cliente ; descriptions a faire relire (voir CREDITS.md).
--
-- Rejouable : ids fixes + ON DUPLICATE KEY UPDATE (le script fait foi en dev).
-- Ids possedes par ce script : domaines 1-5 et 1001, categories 1-3, 101-102 et
-- 1001-1011, produits 101-117 et 1001-1023
-- (jamais d'id susceptible d'avoir ete cree par le back-office ou les tests).
-- Photos : db/demo/photos/*.jpg, copiees au demarrage dans le dossier des photos
-- (PhotosDemo, profil dev) et servies par GET /api/v1/photos/{nom}.

-- Ancien jeu de demonstration (5 domaines / 13 produits) : archive, pas supprime
-- (des commandes de dev y font reference).
UPDATE produits SET statut = 'ARCHIVE', modifie_le = NOW(6) WHERE id BETWEEN 1 AND 13 AND statut <> 'ARCHIVE';
UPDATE categories SET statut = 'ARCHIVE', modifie_le = NOW(6) WHERE id BETWEEN 4 AND 10 AND statut <> 'ARCHIVE';
-- Domaines 2-5 : repris (renommes et reactives) par le catalogue de lancement ci-dessous.

INSERT INTO domaines (id, nom, description, statut, position, version, cree_le, modifie_le) VALUES
 (1, 'Cosmétique', 'Savons, crèmes, gommages, huiles et parfums', 'ACTIF', 1, 0, NOW(6), NOW(6))
ON DUPLICATE KEY UPDATE nom = VALUES(nom), description = VALUES(description), statut = VALUES(statut), position = VALUES(position), modifie_le = NOW(6);

INSERT INTO categories (id, domaine_id, nom, description, statut, position, version, cree_le, modifie_le) VALUES
 (1, 1, 'Savons', NULL, 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (2, 1, 'Crèmes & laits corporels', NULL, 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (101, 1, 'Gommages & soins', NULL, 'ACTIF', 3, 0, NOW(6), NOW(6)),
 (102, 1, 'Huiles & sérums', NULL, 'ACTIF', 4, 0, NOW(6), NOW(6)),
 (3, 1, 'Parfums & brumes', NULL, 'ACTIF', 5, 0, NOW(6), NOW(6))
ON DUPLICATE KEY UPDATE domaine_id = VALUES(domaine_id), nom = VALUES(nom), statut = VALUES(statut), position = VALUES(position), modifie_le = NOW(6);

INSERT INTO produits (id, categorie_id, nom, description, prix, photo_url, disponible, statut, position, version, cree_le, modifie_le) VALUES
 (101, 1, 'Savon karité & vitamine E', 'Savon solide au beurre de karité et à la vitamine E. Mousse douce, pour le corps et les mains.', 2500, '/api/v1/photos/7d8033f4-843b-435d-9971-590c514d12fc.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (102, 1, 'Savon gommant au charbon actif', 'Savon au charbon végétal actif et à fines particules exfoliantes, pour le corps.', 3000, '/api/v1/photos/7d8033f4-843b-435d-9971-590c514d12fc.jpg', b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (103, 1, 'Savon noir traditionnel', 'Pâte de savon noir à base d''huiles végétales, à utiliser au hammam ou sous la douche.', 2000, '/api/v1/photos/7d8033f4-843b-435d-9971-590c514d12fc.jpg', b'1', 'ACTIF', 3, 0, NOW(6), NOW(6)),
 (104, 1, 'Savon à l''huile d''argan', 'Savon solide enrichi en huile d''argan, texture crémeuse, parfum léger.', 3000, '/api/v1/photos/7d8033f4-843b-435d-9971-590c514d12fc.jpg', b'1', 'ACTIF', 4, 0, NOW(6), NOW(6)),
 (105, 2, 'Crème corps karité intense', 'Crème riche au beurre de karité, texture fondante, à appliquer après la douche.', 5000, '/api/v1/photos/b0bd6470-de65-4245-af84-1561365007cc.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (106, 2, 'Lait corporel hydratant', 'Lait fluide aux huiles végétales, pénètre rapidement, pour tous les jours.', 4500, '/api/v1/photos/b0bd6470-de65-4245-af84-1561365007cc.jpg', b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (107, 2, 'Crème mains & pieds réparatrice', 'Crème épaisse au karité et à la glycérine pour les mains et les pieds secs.', 3500, '/api/v1/photos/b0bd6470-de65-4245-af84-1561365007cc.jpg', b'1', 'ACTIF', 3, 0, NOW(6), NOW(6)),
 (108, 2, 'Beurre de karité pur', 'Beurre de karité brut, sans parfum ajouté, pour le corps et les cheveux.', 4000, '/api/v1/photos/b0bd6470-de65-4245-af84-1561365007cc.jpg', b'1', 'ACTIF', 4, 0, NOW(6), NOW(6)),
 (109, 101, 'Gommage corps au café', 'Gommage au marc de café et aux huiles végétales, à masser sur peau humide puis rincer.', 4000, '/api/v1/photos/7b2d78b3-b5e9-49c2-bb70-a6d956aed629.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (110, 101, 'Gommage corps au sucre & miel', 'Gommage aux grains de sucre et au miel, texture onctueuse, à rincer à l''eau tiède.', 4000, '/api/v1/photos/7b2d78b3-b5e9-49c2-bb70-a6d956aed629.jpg', b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (111, 101, 'Masque corps à l''argile', 'Masque à l''argile naturelle, à appliquer en couche fine et à rincer après 10 minutes.', 4500, '/api/v1/photos/7b2d78b3-b5e9-49c2-bb70-a6d956aed629.jpg', b'1', 'ACTIF', 3, 0, NOW(6), NOW(6)),
 (112, 102, 'Huile corporelle nourrissante', 'Mélange d''huiles végétales, toucher sec, à appliquer sur peau propre.', 5000, '/api/v1/photos/27b8afc8-5a1e-49a0-a128-bc3fbf1e8ab6.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (113, 102, 'Sérum visage éclat', 'Sérum léger aux huiles végétales pour le soin quotidien du visage, quelques gouttes matin et soir.', 6000, '/api/v1/photos/27b8afc8-5a1e-49a0-a128-bc3fbf1e8ab6.jpg', b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (114, 102, 'Huile de massage relaxante', 'Huile de massage aux notes florales, glisse longue durée.', 5500, '/api/v1/photos/27b8afc8-5a1e-49a0-a128-bc3fbf1e8ab6.jpg', b'1', 'ACTIF', 3, 0, NOW(6), NOW(6)),
 (115, 3, 'Eau de parfum signature', 'Eau de parfum de la maison, flacon vaporisateur.', 12000, '/api/v1/photos/0b30b741-9c77-43de-9a26-018996aea1bd.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (116, 3, 'Brume corporelle parfumée', 'Brume légère à vaporiser sur le corps et les cheveux.', 6000, '/api/v1/photos/0b30b741-9c77-43de-9a26-018996aea1bd.jpg', b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (117, 3, 'Déodorant naturel', 'Déodorant en baume à base d''ingrédients d''origine naturelle, sans alcool.', 2500, '/api/v1/photos/0b30b741-9c77-43de-9a26-018996aea1bd.jpg', b'1', 'ACTIF', 3, 0, NOW(6), NOW(6))
ON DUPLICATE KEY UPDATE categorie_id = VALUES(categorie_id), nom = VALUES(nom), description = VALUES(description), prix = VALUES(prix), photo_url = VALUES(photo_url), disponible = VALUES(disponible), statut = VALUES(statut), position = VALUES(position), modifie_le = NOW(6);

-- Les 5 autres domaines (liste du 24/12/2026). Domaines 2-5 = anciens domaines
-- de demonstration repris (meme id, nouveau nom) ; Chaussures et les nouvelles
-- categories/produits en 1001+ (au-dessus de tout id cree par les tests).
INSERT INTO domaines (id, nom, description, statut, position, version, cree_le, modifie_le) VALUES
 (2, 'Habillement', 'Vêtements du quotidien, wax et tenues traditionnelles', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (1001, 'Chaussures', 'Baskets, chaussures de ville, sandales et claquettes', 'ACTIF', 3, 0, NOW(6), NOW(6)),
 (3, 'Électronique & accessoires', 'Audio, charge et montres connectées', 'ACTIF', 4, 0, NOW(6), NOW(6)),
 (4, 'Maison & déco', 'Arts de la table, décoration et rangement', 'ACTIF', 5, 0, NOW(6), NOW(6)),
 (5, 'Bijoux & accessoires de mode', 'Bijoux, lunettes, sacs et ceintures', 'ACTIF', 6, 0, NOW(6), NOW(6))
ON DUPLICATE KEY UPDATE nom = VALUES(nom), description = VALUES(description), statut = VALUES(statut), position = VALUES(position), modifie_le = NOW(6);

INSERT INTO categories (id, domaine_id, nom, description, statut, position, version, cree_le, modifie_le) VALUES
 (1001, 2, 'Hauts & ensembles', NULL, 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1002, 2, 'Robes, jupes & boubous', NULL, 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (1003, 1001, 'Baskets & chaussures de ville', NULL, 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1004, 1001, 'Sandales & claquettes', NULL, 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (1005, 3, 'Audio', NULL, 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1006, 3, 'Charge & batteries', NULL, 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (1007, 3, 'Montres connectées', NULL, 'ACTIF', 3, 0, NOW(6), NOW(6)),
 (1008, 4, 'Arts de la table', NULL, 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1009, 4, 'Déco & rangement', NULL, 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (1010, 5, 'Bijoux & lunettes', NULL, 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1011, 5, 'Sacs & ceintures', NULL, 'ACTIF', 2, 0, NOW(6), NOW(6))
ON DUPLICATE KEY UPDATE domaine_id = VALUES(domaine_id), nom = VALUES(nom), statut = VALUES(statut), position = VALUES(position), modifie_le = NOW(6);

INSERT INTO produits (id, categorie_id, nom, description, prix, photo_url, disponible, statut, position, version, cree_le, modifie_le) VALUES
 (1001, 1001, 'T-shirt coton uni', 'T-shirt unisexe en coton, coupe classique, plusieurs couleurs.', 3000, '/api/v1/photos/24f08d14-55f8-4d53-a6cd-9fe08ac7a77c.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1002, 1002, 'Robe wax imprimée', 'Robe en tissu wax, motifs colorés, coupe ample.', 8000, '/api/v1/photos/9447426e-df5e-464b-aba8-5d3892146468.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1003, 1001, 'Ensemble jogging', 'Haut et bas assortis, coton molletonné, confortable au quotidien.', 7000, '/api/v1/photos/24f08d14-55f8-4d53-a6cd-9fe08ac7a77c.jpg', b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (1004, 1001, 'Chemise homme manches longues', 'Chemise unie, coupe droite, pour le travail ou le quotidien.', 6000, '/api/v1/photos/24f08d14-55f8-4d53-a6cd-9fe08ac7a77c.jpg', b'1', 'ACTIF', 3, 0, NOW(6), NOW(6)),
 (1005, 1002, 'Jupe plissée', 'Jupe mi-longue plissée, taille haute.', 5000, '/api/v1/photos/9447426e-df5e-464b-aba8-5d3892146468.jpg', b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (1006, 1002, 'Boubou léger', 'Boubou traditionnel en tissu léger, pour les grandes occasions.', 10000, '/api/v1/photos/9447426e-df5e-464b-aba8-5d3892146468.jpg', b'1', 'ACTIF', 3, 0, NOW(6), NOW(6)),
 (1007, 1003, 'Sneakers unisexe', 'Baskets confortables au quotidien, semelle souple.', 9000, '/api/v1/photos/8379543e-f8b3-405f-9988-d237041d091d.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1008, 1004, 'Sandales femme', 'Sandales plates, plusieurs coloris.', 4000, '/api/v1/photos/c1753493-8243-4ea1-8ad5-91227835434c.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1009, 1003, 'Chaussures de ville homme', 'Chaussures en cuir synthétique, pour le bureau ou les sorties.', 12000, '/api/v1/photos/8379543e-f8b3-405f-9988-d237041d091d.jpg', b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (1010, 1004, 'Claquettes confort', 'Claquettes légères pour la maison ou la plage.', 2500, '/api/v1/photos/c1753493-8243-4ea1-8ad5-91227835434c.jpg', b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (1011, 1005, 'Écouteurs sans fil', 'Écouteurs Bluetooth avec étui de charge.', 6000, '/api/v1/photos/17f68b69-ec66-40a8-9aae-4a71f6914098.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1012, 1006, 'Chargeur rapide multi-ports', 'Chargeur secteur, plusieurs ports USB.', 3500, '/api/v1/photos/8a4804e7-9236-4a9d-a556-262adc99a1f0.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1013, 1006, 'Powerbank 10000mAh', 'Batterie externe, recharge un téléphone plusieurs fois.', 8000, '/api/v1/photos/8a4804e7-9236-4a9d-a556-262adc99a1f0.jpg', b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (1014, 1007, 'Montre connectée', 'Montre avec suivi d''activité, notifications, autonomie plusieurs jours.', 15000, '/api/v1/photos/4667b6d7-bff8-4487-b8f4-217ec735f1ca.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1015, 1005, 'Enceinte Bluetooth portable', 'Enceinte sans fil, autonomie plusieurs heures.', 10000, '/api/v1/photos/17f68b69-ec66-40a8-9aae-4a71f6914098.jpg', b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (1016, 1008, 'Lot de verres décoratifs', 'Lot de 6 verres, motifs assortis.', 5000, '/api/v1/photos/9bda5043-793b-40cc-ba5e-696ffc2cea20.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1017, 1009, 'Lampe LED d''ambiance', 'Lampe à poser, plusieurs teintes de lumière.', 6000, '/api/v1/photos/c4d7c472-c1e7-40f6-b423-6e4a025c098b.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1018, 1009, 'Organisateur de rangement', 'Organisateur en tissu pour placard ou tiroir.', 3500, '/api/v1/photos/c4d7c472-c1e7-40f6-b423-6e4a025c098b.jpg', b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (1019, 1008, 'Set de vaisselle 6 pièces', 'Assiettes assorties, 6 pièces.', 9000, '/api/v1/photos/9bda5043-793b-40cc-ba5e-696ffc2cea20.jpg', b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (1020, 1010, 'Collier fantaisie doré', 'Collier plaqué doré, plusieurs modèles.', 3000, '/api/v1/photos/80f4c3d4-75ed-407a-ab4c-492666fe755a.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1021, 1011, 'Sac à main tendance', 'Sac à main pour femme, plusieurs coloris.', 8000, '/api/v1/photos/ee769895-c4af-401c-9c23-d10dead6f7ac.jpg', b'1', 'ACTIF', 1, 0, NOW(6), NOW(6)),
 (1022, 1010, 'Lunettes de soleil', 'Protection UV, monture tendance.', 4000, '/api/v1/photos/80f4c3d4-75ed-407a-ab4c-492666fe755a.jpg', b'1', 'ACTIF', 2, 0, NOW(6), NOW(6)),
 (1023, 1011, 'Ceinture cuir synthétique', 'Ceinture unisexe, plusieurs tailles.', 3500, '/api/v1/photos/ee769895-c4af-401c-9c23-d10dead6f7ac.jpg', b'1', 'ACTIF', 2, 0, NOW(6), NOW(6))
ON DUPLICATE KEY UPDATE categorie_id = VALUES(categorie_id), nom = VALUES(nom), description = VALUES(description), prix = VALUES(prix), photo_url = VALUES(photo_url), disponible = VALUES(disponible), statut = VALUES(statut), position = VALUES(position), modifie_le = NOW(6);
