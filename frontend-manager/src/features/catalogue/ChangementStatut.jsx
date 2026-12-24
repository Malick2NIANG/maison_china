import { useEffect, useState } from 'react'
import Fenetre from '../../components/Fenetre.jsx'
import { catalogueApi } from '../../api/catalogue.js'
import { avertissement } from './statuts.js'

/**
 * Confirmation d'un changement de statut. Pour un domaine ou une categorie,
 * compte d'abord ce qui sera masque en dessous pour l'ecrire en clair.
 */
export default function ChangementStatut({ type, element, cible, onConfirmer, onFermer }) {
  const conteneur = type !== 'produit'
  const [contenu, setContenu] = useState(conteneur ? null : {})
  const [compris, setCompris] = useState(false)
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)

  useEffect(() => {
    if (!conteneur) return
    let actif = true
    const charger = type === 'domaine'
      ? Promise.all([
        catalogueApi.categories(element.id, true).then((l) => l.length),
        catalogueApi.compterProduits({ domaineId: element.id }),
      ]).then(([categories, produits]) => ({ categories, produits }))
      : catalogueApi.compterProduits({ categorieId: element.id }).then((produits) => ({ produits }))
    charger.then((c) => actif && setContenu(c)).catch((e) => actif && setErreur(e.message))
    return () => { actif = false }
  }, [conteneur, type, element.id])

  const texte = contenu && avertissement(type, element.nom, element.statut, cible, contenu)

  async function confirmer() {
    setEnvoi(true)
    setErreur(null)
    try {
      await onConfirmer()
    } catch (e) {
      setErreur(e.message)
      setEnvoi(false)
    }
  }

  return (
    <Fenetre titre={texte?.titre ?? 'Changement de statut'} onFermer={onFermer}>
      {!texte && !erreur && <p className="aide">Vérification du contenu…</p>}
      {texte && <p className={texte.danger ? 'avertissement danger' : 'avertissement'}>{texte.message}</p>}
      {texte?.confirmationRenforcee && (
        <label className="case">
          <input type="checkbox" checked={compris} onChange={(e) => setCompris(e.target.checked)} />
          J'ai compris que tout le contenu sera masqué aux clients.
        </label>
      )}
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      <footer className="actions-fenetre">
        <button className="bouton" onClick={onFermer}>Annuler</button>
        <button
          className={`bouton ${texte?.danger ? 'danger' : 'principal'}`}
          disabled={!texte || envoi || (texte.confirmationRenforcee && !compris)}
          onClick={confirmer}
        >
          {envoi ? 'Enregistrement…' : 'Confirmer'}
        </button>
      </footer>
    </Fenetre>
  )
}
