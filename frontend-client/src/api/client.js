// Client API public de la Plateforme Client (contrat : contrat_api/openapi.yaml).
// Aucune authentification : le client parcourt et commande en invite.
// Erreurs au format standard { code, message, field }.

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'

export class ErreurApi extends Error {
  constructor(message, { code, field, status } = {}) {
    super(message)
    this.code = code
    this.field = field
    this.status = status
  }
}

/** Appel JSON a l'API ; leve ErreurApi (format { code, message, field }) si la reponse n'est pas 2xx. */
export async function apiRequete(chemin, { method = 'GET', corps, entetes = {}, signal } = {}) {
  let res
  try {
    res = await fetch(`${API_BASE_URL}${chemin}`, {
      method,
      signal,
      headers: { ...(corps !== undefined ? { 'Content-Type': 'application/json' } : {}), ...entetes },
      body: corps !== undefined ? JSON.stringify(corps) : undefined,
    })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new ErreurApi('Connexion impossible. Vérifiez votre réseau puis réessayez.', { code: 'RESEAU' })
  }
  if (!res.ok) {
    const corpsErreur = await res.json().catch(() => null)
    throw new ErreurApi(corpsErreur?.message || `Erreur du serveur (${res.status})`, {
      code: corpsErreur?.code, field: corpsErreur?.field, status: res.status,
    })
  }
  return res.json()
}

export const apiGet = (chemin, { signal } = {}) => apiRequete(chemin, { signal })

const qs = (params) => {
  const p = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.set(k, v) })
  const s = p.toString()
  return s ? `?${s}` : ''
}

export const catalogueApi = {
  /** Arborescence visible : domaines > categories (+ nombre de produits). */
  arbre: (options) => apiGet('/catalogue', options),
  produits: (filtre, options) => apiGet(`/produits${qs(filtre)}`, options),
  produit: (id, options) => apiGet(`/produits/${id}`, options),
}

export const commandesApi = {
  /** Commande invitee : renvoie { commande, jetonSuivi } ; le jeton n'est donne qu'une fois. */
  creer: (saisie) => apiRequete('/commandes', { method: 'POST', corps: saisie }),
  suivi: (id, jeton, options = {}) => apiRequete(`/commandes/${id}/suivi`, { ...options, entetes: { 'X-Jeton-Suivi': jeton } }),
}

/** URL affichable d'une photo : relative a l'API (/api/v1/photos/...) ou absolue. */
export function urlPhoto(url) {
  if (!url) return null
  if (/^https?:\/\//.test(url)) return url
  const base = /^https?:\/\//.test(API_BASE_URL) ? new URL(API_BASE_URL).origin : ''
  return base + url
}
