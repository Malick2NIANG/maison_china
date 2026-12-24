import { CLE_COMMANDES, lireCommandes, memoriserCommande } from './commandes.js'

export const commandesMemorisees = () => lireCommandes(localStorage.getItem(CLE_COMMANDES))
export const memoriser = (c) => localStorage.setItem(CLE_COMMANDES, memoriserCommande(localStorage.getItem(CLE_COMMANDES), c))
export const jetonMemorise = (id) => commandesMemorisees().find((c) => c.id === id)?.jeton ?? null
