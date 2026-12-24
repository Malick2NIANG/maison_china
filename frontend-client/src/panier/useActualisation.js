import { useEffect, useRef } from 'react'
import { catalogueApi } from '../api/client.js'
import { usePanier } from './PanierContext.jsx'

/** Relit chaque produit du panier a l'ouverture : prix a jour, rupture, produit retire (404). */
export function useActualisation() {
  const { lignes, envoyer } = usePanier()
  const aActualiser = useRef(lignes.map((l) => l.produitId)) // lignes presentes a l'ouverture
  useEffect(() => {
    const ids = aActualiser.current
    if (ids.length === 0) return
    let vivant = true
    Promise.all(ids.map((id) => catalogueApi.produit(id)
      .then((p) => [id, p])
      .catch((e) => (e.status === 404 ? [id, null] : undefined)))) // reseau : on garde la ligne telle quelle
      .then((res) => { if (vivant) envoyer({ type: 'actualiser', infos: Object.fromEntries(res.filter(Boolean)) }) })
    return () => { vivant = false }
  }, [envoyer])
}
