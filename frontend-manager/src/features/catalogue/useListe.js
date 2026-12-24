import { useCallback, useEffect, useState } from 'react'

/** Charge une donnee asynchrone ; recharger() la relit (apres une modification). */
export function useListe(charger) {
  const [donnees, setDonnees] = useState(null)
  const [erreur, setErreur] = useState(null)
  const [version, setVersion] = useState(0)
  const recharger = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    let actif = true
    setErreur(null)
    charger()
      .then((d) => actif && setDonnees(d))
      .catch((e) => actif && setErreur(e))
    return () => { actif = false }
  }, [charger, version])

  return { donnees, erreur, recharger }
}
