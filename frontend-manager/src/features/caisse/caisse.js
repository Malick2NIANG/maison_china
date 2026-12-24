// Caisse du Vendeur : vente au comptoir remise sur place (option A).
// Le serveur relit prix et disponibilite ; le panier ici ne sert qu'a saisir et
// a afficher une estimation. Le recu affiche la reponse du serveur.
import { apiGet, apiPost } from '../../api/client.js'

export const QUANTITE_MAX = 50 // limite du serveur par produit
export const TAILLE_CATALOGUE = 100 // maximum accepte par GET /produits

export const MOYENS_COMPTOIR = [
  { valeur: 'ESPECES', libelle: 'Espèces' },
  { valeur: 'WAVE', libelle: 'Wave' },
  { valeur: 'ORANGE_MONEY', libelle: 'Orange Money' },
  { valeur: 'MIXX_BY_YAS', libelle: 'Mixx by Yas' },
  { valeur: 'CARTE', libelle: 'Carte' },
]

export const caisseApi = {
  domaines: () => apiGet('/domaines'),
  produits: ({ q, domaineId }) => {
    const p = new URLSearchParams({ taille: TAILLE_CATALOGUE, tri: 'nom' })
    if (q) p.set('q', q)
    if (domaineId) p.set('domaineId', domaineId)
    return apiGet(`/produits?${p}`)
  },
  encaisser: (corps) => apiPost('/commandes', corps),
}

// --- Panier (fonctions pures) -------------------------------------------------

export function ajouter(panier, produit) {
  const existante = panier.find((l) => l.produitId === produit.id)
  if (existante) return changerQuantite(panier, produit.id, existante.quantite + 1)
  return [...panier, { produitId: produit.id, nom: produit.nom, prix: produit.prix, photoUrl: produit.photoUrl, quantite: 1 }]
}

/** Quantite bornee a [1, 50] ; 0 ou moins retire la ligne. */
export function changerQuantite(panier, produitId, quantite) {
  if (quantite <= 0) return retirer(panier, produitId)
  return panier.map((l) => (l.produitId === produitId ? { ...l, quantite: Math.min(quantite, QUANTITE_MAX) } : l))
}

export const retirer = (panier, produitId) => panier.filter((l) => l.produitId !== produitId)

export const totalPanier = (panier) => panier.reduce((s, l) => s + l.prix * l.quantite, 0)

export const nombreArticles = (panier) => panier.reduce((s, l) => s + l.quantite, 0)

/** Corps de POST /commandes : retrait sur place, remise immediate, client facultatif. */
export const corpsVente = (panier, moyenPaiement) => ({
  mode: 'RETRAIT',
  moyenPaiement,
  remiseImmediate: true,
  lignes: panier.map((l) => ({ produitId: l.produitId, quantite: l.quantite })),
})

/** Message clair pour la vendeuse quand l'encaissement est refuse. */
export function messageEncaissement(erreur, panier) {
  if (erreur.code === 'PRODUIT_INDISPONIBLE') {
    const id = Number(/\(id (\d+)\)/.exec(erreur.message)?.[1])
    const ligne = panier.find((l) => l.produitId === id)
    return ligne
      ? `« ${ligne.nom} » n'est plus disponible (rupture ou retiré du catalogue). Retirez-le du panier pour encaisser.`
      : 'Un produit du panier n\'est plus disponible. Retirez-le pour encaisser.'
  }
  if (erreur.code === 'PAIEMENT_NON_CONFIRME') {
    return 'Paiement non confirmé : la vente n\'a pas été enregistrée. Encaissez en espèces ou réessayez.'
  }
  return erreur.message
}
