import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { apiGet, apiPost, effacerJeton, enregistrerJeton, lireJeton, SESSION_EXPIREE } from '../api/client.js'

const AuthContext = createContext(null)
const CLE_SESSION = 'maisonchine_manager_session'

function sessionStockee() {
  try {
    const s = JSON.parse(localStorage.getItem(CLE_SESSION))
    return lireJeton() && s?.role ? s : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(sessionStockee)
  const [expiree, setExpiree] = useState(false)

  const ouvrir = useCallback((reponse) => {
    enregistrerJeton(reponse.jeton)
    const s = { identifiant: reponse.identifiant, role: reponse.role }
    localStorage.setItem(CLE_SESSION, JSON.stringify(s))
    setExpiree(false)
    setSession(s)
  }, [])

  const deconnecter = useCallback(() => {
    effacerJeton()
    localStorage.removeItem(CLE_SESSION)
    setSession(null)
  }, [])

  /** Renvoie la reponse : si doitChangerMotDePasse, pas de session ouverte. */
  const connecter = useCallback(async (identifiant, motDePasse) => {
    const r = await apiPost('/auth/login', { identifiant, motDePasse })
    if (!r.doitChangerMotDePasse) ouvrir(r)
    return r
  }, [ouvrir])

  const changerMotDePasseTemporaire = useCallback(async (identifiant, motDePasseTemporaire, nouveauMotDePasse) => {
    const r = await apiPost('/auth/first-login-password', { identifiant, motDePasseTemporaire, nouveauMotDePasse })
    ouvrir(r)
    return r
  }, [ouvrir])

  // Jeton expire ou compte desactive (401 sur n'importe quel appel).
  useEffect(() => {
    const surExpiration = () => {
      localStorage.removeItem(CLE_SESSION)
      setSession(null)
      setExpiree(true)
    }
    window.addEventListener(SESSION_EXPIREE, surExpiration)
    return () => window.removeEventListener(SESSION_EXPIREE, surExpiration)
  }, [])

  // Au chargement, le role stocke est revalide aupres du serveur (il fait foi).
  useEffect(() => {
    if (!sessionStockee()) return
    apiGet('/auth/me')
      .then((moi) => {
        const s = { identifiant: moi.identifiant, role: moi.role }
        localStorage.setItem(CLE_SESSION, JSON.stringify(s))
        setSession(s)
      })
      .catch(() => {})
  }, [])

  const valeur = useMemo(
    () => ({ session, expiree, connecter, changerMotDePasseTemporaire, deconnecter }),
    [session, expiree, connecter, changerMotDePasseTemporaire, deconnecter],
  )
  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit etre utilise sous AuthProvider')
  return ctx
}
