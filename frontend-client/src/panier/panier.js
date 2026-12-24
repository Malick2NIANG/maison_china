// Logique pure du panier (sans React), testee unitairement.
// Le panier vit dans le navigateur (localStorage) ; les prix affiches sont
// ceux du catalogue au moment de l'ajout, puis rafraichis a l'ouverture du
// panier. Le serveur recalculera tout a la commande : rien ici ne fait foi.

export const QUANTITE_MAX = 50 // meme limite que le backend (par produit)
export const LIGNES_MAX = 50 // meme limite que le backend (lignes par commande)

/** Ligne de panier a partir d'une fiche produit de l'API. */
export const ligneDepuisProduit = (p, quantite = 1) => ({
  produitId: p.id,
  nom: p.nom,
  prix: p.prix,
  photoUrl: p.photoUrl,
  domaineId: p.domaineId,
  domaineNom: p.domaineNom,
  categorieNom: p.categorieNom,
  quantite: Math.min(Math.max(quantite, 1), QUANTITE_MAX),
  indisponible: false,
})

export function reducteur(lignes, action) {
  switch (action.type) {
    case 'ajouter': {
      const existante = lignes.find((l) => l.produitId === action.ligne.produitId)
      if (existante) {
        return lignes.map((l) => (l === existante
          ? { ...l, ...action.ligne, quantite: Math.min(l.quantite + action.ligne.quantite, QUANTITE_MAX) }
          : l))
      }
      if (lignes.length >= LIGNES_MAX) return lignes
      return [...lignes, action.ligne]
    }
    case 'quantite': {
      if (action.quantite <= 0) return lignes.filter((l) => l.produitId !== action.produitId)
      const q = Math.min(Math.floor(action.quantite), QUANTITE_MAX)
      return lignes.map((l) => (l.produitId === action.produitId ? { ...l, quantite: q } : l))
    }
    case 'retirer':
      return lignes.filter((l) => l.produitId !== action.produitId)
    case 'vider':
      return []
    case 'remplacer':
      return action.lignes
    case 'actualiser':
      return actualiser(lignes, action.infos)
    default:
      return lignes
  }
}

/**
 * Met a jour les lignes avec les fiches fraiches du catalogue.
 * infos : { [produitId]: produit | null } (null = plus visible au catalogue).
 */
export function actualiser(lignes, infos) {
  return lignes.map((l) => {
    if (!(l.produitId in infos)) return l
    const p = infos[l.produitId]
    if (!p) return { ...l, indisponible: true }
    return { ...ligneDepuisProduit(p, l.quantite), indisponible: !p.disponible }
  })
}

/**
 * Recapitulatif par domaine (meme logique que le backend : ordre de premiere
 * apparition) et total general. Les lignes indisponibles sont exclues.
 */
export function recapitulatif(lignes) {
  const parDomaine = new Map()
  let nombreArticles = 0
  let total = 0
  for (const l of lignes) {
    if (l.indisponible) continue
    const montant = l.prix * l.quantite
    const d = parDomaine.get(l.domaineId) ?? { domaineId: l.domaineId, domaineNom: l.domaineNom, nombreArticles: 0, sousTotal: 0 }
    d.nombreArticles += l.quantite
    d.sousTotal += montant
    parDomaine.set(l.domaineId, d)
    nombreArticles += l.quantite
    total += montant
  }
  return { domaines: [...parDomaine.values()], nombreArticles, total }
}

/** Lecture tolerante du localStorage (donnees corrompues ou ancienne forme ignorees). */
export function lireStockage(brut) {
  try {
    const d = JSON.parse(brut)
    if (d?.version !== 1 || !Array.isArray(d.lignes)) return []
    return d.lignes.filter((l) => Number.isInteger(l.produitId) && Number.isInteger(l.quantite) && l.quantite > 0
      && Number.isInteger(l.prix)).slice(0, LIGNES_MAX)
  } catch {
    return []
  }
}

export const ecrireStockage = (lignes) => JSON.stringify({ version: 1, lignes })
