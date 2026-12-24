#!/usr/bin/env python3
"""
Verification de bout en bout de l'API Maison China sur l'environnement Docker
local (docker compose up -d). Rejouable : les donnees creees portent un
suffixe unique. Lit les mots de passe des comptes de dev dans ../.env.

Usage : python scripts/verifier-api.py [url]   (defaut http://localhost:8180/api/v1)
"""
import json
import pathlib
import sys
import time
import urllib.error
import urllib.request
import uuid

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8180/api/v1"
ENV = dict(
    l.split("=", 1) for l in (pathlib.Path(__file__).resolve().parent.parent / ".env").read_text(encoding="utf-8").splitlines()
    if l and not l.startswith("#") and "=" in l
)
SUFFIXE = time.strftime("%H%M%S")
resultats = []


def appel(methode, chemin, corps=None, jeton=None, entetes=None, brut=None, type_contenu=None):
    data = brut if brut is not None else (json.dumps(corps).encode() if corps is not None else None)
    req = urllib.request.Request(BASE + chemin, data=data, method=methode)
    if data is not None:
        req.add_header("Content-Type", type_contenu or "application/json")
    if jeton:
        req.add_header("Authorization", "Bearer " + jeton)
    for k, v in (entetes or {}).items():
        req.add_header(k, v)
    try:
        with urllib.request.urlopen(req) as r:
            contenu = r.read()
            return r.status, (json.loads(contenu) if r.headers.get_content_type() == "application/json" else contenu), r.headers
    except urllib.error.HTTPError as e:
        contenu = e.read()
        try:
            return e.code, json.loads(contenu), e.headers
        except ValueError:
            return e.code, contenu, e.headers


def verifier(libelle, condition, detail=""):
    resultats.append(condition)
    print(("  OK   " if condition else "  ECHEC ") + libelle + ("" if condition else f"  -> {detail}"))


def attendu(libelle, reponse, statut, code=None):
    s, corps, _ = reponse
    ok = s == statut and (code is None or (isinstance(corps, dict) and corps.get("code") == code))
    verifier(f"{libelle} [{statut}{' ' + code if code else ''}]", ok, f"{s} {corps}")
    return corps


def connexion(identifiant, mdp):
    s, c, _ = appel("POST", "/auth/login", {"identifiant": identifiant, "motDePasse": mdp})
    assert s == 200 and c.get("jeton"), f"connexion {identifiant} impossible : {s} {c}"
    return c["jeton"]


print(f"API : {BASE}\n")
print("1. Sante et catalogue public")
attendu("GET /health", appel("GET", "/health"), 200)
cat = attendu("GET /catalogue (anonyme)", appel("GET", "/catalogue"), 200)
noms = [d["nom"] for d in cat["domaines"]]
verifier("6 domaines du catalogue de lancement visibles", all(n in noms for n in ["Cosmétique", "Habillement", "Chaussures", "Électronique & accessoires", "Maison & déco", "Bijoux & accessoires de mode"]), noms)
p = attendu("GET /produits?domaineId=1", appel("GET", "/produits?domaineId=1"), 200)
verifier("filtre par domaine", p["totalElements"] >= 5 and all(x["domaineId"] == 1 for x in p["contenu"]), p)
p = attendu("GET /produits?q=savon", appel("GET", "/produits?q=savon"), 200)
verifier("recherche texte", p["totalElements"] >= 2 and all("savon" in x["nom"].lower() for x in p["contenu"]), p)
p = attendu("GET /produits?prixMax=5000&tri=prix_desc", appel("GET", "/produits?prixMax=5000&tri=prix_desc"), 200)
prix = [x["prix"] for x in p["contenu"]]
verifier("filtre prix + tri", prix and max(prix) <= 5000 and prix == sorted(prix, reverse=True), prix)

