// Commandes cote personnel : appels API et logique pure (testee).
// Le serveur revalide chaque passage de statut (TransitionsCommande) et renvoie
// dans actionsPossibles les statuts que le role connecte peut appliquer.
import { apiGet, apiPatch } from '../../api/client.js'

const qs = (filtre) => {
  const p = new URLSearchParams()
  Object.entries(filtre).forEach(([k, v]) => { if (v !== undefined && v !== null) p.set(k, v) })
  return p.toString()
}

export const TAILLE_FILE = 100 // maximum accepte par GET /commandes

export const commandesApi = {
  lister: (filtre) => apiGet(`/commandes?${qs({ taille: TAILLE_FILE, ...filtre })}`),
  changerStatut: (id, statut) => apiPatch(`/commandes/${id}/statut`, { statut }),
}

/** Libelle du bouton pour chaque passage manuel traite dans ces ecrans. */
export const ACTIONS = {
  EN_PREPARATION: 'Commencer la préparation',
  PRETE: 'Marquer prête',
  EN_LIVRAISON: 'Prendre en charge',
  LIVREE: 'Marquer livrée',
}

/** Message de confirmation apres un passage reussi. */
export const CONFIRMATIONS = {
  EN_PREPARATION: (id) => `Commande n° ${id} en préparation`,
  PRETE: (id) => `Commande n° ${id} prête`,
  EN_LIVRAISON: (id) => `Commande n° ${id} prise en charge`,
  LIVREE: (id) => `Commande n° ${id} livrée`,
}

export const LIBELLES_STATUT = {
  CREEE: 'Paiement en attente', PAYEE: 'Payée', EN_PREPARATION: 'En préparation', PRETE: 'Prête',
  EN_LIVRAISON: 'En livraison', LIVREE: 'Livrée', RETIREE: 'Retirée', ANNULEE: 'Annulée',
}
export const LIBELLES_MOYEN = { WAVE: 'Wave', ORANGE_MONEY: 'Orange Money', MIXX_BY_YAS: 'Mixx by Yas', CARTE: 'Carte', ESPECES: 'Espèces' }

/** Actions a afficher : celles que le serveur autorise, limitees a celles de l'ecran. */
export const actionsAffichees = (commande, permises) => (commande.actionsPossibles ?? []).filter((a) => permises.includes(a))

/** File d'attente : les plus anciennes d'abord (l'API trie des plus recentes aux plus anciennes). */
export const plusAnciennesDabord = (commandes) =>
  [...commandes].sort((a, b) => (a.creeLe < b.creeLe ? -1 : a.creeLe > b.creeLe ? 1 : a.id - b.id))

/** Articles regroupes par domaine (preparation rayon par rayon), ordre d'apparition. */
export function lignesParDomaine(lignes) {
  const groupes = new Map()
  for (const l of lignes) {
    if (!groupes.has(l.domaineId)) groupes.set(l.domaineId, { domaineId: l.domaineId, domaineNom: l.domaineNom, lignes: [] })
    groupes.get(l.domaineId).lignes.push(l)
  }
  return [...groupes.values()]
}

export const nombreArticles = (commande) => commande.lignes.reduce((s, l) => s + l.quantite, 0)

/** "a l'instant", "il y a 12 min", "il y a 3 h", sinon date et heure. */
export function anciennete(iso, maintenant = Date.now()) {
  const minutes = Math.floor((maintenant - new Date(iso).getTime()) / 60000)
  if (minutes < 1) return "à l'instant"
  if (minutes < 60) return `il y a ${minutes} min`
  if (minutes < 24 * 60) return `il y a ${Math.floor(minutes / 60)} h`
  return new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

/** Message a montrer quand un passage de statut est refuse (la liste est ensuite relue). */
export function messageRefus(erreur, statutVise) {
  if (erreur.code === 'TRANSITION_INTERDITE') {
    return statutVise === 'EN_LIVRAISON'
      ? 'Cette commande vient d’être prise en charge par un autre livreur (ou a été annulée).'
      : 'Cette commande a changé entre-temps (déjà traitée ou annulée). La liste a été actualisée.'
  }
  return erreur.message
}
