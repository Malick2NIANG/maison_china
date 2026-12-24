import { useEffect, useState } from 'react'

/** Charge une donnee ; annule la requete precedente quand les dependances changent. */
export function useDonnees(charger, deps) {
  const [etat, setEtat] = useState({ donnees: null, erreur: null, chargement: true })
  useEffect(() => {
    const ctrl = new AbortController()
    setEtat((e) => ({ ...e, erreur: null, chargement: true }))
    charger(ctrl.signal)
      .then((donnees) => setEtat({ donnees, erreur: null, chargement: false }))
      .catch((erreur) => { if (erreur.name !== 'AbortError') setEtat({ donnees: null, erreur, chargement: false }) })
    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return etat
}