print("\n2. Authentification et roles")
attendu("mauvais mot de passe", appel("POST", "/auth/login", {"identifiant": "gerante", "motDePasse": "faux"}), 401, "INVALID_CREDENTIALS")
attendu("compte inconnu (meme reponse)", appel("POST", "/auth/login", {"identifiant": "inconnu", "motDePasse": "faux"}), 401, "INVALID_CREDENTIALS")
G = connexion("gerante", ENV["APP_AUTH_SEED_GERANT_PASSWORD"])
M = connexion("manager", ENV["APP_AUTH_SEED_MANAGER_PASSWORD"])
V = connexion("vendeur", ENV["APP_AUTH_SEED_VENDEUR_PASSWORD"])
P = connexion("preparation", ENV["APP_AUTH_SEED_PREPARATION_PASSWORD"])
L = connexion("livreur", ENV["APP_AUTH_SEED_LIVREUR_PASSWORD"])
verifier("connexion des 5 roles", True)
RUPTURE = 108  # Beurre de karite pur, mis en rupture le temps des verifications
attendu("VENDEUR met un produit en rupture", appel("PATCH", f"/produits/{RUPTURE}/disponibilite", {"disponible": False}, jeton=V), 200)
p = attendu("GET /produits?disponible=false", appel("GET", "/produits?disponible=false"), 200)
verifier("un produit en rupture reste visible, marque", any(x["id"] == RUPTURE and not x["disponible"] for x in p["contenu"]), p)
moi = attendu("GET /auth/me", appel("GET", "/auth/me", jeton=G), 200)
verifier("role GERANT", moi.get("role") == "GERANT", moi)
attendu("POST /domaines sans jeton", appel("POST", "/domaines", {"nom": "X"}), 401, "UNAUTHENTICATED")
attendu("POST /domaines jeton invalide", appel("POST", "/domaines", {"nom": "X"}, jeton="abc.def.ghi"), 401, "UNAUTHENTICATED")
for nom, j in [("MANAGER", M), ("VENDEUR", V), ("PREPARATION", P), ("LIVREUR", L)]:
    attendu(f"POST /domaines par {nom}", appel("POST", "/domaines", {"nom": "X"}, jeton=j), 403, "ACCESS_DENIED")

print("\n3. CRUD catalogue (Gerante)")
d = attendu("creer un domaine", appel("POST", "/domaines", {"nom": f"Bébé & Enfant {SUFFIXE}", "description": "Puériculture, jouets", "position": 6}, jeton=G), 201)
c = attendu("creer une categorie", appel("POST", "/categories", {"domaineId": d["id"], "nom": "Puériculture"}, jeton=G), 201)
pr = attendu("creer un produit", appel("POST", "/produits", {"categorieId": c["id"], "nom": "Biberon 250 ml", "prix": 4500}, jeton=G), 201)
verifier("produit rattache a son domaine", pr["domaineId"] == d["id"] and pr["disponible"] and pr["statut"] == "ACTIF", pr)
cat = appel("GET", "/catalogue")[1]
verifier("nouveau domaine dans /catalogue immediatement", any(x["id"] == d["id"] and x["categories"][0]["nombreProduits"] == 1 for x in cat["domaines"]), cat)
attendu("nom de domaine en doublon (casse/accents ignores)", appel("POST", "/domaines", {"nom": "cosmetique"}, jeton=G), 409, "NOM_DEJA_UTILISE")
e = attendu("prix a 0", appel("POST", "/produits", {"categorieId": c["id"], "nom": "X", "prix": 0}, jeton=G), 400, "VALIDATION_ERROR")
verifier("erreur ciblee sur le champ prix", e.get("field") == "prix", e)
attendu("prix decimal refuse", appel("POST", "/produits", {"categorieId": c["id"], "nom": "X", "prix": 3500.5}, jeton=G), 400, "INVALID_BODY")
pr2 = attendu("modifier le produit (prix)", appel("PUT", f"/produits/{pr['id']}", {"categorieId": c["id"], "nom": "Biberon 250 ml", "prix": 5000, "version": pr["version"]}, jeton=G), 200)
attendu("modifier avec une version perimee", appel("PUT", f"/produits/{pr['id']}", {"categorieId": c["id"], "nom": "Biberon", "prix": 5200, "version": pr["version"]}, jeton=G), 409, "VERSION_CONFLICT")
attendu("marquer en rupture", appel("PATCH", f"/produits/{pr['id']}/disponibilite", {"disponible": False}, jeton=G), 200)
attendu("remettre disponible", appel("PATCH", f"/produits/{pr['id']}/disponibilite", {"disponible": True}, jeton=G), 200)
attendu("VENDEUR marque une rupture au comptoir", appel("PATCH", f"/produits/{pr['id']}/disponibilite", {"disponible": False}, jeton=V), 200)
attendu("VENDEUR remet le produit disponible", appel("PATCH", f"/produits/{pr['id']}/disponibilite", {"disponible": True}, jeton=V), 200)
for nom, j in [("MANAGER", M), ("PREPARATION", P), ("LIVREUR", L)]:
    attendu(f"disponibilite par {nom}", appel("PATCH", f"/produits/{pr['id']}/disponibilite", {"disponible": False}, jeton=j), 403, "ACCESS_DENIED")
