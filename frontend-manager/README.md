# Maison Chine Manager (à venir)

Back-office React + Vite, redirection par rôle après `POST /auth/login` (GERANT, MANAGER, VENDEUR, PREPARATION, LIVREUR).

- Port de dev prévu : **5184** (déjà autorisé en CORS par le backend).
- API : `http://localhost:8180/api/v1` — contrat : [`../contrat_api/openapi.yaml`](../contrat_api/openapi.yaml).
- Déconnexion automatique sur `401 UNAUTHENTICATED` uniquement (un 403 = rôle insuffisant, pas une session expirée).
- Rayons de la caisse du Vendeur = `GET /catalogue` (jamais une liste figée) ; boutons d'action d'une commande = `actionsPossibles`.
