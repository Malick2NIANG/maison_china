import { useState } from 'react'
import Fenetre from '../../components/Fenetre.jsx'
import { messageErreur } from './erreurs.js'

/**
 * Creation / modification d'un domaine ou d'une categorie.
 * Pour une categorie, `domaines` permet de la deplacer dans un autre domaine.
 */
export default function FormulaireElement({ type, element, domaineId, domaines, onEnregistrer, onFermer }) {
  const [nom, setNom] = useState(element?.nom ?? '')
  const [description, setDescription] = useState(element?.description ?? '')
  const [position, setPosition] = useState(element?.position ?? 0)
  const [domaine, setDomaine] = useState(element?.domaineId ?? domaineId)
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)
  const libelle = type === 'domaine' ? 'domaine' : 'catégorie'

  async function enregistrer(e) {
    e.preventDefault()
    if (!nom.trim()) return setErreur({ field: 'nom', message: 'Le nom est obligatoire' })
    setEnvoi(true)
    setErreur(null)
    const saisie = { nom: nom.trim(), description, position: Number(position) || 0, version: element?.version }
    if (type === 'categorie') saisie.domaineId = Number(domaine)
    try {
      await onEnregistrer(saisie)
    } catch (err) {
      setErreur({ field: err.field, message: messageErreur(err) })
      setEnvoi(false)
    }
  }

  const erreurChamp = (champ) => erreur?.field === champ && <span className="erreur-champ">{erreur.message}</span>

  return (
    <Fenetre titre={element ? `Modifier ${type === 'domaine' ? 'le' : 'la'} ${libelle}` : `Nouveau${type === 'domaine' ? '' : 'le'} ${libelle}`} onFermer={onFermer}>
      <form onSubmit={enregistrer} noValidate>
        <label className="champ">
          <span>Nom *</span>
          <input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={120} aria-invalid={erreur?.field === 'nom'} />
          {erreurChamp('nom')}
        </label>
        {type === 'categorie' && domaines && (
          <label className="champ">
            <span>Domaine</span>
            <select value={domaine} onChange={(e) => setDomaine(e.target.value)}>
              {domaines.filter((d) => d.statut !== 'ARCHIVE' || d.id === Number(domaine)).map((d) => (
                <option key={d.id} value={d.id}>{d.nom}{d.statut !== 'ACTIF' ? ` (${d.statut.toLowerCase()})` : ''}</option>
              ))}
            </select>
            {erreurChamp('domaineId')}
          </label>
        )}
        <label className="champ">
          <span>Description</span>
          <textarea value={description ?? ''} onChange={(e) => setDescription(e.target.value)} maxLength={2000} rows={3} />
          {erreurChamp('description')}
        </label>
        <label className="champ court">
          <span>Ordre d'affichage</span>
          <input type="number" min={0} value={position} onChange={(e) => setPosition(e.target.value)} />
          <small>Les plus petits nombres s'affichent en premier.</small>
        </label>
        {erreur && !['nom', 'domaineId', 'description'].includes(erreur.field) && <p className="erreur" role="alert">{erreur.message}</p>}
        <footer className="actions-fenetre">
          <button type="button" className="bouton" onClick={onFermer}>Annuler</button>
          <button className="bouton principal" disabled={envoi}>{envoi ? 'Enregistrement…' : 'Enregistrer'}</button>
        </footer>
      </form>
    </Fenetre>
  )
}
