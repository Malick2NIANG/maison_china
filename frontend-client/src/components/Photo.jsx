import { urlPhoto } from '../api/client.js'
import { teinte } from '../utils/format.js'

/** Photo produit, ou vignette de remplacement (initiales sur fond doux) s'il n'y en a pas. */
export default function Photo({ produit, className = '' }) {
  if (produit.photoUrl) {
    return <img className={`photo ${className}`} src={urlPhoto(produit.photoUrl)} alt={produit.nom} loading="lazy" />
  }
  const mots = produit.nom.split(/[\s-]+/).filter((m) => m.length > 2)
  const initiales = (mots.length ? mots : [produit.nom]).slice(0, 2).map((m) => m[0]).join('').toUpperCase()
  return (
    <div className={`photo photo-vide ${className}`} style={{ background: teinte(produit.domaineId) }} role="img" aria-label={`${produit.nom} (photo à venir)`}>
      <span aria-hidden="true">{initiales}</span>
    </div>
  )
}
