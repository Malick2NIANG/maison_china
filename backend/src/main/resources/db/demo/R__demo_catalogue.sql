-- Catalogue de lancement Maison Chine (profil dev uniquement, jamais en prod).
-- Source : catalogue fourni par l'operateur le 15/12/2026 (ancien deploiement
-- mame-ndiaye-savon) : domaine Cosmetique, 5 categories, 17 produits. Prix a
-- confirmer avec la cliente ; descriptions a faire relire (voir CREDITS.md).
-- Les autres domaines (Habillement, Chaussures...) attendent la liste reelle.
--
-- Rejouable : ids fixes + ON DUPLICATE KEY UPDATE (le script fait foi en dev).
-- Ids possedes par ce script : domaine 1, categories 1-3 et 101+, produits 101+
-- (jamais d'id susceptible d'avoir ete cree par le back-office ou les tests).
-- Photos : db/demo/photos/*.jpg, copiees au demarrage dans le dossier des photos
-- (PhotosDemo, profil dev) et servies par GET /api/v1/photos/{nom}.

-- Ancien jeu de demonstration (5 domaines / 13 produits) : archive, pas supprime
-- (des commandes de dev y font reference).
UPDATE produits SET statut = 'ARCHIVE', modifie_le = NOW(6) WHERE id BETWEEN 1 AND 13 AND statut <> 'ARCHIVE';
UPDATE categories SET statut = 'ARCHIVE', modifie_le = NOW(6) WHERE id BETWEEN 4 AND 10 AND statut <> 'ARCHIVE';
UPDATE domaines SET statut = 'ARCHIVE', modifie_le = NOW(6) WHERE id BETWEEN 2 AND 5 AND statut <> 'ARCHIVE';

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
