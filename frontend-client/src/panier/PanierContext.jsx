import { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import { ecrireStockage, lireStockage, recapitulatif, reducteur } from './panier.js'

const CLE = 'maisonchine_panier'
const PanierContext = createContext(null)

export function PanierProvider({ children }) {
  const [lignes, envoyer] = useReducer(reducteur, null, () => lireStockage(localStorage.getItem(CLE)))

  useEffect(() => {
    localStorage.setItem(CLE, ecrireStockage(lignes))
  }, [lignes])

  // Panier ouvert dans plusieurs onglets : on reste synchronise.
  useEffect(() => {
    const surStockage = (e) => {
      if (e.key === CLE) envoyer({ type: 'remplacer', lignes: lireStockage(e.newValue) })
    }
    window.addEventListener('storage', surStockage)
    return () => window.removeEventListener('storage', surStockage)
  }, [])

  const valeur = useMemo(() => ({ lignes, envoyer, recap: recapitulatif(lignes) }), [lignes])
  return <PanierContext.Provider value={valeur}>{children}</PanierContext.Provider>
}

export function usePanier() {
  const ctx = useContext(PanierContext)
  if (!ctx) throw new Error('usePanier doit etre utilise sous PanierProvider')
  return ctx
}
