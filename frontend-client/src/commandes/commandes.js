// Logique pure du passage de commande et du suivi (sans React), testee unitairement.
// Le serveur reste la reference : il relit les prix, recalcule les frais et
// renvoie le total reel, affiche ensuite sur la confirmation.

/** Forfait de livraison affiche avant envoi (backend : APP_LIVRAISON_FRAIS, 1 500 par defaut). */
export const FRAIS_LIVRAISON = 1500

/** Moyens de paiement en ligne du contrat (MoyenPaiement sans ESPECES, reserve au comptoir). */
export const MOYENS_PAIEMENT = [
  { valeur: 'WAVE', libelle: 'Wave' },
  { valeur: 'ORANGE_MONEY', libelle: 'Orange Money' },
  { valeur: 'MIXX_BY_YAS', libelle: 'Mixx by Yas' },
  { valeur: 'CARTE', libelle: 'Carte bancaire' },
]
export const libelleMoyen = (v) => MOYENS_PAIEMENT.find((m) => m.valeur === v)?.libelle ?? (v === 'ESPECES' ? 'Espèces' : v)

export const LIMITES = { nom: 120, adresse: 200, note: 300 }

/** Meme regle que Telephone.java : numero senegalais, prefixe +221 / 00221 facultatif. */
export function telephoneValide(saisie) {
  let n = (saisie ?? '').replace(/[\s.()-]/g, '')
  if (n.startsWith('+221')) n = n.slice(4)
  else if (n.startsWith('00221')) n = n.slice(5)
  else if (n.startsWith('221') && n.length === 12) n = n.slice(3)
  return /^(7[05678]\d{7}|33\d{7})$/.test(n)
}

export const FORMULAIRE_VIDE = { mode: 'LIVRAISON', adresse: '', nom: '', telephone: '', moyenPaiement: '', note: '' }

/** Erreurs de saisie, par champ (cles identiques au formulaire). Objet vide = valide. */
export function validerFormulaire(f) {
  const e = {}
  if (!['LIVRAISON', 'RETRAIT'].includes(f.mode)) e.mode = 'Choisissez livraison ou retrait.'
  if (f.mode === 'LIVRAISON' && !f.adresse.trim()) e.adresse = "L'adresse de livraison est obligatoire."
  if (f.adresse.trim().length > LIMITES.adresse) e.adresse = `${LIMITES.adresse} caractères maximum.`
  if (!f.nom.trim()) e.nom = 'Votre nom est obligatoire.'
  else if (f.nom.trim().length > LIMITES.nom) e.nom = `${LIMITES.nom} caractères maximum.`
  if (!f.telephone.trim()) e.telephone = 'Votre téléphone est obligatoire.'
  else if (!telephoneValide(f.telephone)) e.telephone = 'Numéro sénégalais invalide (ex : 77 123 45 67).'
  if (!MOYENS_PAIEMENT.some((m) => m.valeur === f.moyenPaiement)) e.moyenPaiement = 'Choisissez un moyen de paiement.'
  if (f.note.trim().length > LIMITES.note) e.note = `${LIMITES.note} caractères maximum.`
  return e
}

/** Champ renvoye par l'API (ApiError.field) -> champ du formulaire. */
export const CHAMP_API = { 'client.nom': 'nom', 'client.telephone': 'telephone', adresseLivraison: 'adresse', moyenPaiement: 'moyenPaiement', note: 'note', mode: 'mode' }

/** Corps de POST /commandes. Les prix ne sont jamais envoyes. */
export function construireSaisie(f, lignes) {
  const vide = (t) => (t.trim() ? t.trim() : null)
  return {
    mode: f.mode,
    moyenPaiement: f.moyenPaiement,
    client: { nom: f.nom.trim(), telephone: f.telephone.trim() },
    adresseLivraison: f.mode === 'LIVRAISON' ? vide(f.adresse) : null,
    note: vide(f.note),
    lignes: lignes.filter((l) => !l.indisponible).map((l) => ({ produitId: l.produitId, quantite: l.quantite })),
  }
}

export const fraisPour = (mode) => (mode === 'LIVRAISON' ? FRAIS_LIVRAISON : 0)

// --- Suivi -------------------------------------------------------------------

const LIBELLES = {
  CREEE: 'Paiement en attente',
  PAYEE: 'Commande confirmée',
  EN_PREPARATION: 'En préparation',
  EN_LIVRAISON: 'En cours de livraison',
  LIVREE: 'Livrée',
  RETIREE: 'Retirée',
  ANNULEE: 'Annulée',
}
export const libelleStatut = (statut, mode) =>
  statut === 'PRETE' ? (mode === 'RETRAIT' ? 'Prête à retirer en boutique' : 'Prête, bientôt en route') : LIBELLES[statut] ?? statut

/** Etapes affichees pour un mode ; la commande annulee n'a pas de frise. */
export function etapesSuivi(mode, statut, historique = []) {
  const ordre = mode === 'RETRAIT'
    ? ['CREEE', 'PAYEE', 'EN_PREPARATION', 'PRETE', 'RETIREE']
    : ['CREEE', 'PAYEE', 'EN_PREPARATION', 'PRETE', 'EN_LIVRAISON', 'LIVREE']
  const courant = ordre.indexOf(statut)
  const horodatages = Object.fromEntries(historique.map((h) => [h.statut, h.horodatage]))
  return ordre.map((s, i) => ({
    statut: s,
    libelle: s === 'CREEE' ? 'Commande reçue' : libelleStatut(s, mode),
    etat: i < courant ? 'fait' : i === courant ? 'courant' : 'a-venir',
    horodatage: horodatages[s] ?? null,
  }))
}

// --- Commandes memorisees sur cet appareil (jeton de suivi) ------------------

export const CLE_COMMANDES = 'maisonchine_commandes'
const COMMANDES_MAX = 20

export function lireCommandes(brut) {
  try {
    const d = JSON.parse(brut)
    if (d?.version !== 1 || !Array.isArray(d.commandes)) return []
    return d.commandes.filter((c) => Number.isInteger(c.id) && typeof c.jeton === 'string' && c.jeton.length > 0)
  } catch {
    return []
  }
}

/** Ajoute (ou remplace) une commande en tete de liste, limitee a 20. */
export function memoriserCommande(brut, commande) {
  const liste = [commande, ...lireCommandes(brut).filter((c) => c.id !== commande.id)].slice(0, COMMANDES_MAX)
  return JSON.stringify({ version: 1, commandes: liste })
}

/** Lien de suivi : le jeton est dans le fragment (#), jamais envoye au serveur web ni dans le Referer. */
export const lienSuivi = (origine, id, jeton) => `${origine}/suivi/${id}#${encodeURIComponent(jeton)}`
export const jetonDuFragment = (hash) => {
  const j = decodeURIComponent((hash ?? '').replace(/^#/, '')).trim()
  return /^[A-Za-z0-9_-]{20,100}$/.test(j) ? j : null
}
