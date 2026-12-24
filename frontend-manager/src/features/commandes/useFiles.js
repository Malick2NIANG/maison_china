import { useCallback, useEffect, useState } from 'react'
import { useNotifier } from '../../components/Notification.jsx'
import { commandesApi, CONFIRMATIONS, messageRefus } from './commandes.js'

/**
 * Charge plusieurs listes de commandes (une par filtre) et applique les passages
 * de statut. Actualisation manuelle uniquement (pas de temps reel).
 */
export function useFiles(filtres) {
  const notifier = useNotifier()
  const [files, setFiles] = useState(null)
  const [erreur, setErreur] = useState(null)
  const [chargement, setChargement] = useState(true)
  const [actualiseeA, setActualiseeA] = useState(null)
  const [enCours, setEnCours] = useState(null) // id de la commande en cours d'envoi
  const cle = JSON.stringify(filtres)

  const charger = useCallback(async () => {
    setChargement(true)
    try {
      const pages = await Promise.all(JSON.parse(cle).map((f) => commandesApi.lister(f)))
      setFiles(pages)
      setErreur(null)
      setActualiseeA(new Date())
    } catch (e) {
      setErreur(e)
    } finally {
      setChargement(false)
    }
  }, [cle])

  useEffect(() => { charger() }, [charger])

  const agir = useCallback(async (commande, statut) => {
    setEnCours(commande.id)
    try {
      await commandesApi.changerStatut(commande.id, statut)
      notifier(CONFIRMATIONS[statut](commande.id))
    } catch (e) {
      notifier(messageRefus(e, statut), 'erreur')
    } finally {
      setEnCours(null)
      await charger()
    }
  }, [charger, notifier])

  return { files, erreur, chargement, actualiseeA, enCours, agir, actualiser: charger }
}
