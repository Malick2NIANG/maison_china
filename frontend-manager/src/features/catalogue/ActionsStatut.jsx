import { actionsStatut } from './statuts.js'

export default function ActionsStatut({ statut, onChoisir }) {
  return actionsStatut(statut).map((a) => (
    <button key={a.cible} className={`bouton petit${a.danger ? ' danger-contour' : ''}`} onClick={() => onChoisir(a.cible)}>
      {a.libelle}
    </button>
  ))
}
