/** Titre de page + bouton « Actualiser » et heure de la derniere lecture. */
export default function EnTeteFile({ titre, sousTitre, chargement, actualiseeA, onActualiser }) {
  return (
    <div className="titre-page">
      <div>
        <h1>{titre}</h1>
        <p className="texte-secondaire">{sousTitre}</p>
      </div>
      <div className="actualisation">
        <button className="bouton" onClick={onActualiser} disabled={chargement}>{chargement ? 'Actualisation…' : 'Actualiser'}</button>
        {actualiseeA && <span className="texte-secondaire">Mis à jour à {actualiseeA.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>}
      </div>
    </div>
  )
}
