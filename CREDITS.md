# Provenance des images et des données

## Identité visuelle
- `frontend-client/src/assets/logo.webp`, `frontend-manager/src/assets/logo.webp` : logo rond de la cliente (photo de la cliente avec ses produits), fourni par l'opérateur. Réduit à 192 × 192 px en WebP. **Droit à l'image à confirmer avec la cliente.**
- `frontend-client/src/assets/facade-maison-chine.jpg` : photo de la façade de l'immeuble (enseignes « Bienvenue », « Maison Chine », « Mame Ndiaye Savon »), fournie par l'opérateur le 15/12/2026. Réduite à 726 × 1280 px.

## Icônes des réseaux sociaux
- `frontend-client/src/utils/reseaux.js` : chemins SVG TikTok, Instagram, WhatsApp et Facebook tirés de [Simple Icons](https://simpleicons.org) 16.41.0, sous licence [CC0 1.0](https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md). Ces logos restent des marques de leurs propriétaires et ne servent qu'à renvoyer vers les comptes de la boutique.

## Catalogue de lancement
- `backend/src/main/resources/db/demo/R__demo_catalogue.sql` : 6 domaines, 16 catégories, 40 produits.
  - Cosmétique (5 catégories, 17 produits) : noms et prix fournis par l'opérateur le 15/12/2026, repris du projet d'origine ; descriptions rédigées par l'équipe.
  - Habillement, Chaussures, Électronique & accessoires, Maison & déco, Bijoux & accessoires de mode (23 produits) : noms, prix et descriptions fournis par l'opérateur le 24/12/2026. Le regroupement en catégories a été fait par l'équipe.
  - **Les prix, les descriptions et les catégories doivent être relus par la cliente.**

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
| `24f08d14-55f8-4d53-a6cd-9fe08ac7a77c.jpg` | Hauts & ensembles | Kibeom Jin | <https://unsplash.com/photos/t-shirt-stacks-on-wooden-shelves-YWCKPhC_2E4> |
| `9447426e-df5e-464b-aba8-5d3892146468.jpg` | Robes, jupes & boubous | Barney Goodman | <https://unsplash.com/photos/vibrant-african-wax-print-fabric-with-butterfly-and-bird-motifs-jjWXuu3Ewhg> |
| `8379543e-f8b3-405f-9988-d237041d091d.jpg` | Baskets & chaussures de ville | Davinder Singh | <https://unsplash.com/photos/a-pair-of-black-shoes-2nST4hbvTkc> |
| `c1753493-8243-4ea1-8ad5-91227835434c.jpg` | Sandales & claquettes | David Trinks | <https://unsplash.com/photos/a-pair-of-flip-flops-on-the-sand-glfcz6er-nA> |
| `17f68b69-ec66-40a8-9aae-4a71f6914098.jpg` | Audio | Clay Banks | <https://unsplash.com/photos/erlbQ8a-C5s> |
| `8a4804e7-9236-4a9d-a556-262adc99a1f0.jpg` | Charge & batteries | Kelly Sikkema | <https://unsplash.com/photos/white-usb-cable-plugged-in-white-electric-socket-vT9zeLCOpps> |
| `4667b6d7-bff8-4487-b8f4-217ec735f1ca.jpg` | Montres connectées | Allen Sam Thomas | <https://unsplash.com/photos/a-close-up-of-a-persons-wrist-with-a-smart-watch-on-it-3sEyaS5dDyw> |
| `9bda5043-793b-40cc-ba5e-696ffc2cea20.jpg` | Arts de la table | Toa Heftiba | <https://unsplash.com/photos/dining-table-with-plates-and-drinking-glasses-16SJwUFgWCw> |
| `c4d7c472-c1e7-40f6-b423-6e4a025c098b.jpg` | Déco & rangement | Nayem Islam | <https://unsplash.com/photos/a-table-lamp-with-a-pleated-shade-and-wooden-base-eomQ2fzTgwU> |
| `80f4c3d4-75ed-407a-ab4c-492666fe755a.jpg` | Bijoux & lunettes | Jess Bailey | <https://unsplash.com/photos/gold-necklace-and-earrings-on-pastel-background-H988EpA-27A> |
| `ee769895-c4af-401c-9c23-d10dead6f7ac.jpg` | Sacs & ceintures | personalgraphic.com | <https://unsplash.com/photos/a-brown-leather-handbag-on-a-white-background-zxPo13geJ5U> |

### Photos écartées lors de la sélection du 24/12/2026
Ces photos sont sous licence gratuite, mais elles ont été écartées à l'œil, la plupart pour une marque visible.
- Tissus wax avec étiquettes de marque imprimées (`toQSUFO1hSA`).
- Chaussures de ville avec boîte et tissu à motif déposé (`NfZiOJzZgcg`) ; marque lisible sur la semelle intérieure (`wh2udxkVPWA`, `99NxpMVxWDA`).
- Baskets Nike (`vU2ue0pvXok`) et Converse (`8GzbKs74yq4`).
- Sandales avec logo sur la semelle (`28d3E6aUE4Y`) ; tongs Havaianas (`4BTXjRnEGlk`).
- Écouteurs Apple AirPods, inscription visible sous le couvercle (`rN1hLIGV4gE`) ; enceinte dont les voyants rendent la marque reconnaissable (`hryV2JG82Kk`).
- Batteries externes avec logo Xiaomi (`7JbgHNq4h4k`), AUKEY (`APdfyW0Aq-E`) ou texte imprimé (`CY4mVpRvPxc`).
- Montre avec texte en cyrillique sur le cadran (`Ca9ZFS2tl5U`).
- Sacs avec fermoir Ferragamo (`ZT16YkAYueo`), logo en relief (`SNB3-i8uPiA`) ou marque imprimée (`xzrJCS4grC4`) ; mise à plat avec logos MAC et Apple et un passeport (`zQd6Ihc9WNA`).
- Pendentif à l'effigie d'une divinité, choix jugé inadapté pour un « collier fantaisie » (`-lpL_EoKMyI`).
