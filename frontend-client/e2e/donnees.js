import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Catalogue de lancement (profil dev, backend/src/main/resources/db/demo) :
// domaine Cosmetique (id 1), 5 categories, 17 produits (ids 101-117).
// Pour tester le multi-domaines et la rupture, chaque fichier cree un domaine de
// test (archive a la fin) et met un produit en rupture (retabli a la fin).
export const API = 'http://localhost:8180/api/v1'

export const ENV = Object.fromEntries(
  readFileSync(fileURLToPath(new URL('../../.env', import.meta.url)), 'utf8')
    .split(/\r?\n/).filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
)

export const PRODUITS = {
  savonKarite: { id: 101, nom: 'Savon karité & vitamine E', prix: 2500, domaineId: 1, domaineNom: 'Cosmétique', categorieNom: 'Savons' },
  beurreKarite: { id: 108, nom: 'Beurre de karité pur', prix: 4000 }, // mis en rupture pendant les tests
  parfum: { id: 115, nom: 'Eau de parfum signature', prix: 12000, domaineId: 1, domaineNom: 'Cosmétique', categorieNom: 'Parfums & brumes' },
}
export const RUPTURE = PRODUITS.beurreKarite

async function jeton(request) {
  const r = await request.post(`${API}/auth/login`, { data: { identifiant: 'gerante', motDePasse: ENV.APP_AUTH_SEED_GERANT_PASSWORD } })
  return (await r.json()).jeton
}

/** Domaine de test (1 categorie, 1 produit a 7 000 F CFA) + produit en rupture. */
export async function preparer(request) {
  const j = await jeton(request)
  const h = { Authorization: `Bearer ${j}` }
  const suffixe = Date.now().toString().slice(-6)
  const domaine = await (await request.post(`${API}/domaines`, { headers: h, data: { nom: `Maison test e2e ${suffixe}`, position: 99 } })).json()
  const categorie = await (await request.post(`${API}/categories`, { headers: h, data: { domaineId: domaine.id, nom: 'Cuisine' } })).json()
  const produit = await (await request.post(`${API}/produits`, { headers: h, data: { categorieId: categorie.id, nom: `Bol en céramique ${suffixe}`, prix: 7000 } })).json()
  await request.patch(`${API}/produits/${RUPTURE.id}/disponibilite`, { headers: h, data: { disponible: false } })
  return { domaine, categorie, produit, h }
}

export async function nettoyer(request, d) {
  if (!d) return
  await request.patch(`${API}/domaines/${d.domaine.id}/statut`, { headers: d.h, data: { statut: 'ARCHIVE' } })
  await request.patch(`${API}/produits/${RUPTURE.id}/disponibilite`, { headers: d.h, data: { disponible: true } })
}

export const totalApi = async (request, filtre = '') => (await (await request.get(`${API}/produits?taille=1${filtre}`)).json()).totalElements

export const ligne = (p, quantite) => ({
  produitId: p.id, nom: p.nom, prix: p.prix, photoUrl: null, domaineId: p.domaineId, domaineNom: p.domaineNom,
  categorieNom: p.categorieNom, quantite, indisponible: false,
})