attendu("VENDEUR ne modifie pas le prix", appel("PUT", f"/produits/{pr['id']}", {"categorieId": c["id"], "nom": "Biberon", "prix": 1}, jeton=V), 403, "ACCESS_DENIED")
attendu("VENDEUR ne change pas le statut", appel("PATCH", f"/produits/{pr['id']}/statut", {"statut": "ARCHIVE"}, jeton=V), 403, "ACCESS_DENIED")

print("\n4. Visibilite en cascade (masquer / reactiver un domaine)")
attendu("desactiver le domaine", appel("PATCH", f"/domaines/{d['id']}/statut", {"statut": "INACTIF"}, jeton=G), 200)
attendu("produit invisible du public", appel("GET", f"/produits/{pr['id']}"), 404, "NOT_FOUND")
attendu("produit invisible pour le Vendeur", appel("GET", f"/produits/{pr['id']}", jeton=V), 404, "NOT_FOUND")
vu = attendu("produit toujours visible pour la Gerante", appel("GET", f"/produits/{pr['id']}", jeton=G), 200)
verifier("statut propre du produit inchange", vu["statut"] == "ACTIF", vu)
attendu("commande d'un produit masque refusee", appel("POST", "/commandes", {"mode": "RETRAIT", "moyenPaiement": "WAVE", "client": {"nom": "Test", "telephone": "771234567"}, "lignes": [{"produitId": pr["id"], "quantite": 1}]}), 409, "PRODUIT_INDISPONIBLE")
attendu("reactiver le domaine", appel("PATCH", f"/domaines/{d['id']}/statut", {"statut": "ACTIF"}, jeton=G), 200)
attendu("produit de nouveau visible", appel("GET", f"/produits/{pr['id']}"), 200)
attendu("archiver la categorie", appel("PATCH", f"/categories/{c['id']}/statut", {"statut": "ARCHIVE"}, jeton=G), 200)
attendu("creer un produit dans une categorie archivee", appel("POST", "/produits", {"categorieId": c["id"], "nom": "X", "prix": 100}, jeton=G), 409, "PARENT_ARCHIVE")
cats = appel("GET", f"/categories?domaineId={d['id']}", jeton=G)[1]
verifier("categorie archivee masquee par defaut (Gerante)", all(x["id"] != c["id"] for x in cats), cats)
cats = appel("GET", f"/categories?domaineId={d['id']}&inclureArchives=true", jeton=G)[1]
verifier("... et visible avec inclureArchives", any(x["id"] == c["id"] for x in cats), cats)
attendu("archiver le domaine", appel("PATCH", f"/domaines/{d['id']}/statut", {"statut": "ARCHIVE"}, jeton=G), 200)
attendu("restaurer la categorie d'un domaine archive", appel("PATCH", f"/categories/{c['id']}/statut", {"statut": "ACTIF"}, jeton=G), 409, "PARENT_ARCHIVE")

print("\n5. Commande invitee multi-domaines + suivi")
panier = {"mode": "LIVRAISON", "moyenPaiement": "WAVE", "client": {"nom": "Awa Diop", "telephone": "77 123 45 67"},
          "adresseLivraison": "Pikine, Cité Lobatt Fall",
          "lignes": [{"produitId": 101, "quantite": 2}, {"produitId": 1002, "quantite": 1}, {"produitId": 1011, "quantite": 1}, {"produitId": 101, "quantite": 1}]}
