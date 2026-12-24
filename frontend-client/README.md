# Plateforme Client (à venir)

Web app React + Vite, mobile-first : catalogue multi-domaines, recherche et filtres, panier multi-domaines, checkout invité, suivi de commande.

- Port de dev prévu : **5183** (déjà autorisé en CORS par le backend).
- API : `http://localhost:8180/api/v1` — contrat : [`../contrat_api/openapi.yaml`](../contrat_api/openapi.yaml).
- Aucune liste de domaines/catégories dans le code : tout vient de `GET /catalogue`.
- Conserver le `jetonSuivi` renvoyé par `POST /commandes` (localStorage) et l'envoyer en en-tête `X-Jeton-Suivi`.
