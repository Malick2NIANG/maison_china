import { LIBELLES_STATUT } from './statuts.js'

export default function BadgeStatut({ statut }) {
  return <span className={`badge statut-${statut.toLowerCase()}`}>{LIBELLES_STATUT[statut]}</span>
}