cc = attendu("POST /commandes (anonyme, 3 domaines)", appel("POST", "/commandes", panier), 201)
cmd, jeton_suivi = cc["commande"], cc["jetonSuivi"]
verifier("paiement simule confirme -> PAYEE", cmd["statut"] == "PAYEE" and cmd["statutPaiement"] == "PAYE", cmd)
verifier("canal EN_LIGNE + jeton de suivi", cmd["canal"] == "EN_LIGNE" and jeton_suivi and len(jeton_suivi) >= 40, cc)
verifier("lignes d'un meme produit fusionnees", len(cmd["lignes"]) == 3 and cmd["lignes"][0]["quantite"] == 3, cmd["lignes"])
verifier("recapitulatif par domaine (3 domaines)", sorted(x["domaineNom"] for x in cmd["domaines"]) == ["Cosmétique", "Habillement", "Électronique & accessoires"], cmd["domaines"])
verifier("totaux recalcules par le serveur", cmd["sousTotal"] == 3 * 2500 + 8000 + 6000 and cmd["fraisLivraison"] == 1500 and cmd["total"] == cmd["sousTotal"] + 1500, cmd)
attendu("produit en rupture refuse", appel("POST", "/commandes", {**panier, "lignes": [{"produitId": RUPTURE, "quantite": 1}]}), 409, "PRODUIT_INDISPONIBLE")
attendu("remettre le produit disponible", appel("PATCH", f"/produits/{RUPTURE}/disponibilite", {"disponible": True}, jeton=V), 200)
attendu("especes en ligne refusees", appel("POST", "/commandes", {**panier, "moyenPaiement": "ESPECES"}), 400, "MOYEN_PAIEMENT_INDISPONIBLE")
e = attendu("telephone invalide", appel("POST", "/commandes", {**panier, "client": {"nom": "A", "telephone": "12345"}}), 400, "TELEPHONE_INVALIDE")
attendu("livraison sans adresse", appel("POST", "/commandes", {**panier, "adresseLivraison": " "}), 400, "VALIDATION_ERROR")
attendu("panier vide", appel("POST", "/commandes", {**panier, "lignes": []}), 400, "VALIDATION_ERROR")
s = attendu("suivi avec le jeton", appel("GET", f"/commandes/{cmd['id']}/suivi", entetes={"X-Jeton-Suivi": jeton_suivi}), 200)
verifier("vue de suivi sans telephone client", "clientTelephone" not in s and s["statut"] == "PAYEE", s)
attendu("suivi avec un mauvais jeton", appel("GET", f"/commandes/{cmd['id']}/suivi", entetes={"X-Jeton-Suivi": "faux"}), 404, "NOT_FOUND")
attendu("detail complet sans jeton staff", appel("GET", f"/commandes/{cmd['id']}"), 401, "UNAUTHENTICATED")

print("\n6. Cycle de vie (livraison) par role")
attendu("LIVREUR : PAYEE -> EN_PREPARATION", appel("PATCH", f"/commandes/{cmd['id']}/statut", {"statut": "EN_PREPARATION"}, jeton=L), 403, "TRANSITION_INTERDITE")
attendu("MANAGER : PAYEE -> PAYEE (aucune transition)", appel("PATCH", f"/commandes/{cmd['id']}/statut", {"statut": "PAYEE"}, jeton=M), 403, "TRANSITION_INTERDITE")
r = attendu("PREPARATION : -> EN_PREPARATION", appel("PATCH", f"/commandes/{cmd['id']}/statut", {"statut": "EN_PREPARATION"}, jeton=P), 200)
verifier("actionsPossibles pour PREPARATION = [PRETE]", r["actionsPossibles"] == ["PRETE"], r["actionsPossibles"])
attendu("PREPARATION : -> PRETE", appel("PATCH", f"/commandes/{cmd['id']}/statut", {"statut": "PRETE"}, jeton=P), 200)
attendu("VENDEUR : PRETE -> RETIREE sur une livraison", appel("PATCH", f"/commandes/{cmd['id']}/statut", {"statut": "RETIREE"}, jeton=V), 403, "TRANSITION_INTERDITE")
r = attendu("LIVREUR : -> EN_LIVRAISON", appel("PATCH", f"/commandes/{cmd['id']}/statut", {"statut": "EN_LIVRAISON"}, jeton=L), 200)
verifier("livreur assigne", r["livreur"] == "livreur", r)
r = attendu("LIVREUR : -> LIVREE", appel("PATCH", f"/commandes/{cmd['id']}/statut", {"statut": "LIVREE"}, jeton=L), 200)
verifier("historique complet (6 etapes, acteurs traces)", [h["statut"] for h in r["historique"]] == ["CREEE", "PAYEE", "EN_PREPARATION", "PRETE", "EN_LIVRAISON", "LIVREE"] and r["historique"][1]["acteur"] == "systeme", r["historique"])
h = attendu("historique du livreur (mesLivraisons)", appel("GET", "/commandes?mesLivraisons=true", jeton=L), 200)
verifier("la commande y figure", any(x["id"] == cmd["id"] for x in h["contenu"]), h)
s = appel("GET", f"/commandes/{cmd['id']}/suivi", entetes={"X-Jeton-Suivi": jeton_suivi})[1]
verifier("le client voit LIVREE et les etapes horodatees", s["statut"] == "LIVREE" and len(s["etapes"]) == 6, s)

