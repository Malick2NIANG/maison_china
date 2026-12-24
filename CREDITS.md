# Provenance des images et des données

## Identité visuelle
- `frontend-client/src/assets/logo.webp`, `frontend-manager/src/assets/logo.webp` : logo rond de la cliente (photo de la cliente avec ses produits), fourni par l'opérateur. Réduit à 192 × 192 px en WebP. **Droit à l'image à confirmer avec la cliente.**
- `frontend-client/src/assets/facade-maison-chine.jpg` : photo de la façade de l'immeuble (enseignes « Bienvenue », « Maison Chine », « Mame Ndiaye Savon »), fournie par l'opérateur le 15/12/2026. Réduite à 726 × 1280 px.

## Icônes des réseaux sociaux
- `frontend-client/src/utils/reseaux.js` : chemins SVG TikTok, Instagram, WhatsApp et Facebook tirés de [Simple Icons](https://simpleicons.org) 16.41.0, sous licence [CC0 1.0](https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md). Ces logos restent des marques de leurs propriétaires et ne servent qu'à renvoyer vers les comptes de la boutique.

## Catalogue de lancement
- `backend/src/main/resources/db/demo/R__demo_catalogue.sql` : domaine Cosmétique, 5 catégories et 17 produits. Les noms et les prix ont été fournis par l'opérateur le 15/12/2026 et repris du projet d'origine. Les descriptions ont été rédigées par l'équipe. **Les prix et les descriptions doivent être relus par la cliente.**

## Photos des produits
Photos génériques de stock prises sur [Unsplash](https://unsplash.com), sous la [licence Unsplash](https://unsplash.com/license) (licence gratuite, pas Unsplash+). Ce ne sont pas des photos des vrais produits de la boutique : chaque photo sert pour toute une catégorie. Aucune marque ni aucun logo n'est visible (vérifié à l'œil).

Les fichiers sont dans `backend/src/main/resources/db/demo/photos/`. Ils sont copiés dans le dossier photos au démarrage en profil dev (`PhotosDemo`).

| Fichier | Catégorie | Auteur | Source |
|---|---|---|---|
| `7d8033f4-843b-435d-9971-590c514d12fc.jpg` | Savons | Sincerely Media | <https://images.unsplash.com/photo-1607006344152-62699f97b42c> |
| `b0bd6470-de65-4245-af84-1561365007cc.jpg` | Crèmes & laits corporels | Birgith Roosipuu | <https://images.unsplash.com/photo-1609097164502-59a1f0f9a66f> |
| `7b2d78b3-b5e9-49c2-bb70-a6d956aed629.jpg` | Gommages & soins | Avtar Singh | <https://images.unsplash.com/photo-1779437141537-62577b216307> (« Frosted glass jar and box », mockup sans marque) |
| `27b8afc8-5a1e-49a0-a128-bc3fbf1e8ab6.jpg` | Huiles & sérums | Avtar Singh | <https://images.unsplash.com/photo-1781344116880-029945a42b75> |
| `0b30b741-9c77-43de-9a26-018996aea1bd.jpg` | Parfums & brumes | Denise Chan | <https://unsplash.com/photos/a-bottle-of-perfume-sitting-on-top-of-a-white-cloth-lNXIaQbYuxQ> (« Mock-up amber glass bottles on natural background », flacon sans étiquette) |
