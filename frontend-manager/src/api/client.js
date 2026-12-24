// Client API vers le backend Maison Chine (contrat : contrat_api/openapi.yaml).
// Base /api/v1, relayee par Vite vers le backend Docker en dev (vite.config.js).
// Le jeton JWT du personnel, une fois stocke apres /auth/login, est joint a
// chaque appel. Toute erreur est remontee au format standard { code, message, field }.

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'
const CLE_JETON = 'maisonchine_manager_jeton'
// Emis quand l'API repond 401 alors qu'un jeton etait envoye (expire ou compte desactive).
export const SESSION_EXPIREE = 'maisonchine:session-expiree'

export const lireJeton = () => localStorage.getItem(CLE_JETON)
export const enregistrerJeton = (jeton) => localStorage.setItem(CLE_JETON, jeton)
export const effacerJeton = () => localStorage.removeItem(CLE_JETON)

export class ErreurApi extends Error {
  constructor(message, { code, field, status } = {}) {
    super(message)
    this.code = code
    this.field = field
    this.status = status
  }
}

async function envoyer(chemin, options = {}) {
  const jeton = lireJeton()
  const entetes = { ...(options.headers || {}) }
  if (jeton) entetes.Authorization = `Bearer ${jeton}`
  let res
  try {
    res = await fetch(`${API_BASE_URL}${chemin}`, { ...options, headers: entetes })
  } catch {
    throw new ErreurApi('Connexion au serveur impossible. Vérifiez le réseau puis réessayez.', { code: 'RESEAU' })
  }
  // 401 uniquement (pas 403) : c'est la session qui n'est plus valable.
  if (res.status === 401 && jeton) {
    effacerJeton()
    window.dispatchEvent(new Event(SESSION_EXPIREE))
  }
  if (!res.ok) {
    const corps = await res.json().catch(() => null)
    throw new ErreurApi(corps?.message || `Erreur du serveur (${res.status})`, {
      code: corps?.code, field: corps?.field, status: res.status,
    })
  }
  return res.status === 204 ? null : res.json()
}

const json = (methode) => (chemin, corps) =>
  envoyer(chemin, { method: methode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })

export const apiGet = (chemin) => envoyer(chemin)
export const apiPost = json('POST')
export const apiPut = json('PUT')
export const apiPatch = json('PATCH')

/** Envoi multipart : le navigateur pose lui-meme Content-Type et la frontiere. */
export function apiEnvoyerFichier(chemin, champ, fichier) {
  const formulaire = new FormData()
  formulaire.append(champ, fichier)
  return envoyer(chemin, { method: 'POST', body: formulaire })
}

/** URL affichable d'une photo : relative a l'API (/api/v1/photos/...) ou absolue. */
export function urlPhoto(url) {
  if (!url) return null
  if (/^https?:\/\//.test(url)) return url
  const base = /^https?:\/\//.test(API_BASE_URL) ? new URL(API_BASE_URL).origin : ''
  return base + url
}