print("\n7. Vente comptoir (retrait) et annulation")
cc = attendu("PREPARATION ne saisit pas de commande", appel("POST", "/commandes", {"mode": "RETRAIT", "moyenPaiement": "ESPECES", "lignes": [{"produitId": 1020, "quantite": 1}]}, jeton=P), 403)
cc = attendu("VENDEUR : vente comptoir en especes", appel("POST", "/commandes", {"mode": "RETRAIT", "moyenPaiement": "ESPECES", "lignes": [{"produitId": 1020, "quantite": 1}, {"produitId": 1015, "quantite": 1}]}, jeton=V), 201)
comptoir = cc["commande"]
verifier("canal COMPTOIR, encaissee (PAYEE), sans jeton de suivi, sans frais", comptoir["canal"] == "COMPTOIR" and comptoir["statut"] == "PAYEE" and cc["jetonSuivi"] is None and comptoir["fraisLivraison"] == 0, cc)
appel("PATCH", f"/commandes/{comptoir['id']}/statut", {"statut": "EN_PREPARATION"}, jeton=P)
appel("PATCH", f"/commandes/{comptoir['id']}/statut", {"statut": "PRETE"}, jeton=P)
attendu("LIVREUR : PRETE -> EN_LIVRAISON sur un retrait", appel("PATCH", f"/commandes/{comptoir['id']}/statut", {"statut": "EN_LIVRAISON"}, jeton=L), 403, "TRANSITION_INTERDITE")
attendu("VENDEUR : PRETE -> RETIREE", appel("PATCH", f"/commandes/{comptoir['id']}/statut", {"statut": "RETIREE"}, jeton=V), 200)
vente = {"mode": "RETRAIT", "moyenPaiement": "ESPECES", "remiseImmediate": True, "lignes": [{"produitId": 1020, "quantite": 2}, {"produitId": 101, "quantite": 1}]}
cc = attendu("VENDEUR : vente comptoir avec remise immediate (especes)", appel("POST", "/commandes", vente, jeton=V), 201)
r = cc["commande"]
verifier("remise immediate : RETIREE, historique CREEE -> PAYEE -> RETIREE, total 8 500", r["statut"] == "RETIREE" and r["statutPaiement"] == "PAYE" and [e["statut"] for e in r["etapes"]] == ["CREEE", "PAYEE", "RETIREE"] and r["total"] == 2 * 3000 + 2500 and cc["jetonSuivi"] is None, cc)
d = attendu("detail : le vendeur trace sur la remise", appel("GET", f"/commandes/{r['id']}", jeton=M), 200)
verifier("acteur de la remise = vendeur, aucune action restante", d["historique"][-1]["acteur"] == "vendeur" and d["historique"][-1]["role"] == "VENDEUR" and d["creePar"] == "vendeur", d["historique"])
lst = attendu("la vente remise n'est pas dans la file de preparation", appel("GET", "/commandes?statut=PAYEE&taille=100", jeton=P), 200)
verifier("absente des commandes PAYEE", all(x["id"] != r["id"] for x in lst["contenu"]), lst)
attendu("remise immediate en livraison refusee", appel("POST", "/commandes", {**vente, "mode": "LIVRAISON", "adresseLivraison": "Pikine"}, jeton=V), 400, "REMISE_IMMEDIATE_INTERDITE")
attendu("remise immediate en ligne refusee", appel("POST", "/commandes", {**panier, "mode": "RETRAIT", "adresseLivraison": None, "remiseImmediate": True}), 400, "REMISE_IMMEDIATE_INTERDITE")
cc = attendu("MANAGER : remise immediate payee par Wave (paiement simule confirme)", appel("POST", "/commandes", {**vente, "moyenPaiement": "WAVE"}, jeton=M), 201)
verifier("... RETIREE aussi", cc["commande"]["statut"] == "RETIREE", cc)
c3 = appel("POST", "/commandes", {**panier, "mode": "RETRAIT", "adresseLivraison": None})[1]["commande"]
attendu("PREPARATION ne peut pas annuler", appel("PATCH", f"/commandes/{c3['id']}/statut", {"statut": "ANNULEE"}, jeton=P), 403, "TRANSITION_INTERDITE")
r = attendu("MANAGER annule une commande payee", appel("PATCH", f"/commandes/{c3['id']}/statut", {"statut": "ANNULEE"}, jeton=M), 200)
verifier("remboursement a signaler", r["remboursementASignaler"] is True, r)
lst = attendu("liste filtree statut=ANNULEE", appel("GET", "/commandes?statut=ANNULEE", jeton=M), 200)
verifier("filtre statut", lst["contenu"] and all(x["statut"] == "ANNULEE" for x in lst["contenu"]), lst)

print("\n8. Comptes du personnel")
ident = f"vendeur{SUFFIXE}"
cr = attendu("MANAGER cree un compte VENDEUR", appel("POST", "/personnel", {"identifiant": ident, "prenom": "Fatou", "nom": "Sarr", "role": "VENDEUR"}, jeton=M), 201)
tmp = cr["motDePasseTemporaire"]
attendu("identifiant deja pris", appel("POST", "/personnel", {"identifiant": ident, "role": "VENDEUR"}, jeton=M), 409, "IDENTIFIANT_DEJA_UTILISE")
attendu("MANAGER ne cree pas de GERANT", appel("POST", "/personnel", {"identifiant": f"g{SUFFIXE}", "role": "GERANT"}, jeton=M), 403, "ACCESS_DENIED")
attendu("VENDEUR n'accede pas au personnel", appel("GET", "/personnel", jeton=V), 403, "ACCESS_DENIED")
lg = attendu("1re connexion avec mot de passe temporaire", appel("POST", "/auth/login", {"identifiant": ident, "motDePasse": tmp}), 200)
verifier("pas de jeton tant que le mot de passe n'est pas change", lg["jeton"] is None and lg["doitChangerMotDePasse"], lg)
lg = attendu("remplacement du mot de passe", appel("POST", "/auth/first-login-password", {"identifiant": ident, "motDePasseTemporaire": tmp, "nouveauMotDePasse": "Nouveau-" + uuid.uuid4().hex[:8]}), 200)
verifier("session ouverte avec le role VENDEUR", lg["jeton"] and lg["role"] == "VENDEUR", lg)
moi_m = appel("GET", "/auth/me", jeton=M)[1]
attendu("le MANAGER ne peut pas se desactiver", appel("PUT", f"/personnel/{moi_m['id']}", {"role": "MANAGER", "actif": False}, jeton=M), 409, "MODIFICATION_SOI_MEME")
attendu("desactiver le nouveau vendeur", appel("PUT", f"/personnel/{cr['personnel']['id']}", {"prenom": "Fatou", "nom": "Sarr", "role": "VENDEUR", "actif": False}, jeton=M), 200)
attendu("son jeton est refuse aussitot", appel("GET", "/auth/me", jeton=lg["jeton"]), 401, "UNAUTHENTICATED")

print("\n9. Photos")
png = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4c60000000049454e44ae426082")
def multipart(nom, contenu, type_mime):
    b = uuid.uuid4().hex
    corps = (f"--{b}\r\nContent-Disposition: form-data; name=\"fichier\"; filename=\"{nom}\"\r\nContent-Type: {type_mime}\r\n\r\n").encode() + contenu + f"\r\n--{b}--\r\n".encode()
    return corps, f"multipart/form-data; boundary={b}"
corps, ct = multipart("photo.png", png, "image/png")
up = attendu("depot d'une photo PNG (Gerante)", appel("POST", "/photos", brut=corps, type_contenu=ct, jeton=G), 201)
s, contenu, entetes = appel("GET", up["url"].replace("/api/v1", ""))
verifier("photo servie publiquement en image/png", s == 200 and entetes.get_content_type() == "image/png" and contenu == png, (s, entetes.get_content_type()))
corps, ct = multipart("x.png", b"<svg onload=alert(1)>", "image/png")
attendu("faux PNG (SVG deguise) refuse", appel("POST", "/photos", brut=corps, type_contenu=ct, jeton=G), 400, "PHOTO_INVALIDE")
corps, ct = multipart("photo.png", png, "image/png")
attendu("depot par le VENDEUR refuse", appel("POST", "/photos", brut=corps, type_contenu=ct, jeton=V), 403, "ACCESS_DENIED")

print("\n10. Conventions")
attendu("route inconnue", appel("GET", "/inexistant", jeton=G), 404, "NOT_FOUND")
attendu("corps illisible", appel("POST", "/domaines", brut=b"{pas du json", jeton=G), 400, "INVALID_BODY")

total, ok = len(resultats), sum(resultats)
print(f"\n{ok}/{total} verifications reussies")
sys.exit(0 if ok == total else 1)
